-- Strict item types and request status in participant-only quotation history.
create or replace function public.submit_provider_quote(p_key uuid,p_request uuid,p_request_revision integer,p_previous uuid,p_items jsonb,p_scope text,p_duration integer,p_exclusions text,p_start timestamptz,p_end timestamptz,p_expires timestamptz) returns uuid
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); req public.service_requests%rowtype; provider uuid; old_quote public.quotations%rowtype; prior public.idempotency_keys%rowtype; payload_hash text; item jsonb; qty integer; unit bigint; total bigint:=0; next_version integer; new_id uuid;
begin
 if not public.is_active_provider() then raise exception 'not authorized' using errcode='42501'; end if;
 if p_key is null or p_request is null or p_request_revision is null or p_request_revision<0 or p_scope is null or length(trim(p_scope)) not between 1 and 2000 or p_duration is null or p_duration not between 1 and 525600 or p_exclusions is null or length(p_exclusions)>1000 or p_start is null or p_end is null or p_expires is null or p_end<=p_start or p_end>p_start+interval '30 days' or jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 20 then raise exception 'invalid quotation' using errcode='22023'; end if;
 for item in select value from jsonb_array_elements(p_items) loop
  if jsonb_typeof(item) is distinct from 'object' or not(item ?& array['label','quantity','unitMinor']) or (select count(*) from jsonb_object_keys(item))<>3 or jsonb_typeof(item->'label') is distinct from 'string' or jsonb_typeof(item->'quantity') is distinct from 'number' or jsonb_typeof(item->'unitMinor') is distinct from 'number' or length(trim(item->>'label')) not between 1 and 200 or coalesce(item->>'quantity','') !~ '^[0-9]{1,4}$' or coalesce(item->>'unitMinor','') !~ '^[0-9]{1,9}$' then raise exception 'invalid item' using errcode='22023'; end if;
  qty:=(item->>'quantity')::integer; unit:=(item->>'unitMinor')::bigint;
  if qty not between 1 and 1000 or unit not between 0 and 100000000 then raise exception 'invalid item' using errcode='22023'; end if;
  total:=total+qty::bigint*unit;
  if total>1000000000 then raise exception 'quotation total exceeds limit' using errcode='22023'; end if;
 end loop;
 payload_hash:=encode(sha256(convert_to(jsonb_build_array(p_request,p_request_revision,p_previous,p_items,trim(p_scope),p_duration,trim(p_exclusions),p_start,p_end,p_expires)::text,'UTF8')),'hex');
 select * into req from public.service_requests where id=p_request for update;
 if not found then raise exception 'request unavailable' using errcode='42501'; end if;
 select p.id into provider from public.provider_profiles p where p.user_id=actor and p.verification_status='approved' and p.active for share;
 if not found then raise exception 'not authorized' using errcode='42501'; end if;
 perform 1 from public.profiles u join auth.users a on a.id=u.id where u.id=actor and u.role='provider' and u.account_status='active' and a.email_confirmed_at is not null for update of u;
 if not found then raise exception 'not authorized' using errcode='42501'; end if;
 select * into prior from public.idempotency_keys where actor_id=actor and operation='submit_quote' and key=p_key::text;
 if found then if prior.request_hash<>payload_hash then raise exception 'idempotency conflict' using errcode='23505'; end if; return prior.response_ref; end if;
 if req.status<>'open' or req.revision<>p_request_revision then raise exception 'request state conflict' using errcode='40001'; end if;
 if p_start<=now() or p_start>now()+interval '1 year' or p_expires<=now() or p_expires>now()+interval '30 days' then raise exception 'invalid quotation dates' using errcode='22023'; end if;
 if not exists(select 1 from public.request_invites i join public.services s on s.id=req.service_id and s.active join public.service_categories c on c.id=s.category_id and c.active join public.addresses a on a.id=req.address_id join public.provider_services ps on ps.provider_id=i.provider_id and ps.service_id=req.service_id join public.provider_areas pa on pa.provider_id=i.provider_id and pa.pincode=a.pincode where i.request_id=req.id and i.provider_id=provider) then raise exception 'invitation unavailable' using errcode='42501'; end if;
 update public.quotations set status='expired',updated_at=now() where request_id=req.id and provider_id=provider and status='submitted' and expires_at<=now();
 select * into old_quote from public.quotations where request_id=req.id and provider_id=provider and status='submitted' for update;
 if found then
  if old_quote.id is distinct from p_previous then raise exception 'quotation state conflict' using errcode='40001'; end if;
  update public.quotations set status='superseded',updated_at=now() where id=old_quote.id;
 elsif p_previous is not null then raise exception 'quotation state conflict' using errcode='40001'; end if;
 select coalesce(max(version),0)+1 into next_version from public.quotations where request_id=req.id and provider_id=provider;
 insert into public.quotations(request_id,provider_id,version,status,total_minor,currency,expires_at,proposed_start,proposed_end,exclusions,work_scope,duration_minutes,request_revision)
 values(req.id,provider,next_version,'submitted',total,'INR',p_expires,p_start,p_end,trim(p_exclusions),trim(p_scope),p_duration,req.revision) returning id into new_id;
 for item in select value from jsonb_array_elements(p_items) loop
  insert into public.quotation_items(quotation_id,label,quantity,unit_minor) values(new_id,trim(item->>'label'),(item->>'quantity')::integer,(item->>'unitMinor')::bigint);
 end loop;
 insert into public.idempotency_keys(actor_id,operation,key,request_hash,response_ref,expires_at) values(actor,'submit_quote',p_key::text,payload_hash,new_id,now()+interval '7 days');
 return new_id;
end $$;

create or replace function public.quotation_page(p_mode text,p_request uuid default null,p_before_time timestamptz default null,p_before_id uuid default null,p_limit integer default 10) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=auth.uid(); result jsonb; provider uuid;
begin
 if p_limit is null or p_limit not between 1 and 20 or (p_before_time is null)<>(p_before_id is null) or p_mode is null or p_mode not in ('provider','customer') then raise exception 'invalid pagination' using errcode='22023'; end if;
 if p_mode='customer' then
  if not public.is_active_customer() or p_request is null or not exists(select 1 from public.service_requests where id=p_request and customer_id=actor) then raise exception 'not authorized' using errcode='42501'; end if;
 else
  if not public.is_active_provider() then raise exception 'not authorized' using errcode='42501'; end if;
  select id into provider from public.provider_profiles where user_id=actor;
 end if;
 with page as (select q.*,u.display_name,r.status as request_status from public.quotations q join public.service_requests r on r.id=q.request_id join public.provider_profiles p on p.id=q.provider_id join public.profiles u on u.id=p.user_id where ((p_mode='customer' and q.request_id=p_request) or (p_mode='provider' and q.provider_id=provider and (p_request is null or q.request_id=p_request))) and (p_before_time is null or (q.created_at,q.id)<(p_before_time,p_before_id)) order by q.created_at desc,q.id desc limit p_limit+1)
 select coalesce(jsonb_agg(jsonb_build_object('id',q.id,'requestId',q.request_id,'providerName',q.display_name,'version',q.version,'status',case when q.status='submitted' and q.expires_at<=now() then 'expired' else q.status end,'totalMinor',q.total_minor,'currency',q.currency,'expiresAt',q.expires_at,'start',q.proposed_start,'end',q.proposed_end,'scope',q.work_scope,'durationMinutes',q.duration_minutes,'exclusions',q.exclusions,'createdAt',q.created_at,'requestRevision',q.request_revision,'requestStatus',q.request_status,'items',coalesce((select jsonb_agg(jsonb_build_object('label',i.label,'quantity',i.quantity,'unitMinor',i.unit_minor,'lineTotalMinor',i.line_total_minor) order by i.id) from public.quotation_items i where i.quotation_id=q.id),'[]'::jsonb)) order by q.created_at desc,q.id desc),'[]'::jsonb) into result from page q;
 return result;
end $$;
