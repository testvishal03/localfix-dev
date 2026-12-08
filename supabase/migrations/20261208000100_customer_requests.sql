-- Milestone 07: request writes remain available only through scoped functions.
alter table public.service_requests add column budget_minor integer check (budget_minor between 0 and 100000000);
alter table public.service_requests add column revision integer not null default 0 check (revision>=0);
create index request_rate_customer_idx on public.service_requests(customer_id,created_at desc);

create function public.is_active_customer() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.profiles p join auth.users u on u.id=p.id where p.id=auth.uid() and p.role='customer' and p.account_status='active' and u.email_confirmed_at is not null)
$$;
revoke all on function public.is_active_customer() from public,anon;
grant execute on function public.is_active_customer() to authenticated;
drop policy own_address on public.addresses;
create policy own_address on public.addresses for select to authenticated using (customer_id=(select auth.uid()) and public.is_active_customer());
drop policy own_request on public.service_requests;
create policy own_request on public.service_requests for select to authenticated using (customer_id=(select auth.uid()) and public.is_active_customer());

create function public.manage_own_address(p_action text,p_id uuid,p_line text,p_locality text,p_pincode text) returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); result uuid;
begin
 if not public.is_active_customer() then raise exception 'not authorized' using errcode='42501'; end if;
 if p_action not in ('create','update','delete') or p_action is null then raise exception 'invalid operation' using errcode='22023'; end if;
 if p_action <> 'delete' and (p_line is null or length(trim(p_line)) not between 1 and 250 or p_locality is null or length(trim(p_locality)) not between 1 and 100 or coalesce(p_pincode,'') !~ '^[0-9]{6}$') then raise exception 'invalid address' using errcode='22023'; end if;
 if p_action='create' then
   if p_id is not null then raise exception 'invalid address' using errcode='22023'; end if;
   insert into public.addresses(customer_id,address_line,locality,pincode) values(actor,trim(p_line),trim(p_locality),p_pincode) returning id into result;
 else
   select id into result from public.addresses where id=p_id and customer_id=actor for update;
   if not found then raise exception 'address unavailable' using errcode='42501'; end if;
   if exists(select 1 from public.service_requests where address_id=result and customer_id=actor) then raise exception 'address is in use' using errcode='23503'; end if;
   if p_action='update' then update public.addresses set address_line=trim(p_line),locality=trim(p_locality),pincode=p_pincode,updated_at=now() where id=result; else delete from public.addresses where id=result; end if;
 end if;
 return result;
end $$;

create function public.create_customer_request(p_key uuid,p_category uuid,p_service uuid,p_address uuid,p_description text,p_start timestamptz,p_end timestamptz,p_budget integer,p_providers uuid[]) returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); address_row public.addresses%rowtype; item uuid; req uuid; payload_hash text; previous public.idempotency_keys%rowtype; sorted_providers uuid[];
begin
 if not public.is_active_customer() then raise exception 'not authorized' using errcode='42501'; end if;
 if p_key is null or p_category is null or p_service is null or p_address is null or p_description is null or length(trim(p_description)) not between 10 and 2000 or p_start is null or p_end is null or p_end<=p_start or p_end>p_start+interval '30 days' or (p_budget is not null and p_budget not between 0 and 100000000) or p_providers is null or cardinality(p_providers) not between 1 and 5 or array_position(p_providers,null) is not null then raise exception 'invalid request' using errcode='22023'; end if;
 select array_agg(x order by x) into sorted_providers from (select distinct unnest(p_providers) x) t;
 if cardinality(sorted_providers)<>cardinality(p_providers) then raise exception 'duplicate invitation' using errcode='22023'; end if;
 payload_hash:=encode(sha256(convert_to(jsonb_build_array(p_category,p_service,p_address,trim(p_description),p_start,p_end,p_budget,sorted_providers)::text,'UTF8')),'hex');
 perform 1 from public.profiles where id=actor for update;
 select * into previous from public.idempotency_keys where actor_id=actor and operation='create_request' and key=p_key::text;
 if found then if previous.request_hash<>payload_hash then raise exception 'idempotency conflict' using errcode='23505'; end if; return previous.response_ref; end if;
 if p_start<=now() or p_start>now()+interval '1 year' then raise exception 'invalid schedule' using errcode='22023'; end if;
 if (select count(*) from public.service_requests where customer_id=actor and created_at>now()-interval '1 hour')>=20 then raise exception 'request limit reached' using errcode='P0001'; end if;
 if not exists(select 1 from public.services s join public.service_categories c on c.id=s.category_id where s.id=p_service and c.id=p_category and s.active and c.active) then raise exception 'invalid service' using errcode='22023'; end if;
 select * into address_row from public.addresses where id=p_address and customer_id=actor for update;
 if not found then raise exception 'address unavailable' using errcode='42501'; end if;
 foreach item in array sorted_providers loop
   perform 1 from public.provider_profiles p where p.id=item for share;
   perform 1 from public.profiles u join public.provider_profiles p on p.user_id=u.id where p.id=item for share of u;
   if not exists(select 1 from public.provider_profiles p join public.profiles u on u.id=p.user_id join public.provider_services s on s.provider_id=p.id join public.provider_areas a on a.provider_id=p.id where p.id=item and p.verification_status='approved' and p.active and u.role='provider' and u.account_status='active' and s.service_id=p_service and a.pincode=address_row.pincode) then raise exception 'provider unavailable' using errcode='22023'; end if;
 end loop;
 insert into public.service_requests(customer_id,service_id,address_id,locality_snapshot,description,preferred_start,preferred_end,budget_minor) values(actor,p_service,p_address,address_row.locality,trim(p_description),p_start,p_end,p_budget) returning id into req;
 insert into public.request_invites(request_id,provider_id) select req,unnest(sorted_providers);
 insert into public.idempotency_keys(actor_id,operation,key,request_hash,response_ref,expires_at) values(actor,'create_request',p_key::text,payload_hash,req,now()+interval '7 days');
 return req;
end $$;

create function public.update_customer_request(p_id uuid,p_revision integer,p_action text,p_description text,p_start timestamptz,p_end timestamptz,p_budget integer) returns integer language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); req public.service_requests%rowtype;
begin
 if not public.is_active_customer() then raise exception 'not authorized' using errcode='42501'; end if;
 select * into req from public.service_requests where id=p_id and customer_id=actor for update;
 if not found then raise exception 'request unavailable' using errcode='42501'; end if;
 if req.status<>'open' or req.revision is distinct from p_revision or exists(select 1 from public.quotations where request_id=req.id) then raise exception 'request state conflict' using errcode='40001'; end if;
 if p_action='cancel' then update public.service_requests set status='cancelled',revision=revision+1,updated_at=now() where id=req.id returning revision into p_revision; return p_revision; end if;
 if p_action is distinct from 'edit' or p_description is null or length(trim(p_description)) not between 10 and 2000 or p_start is null or p_end is null or p_start<=now() or p_end<=p_start or p_end>p_start+interval '30 days' or p_start>now()+interval '1 year' or (p_budget is not null and p_budget not between 0 and 100000000) then raise exception 'invalid request' using errcode='22023'; end if;
 update public.service_requests set description=trim(p_description),preferred_start=p_start,preferred_end=p_end,budget_minor=p_budget,revision=revision+1,updated_at=now() where id=req.id returning revision into p_revision;
 return p_revision;
end $$;

create function public.provider_invited_requests() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=auth.uid(); result jsonb;
begin
 if not exists(select 1 from public.profiles u join auth.users au on au.id=u.id join public.provider_profiles p on p.user_id=u.id where u.id=actor and u.role='provider' and u.account_status='active' and au.email_confirmed_at is not null and p.verification_status='approved' and p.active) then raise exception 'not authorized' using errcode='42501'; end if;
 select coalesce(jsonb_agg(jsonb_build_object('id',r.id,'service',s.name,'locality',r.locality_snapshot,'description',r.description,'preferredStart',r.preferred_start,'preferredEnd',r.preferred_end,'budgetMinor',r.budget_minor) order by r.created_at desc),'[]'::jsonb) into result from public.provider_profiles p join public.request_invites i on i.provider_id=p.id join public.service_requests r on r.id=i.request_id join public.services s on s.id=r.service_id join public.addresses a on a.id=r.address_id where p.user_id=actor and r.status='open' and s.active and exists(select 1 from public.service_categories c where c.id=s.category_id and c.active) and exists(select 1 from public.provider_services ps where ps.provider_id=p.id and ps.service_id=r.service_id) and exists(select 1 from public.provider_areas pa where pa.provider_id=p.id and pa.pincode=a.pincode);
 return result;
end $$;
revoke all on function public.manage_own_address(text,uuid,text,text,text),public.create_customer_request(uuid,uuid,uuid,uuid,text,timestamptz,timestamptz,integer,uuid[]),public.update_customer_request(uuid,integer,text,text,timestamptz,timestamptz,integer),public.provider_invited_requests() from public,anon;
grant execute on function public.manage_own_address(text,uuid,text,text,text),public.create_customer_request(uuid,uuid,uuid,uuid,text,timestamptz,timestamptz,integer,uuid[]),public.update_customer_request(uuid,integer,text,text,timestamptz,timestamptz,integer),public.provider_invited_requests() to authenticated;
