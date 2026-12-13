-- Acceptance is a single transaction; lifecycle transitions remain ungranted.
drop policy participant_booking on public.bookings;
create policy participant_booking on public.bookings for select to authenticated using (
 (public.is_active_customer() and customer_id=(select auth.uid())) or
 (public.is_active_provider() and exists(select 1 from public.provider_profiles p where p.id=provider_id and p.user_id=(select auth.uid())))
);

create function public.accept_customer_quote(p_key uuid,p_quote uuid,p_quote_version integer,p_request_revision integer) returns uuid
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); request_id uuid; req public.service_requests%rowtype; q public.quotations%rowtype; prior public.idempotency_keys%rowtype; provider public.provider_profiles%rowtype; address_row public.addresses%rowtype; payload_hash text; item_data jsonb; computed_total bigint; item_count integer; booking_id uuid;
begin
 if not public.is_active_customer() then raise exception 'not authorized' using errcode='42501'; end if;
 if p_key is null or p_quote is null or p_quote_version is null or p_quote_version<1 or p_request_revision is null or p_request_revision<0 then raise exception 'invalid acceptance' using errcode='22023'; end if;
 select r.id into request_id from public.quotations x join public.service_requests r on r.id=x.request_id where x.id=p_quote and r.customer_id=actor;
 if not found then raise exception 'quotation unavailable' using errcode='42501'; end if;
 payload_hash:=encode(sha256(convert_to(jsonb_build_array(p_quote,p_quote_version,p_request_revision)::text,'UTF8')),'hex');
 perform pg_advisory_xact_lock(hashtextextended(actor::text||':accept_quote:'||p_key::text,0));
 select * into req from public.service_requests r where r.id=request_id and r.customer_id=actor for update;
 perform 1 from public.profiles u join auth.users a on a.id=u.id where u.id=actor and u.role='customer' and u.account_status='active' and a.email_confirmed_at is not null for share of u;
 if not found then raise exception 'not authorized' using errcode='42501'; end if;
 select * into prior from public.idempotency_keys where actor_id=actor and operation='accept_quote' and key=p_key::text;
 if found then if prior.request_hash<>payload_hash then raise exception 'idempotency conflict' using errcode='23505'; end if; return prior.response_ref; end if;
 if req.status<>'open' or req.revision<>p_request_revision then raise exception 'request state conflict' using errcode='40001'; end if;
 select * into q from public.quotations x where x.id=p_quote and x.request_id=req.id;
 if not found then raise exception 'quotation unavailable' using errcode='42501'; end if;
 select * into provider from public.provider_profiles p where p.id=q.provider_id and p.verification_status='approved' and p.active for share;
 if not found then raise exception 'provider unavailable' using errcode='40001'; end if;
 perform 1 from public.profiles u join auth.users a on a.id=u.id where u.id=provider.user_id and u.role='provider' and u.account_status='active' and a.email_confirmed_at is not null for share of u;
 if not found then raise exception 'provider unavailable' using errcode='40001'; end if;
 select * into q from public.quotations x where x.id=p_quote and x.request_id=req.id and x.provider_id=provider.id for update;
 if not found or q.version<>p_quote_version or q.request_revision<>req.revision or q.status<>'submitted' or q.expires_at<=clock_timestamp() or q.proposed_start<=clock_timestamp() then raise exception 'quotation state conflict' using errcode='40001'; end if;
 select * into address_row from public.addresses a where a.id=req.address_id and a.customer_id=actor for share;
 if not found then raise exception 'address unavailable' using errcode='40001'; end if;
 if not exists(select 1 from public.request_invites i join public.services s on s.id=req.service_id and s.active join public.service_categories c on c.id=s.category_id and c.active join public.provider_services ps on ps.provider_id=i.provider_id and ps.service_id=req.service_id join public.provider_areas pa on pa.provider_id=i.provider_id and pa.pincode=address_row.pincode where i.request_id=req.id and i.provider_id=provider.id) then raise exception 'provider unavailable' using errcode='40001'; end if;
 select coalesce(jsonb_agg(jsonb_build_object('label',i.label,'quantity',i.quantity,'unitMinor',i.unit_minor,'lineTotalMinor',i.line_total_minor) order by i.id),'[]'::jsonb),count(*)::integer,coalesce(sum(i.line_total_minor),0)::bigint into item_data,item_count,computed_total from public.quotation_items i where i.quotation_id=q.id;
 if item_count not between 1 and 20 or q.currency<>'INR' or computed_total<>q.total_minor or computed_total<0 or computed_total>1000000000 then raise exception 'quotation total conflict' using errcode='40001'; end if;
 insert into public.bookings(request_id,quotation_id,customer_id,provider_id,price_snapshot,address_snapshot,total_minor,currency,status,scheduled_start,scheduled_end)
 values(req.id,q.id,actor,provider.id,jsonb_build_object('quotationId',q.id,'version',q.version,'requestRevision',q.request_revision,'items',item_data,'totalMinor',q.total_minor,'currency',q.currency,'scope',q.work_scope,'exclusions',q.exclusions,'durationMinutes',q.duration_minutes,'availableFrom',q.proposed_start,'availableUntil',q.proposed_end,'expiresAt',q.expires_at),jsonb_build_object('addressLine',address_row.address_line,'locality',address_row.locality,'pincode',address_row.pincode),q.total_minor,q.currency,'pending_confirmation',q.proposed_start,q.proposed_end) returning id into booking_id;
 update public.quotations set status='accepted',updated_at=now() where id=q.id;
 update public.quotations set status=case when expires_at<=clock_timestamp() then 'expired' else 'superseded' end,updated_at=now() where request_id=req.id and id<>q.id and status='submitted';
 update public.service_requests set status='booked',revision=revision+1,updated_at=now() where id=req.id;
 insert into public.booking_status_history(booking_id,actor_id,from_status,to_status) values(booking_id,actor,null,'pending_confirmation');
 insert into public.audit_logs(actor_id,action,entity_type,entity_id,safe_metadata) values(actor,'booking.quote_accepted','booking',booking_id,jsonb_build_object('requestId',req.id,'quotationId',q.id));
 insert into public.idempotency_keys(actor_id,operation,key,request_hash,response_ref,expires_at) values(actor,'accept_quote',p_key::text,payload_hash,booking_id,now()+interval '7 days');
 return booking_id;
end $$;

create function public.read_own_bookings(p_id uuid default null,p_before timestamptz default null,p_before_id uuid default null,p_limit integer default 10) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=auth.uid(); customer boolean; provider boolean; result jsonb;
begin
 customer:=public.is_active_customer(); provider:=public.is_active_provider();
 if not customer and not provider then raise exception 'not authorized' using errcode='42501'; end if;
 if p_limit is null or p_limit not between 1 and 20 or (p_before is null)<>(p_before_id is null) then raise exception 'invalid pagination' using errcode='22023'; end if;
 with page as (select b.* from public.bookings b where ((customer and b.customer_id=actor) or (provider and exists(select 1 from public.provider_profiles p where p.id=b.provider_id and p.user_id=actor))) and (p_id is null or b.id=p_id) and (p_before is null or (b.created_at,b.id)<(p_before,p_before_id)) order by b.created_at desc,b.id desc limit p_limit+1)
 select coalesce(jsonb_agg(jsonb_build_object('id',b.id,'requestId',b.request_id,'quotationId',b.quotation_id,'status',b.status,'terms',b.price_snapshot,'totalMinor',b.total_minor,'currency',b.currency,'start',b.scheduled_start,'end',b.scheduled_end,'createdAt',b.created_at,'address',case when customer or (provider and b.status in ('confirmed','in_progress','work_done','completed','disputed')) then b.address_snapshot else null end) order by b.created_at desc,b.id desc),'[]'::jsonb) into result from page b;
 return result;
end $$;
revoke all on function public.accept_customer_quote(uuid,uuid,integer,integer),public.read_own_bookings(uuid,timestamptz,uuid,integer) from public,anon;
grant execute on function public.accept_customer_quote(uuid,uuid,integer,integer),public.read_own_bookings(uuid,timestamptz,uuid,integer) to authenticated;
