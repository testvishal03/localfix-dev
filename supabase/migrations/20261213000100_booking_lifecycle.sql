-- Milestone 10: participant transitions; direct writes remain denied.
alter table public.bookings add column revision integer not null default 0 check (revision >= 0);

create function public.transition_booking(p_key uuid,p_booking uuid,p_revision integer,p_action text,p_reason text default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); b public.bookings%rowtype; req_id uuid; provider_user uuid; provider_ok boolean; customer_ok boolean; actor_role text; dest text; reason text:=nullif(btrim(p_reason),''); prior public.idempotency_keys%rowtype; digest text;
begin
 if actor is null or p_key is null or p_booking is null or p_revision is null or p_revision<0 or p_action not in ('confirm','decline','cancel','start','work_done','complete','dispute') or p_action is null then raise exception 'invalid transition' using errcode='22023'; end if;
 if (p_action in ('decline','cancel','dispute') and (reason is null or length(reason) not between 3 and 500)) or (p_action not in ('decline','cancel','dispute') and reason is not null) then raise exception 'invalid reason' using errcode='22023'; end if;
 select x.request_id,p.user_id into req_id,provider_user from public.bookings x join public.provider_profiles p on p.id=x.provider_id where x.id=p_booking and (x.customer_id=actor or p.user_id=actor);
 if not found then raise exception 'booking unavailable' using errcode='42501'; end if;
 digest:=encode(sha256(convert_to(jsonb_build_array(p_booking,p_revision,p_action,reason)::text,'UTF8')),'hex');
 perform pg_advisory_xact_lock(hashtextextended(actor::text||':booking_transition:'||p_key::text,0));
 perform 1 from public.service_requests r where r.id=req_id for update;
 select x.* into b from public.bookings x where x.id=p_booking;
 perform 1 from public.profiles u join auth.users a on a.id=u.id where u.id=b.customer_id and u.role='customer' and u.account_status='active' and a.email_confirmed_at is not null for share of u;
 customer_ok:=found;
 perform 1 from public.provider_profiles p where p.id=b.provider_id and p.verification_status='approved' and p.active for share;
 provider_ok:=found;
 perform 1 from public.profiles u join auth.users a on a.id=u.id where u.id=provider_user and u.role='provider' and u.account_status='active' and a.email_confirmed_at is not null for share of u;
 provider_ok:=provider_ok and found;
 if actor=b.customer_id and customer_ok then actor_role:='customer'; elsif actor=provider_user and provider_ok then actor_role:='provider'; else raise exception 'not authorized' using errcode='42501'; end if;
 select * into prior from public.idempotency_keys where actor_id=actor and operation='booking_transition' and key=p_key::text;
 if found then if prior.request_hash<>digest then raise exception 'idempotency conflict' using errcode='23505'; end if; return prior.response_ref; end if;
 select * into b from public.bookings x where x.id=p_booking for update;
 if b.revision<>p_revision then raise exception 'booking state conflict' using errcode='40001'; end if;
 dest:=case
 when actor_role='provider' and customer_ok and p_action='confirm' and b.status='pending_confirmation' then 'confirmed'
 when actor_role='provider' and customer_ok and p_action='decline' and b.status='pending_confirmation' then 'declined'
 when p_action='cancel' and b.status in ('pending_confirmation','confirmed') then 'cancelled'
 when actor_role='provider' and customer_ok and p_action='start' and b.status='confirmed' then 'in_progress'
 when actor_role='provider' and customer_ok and p_action='work_done' and b.status='in_progress' then 'work_done'
 when actor_role='customer' and p_action='complete' and b.status='work_done' then 'completed'
 when actor_role='customer' and p_action='dispute' and b.status in ('in_progress','work_done') then 'disputed'
 else null end;
 if dest is null then raise exception 'booking state conflict' using errcode='40001'; end if;
 update public.bookings set status=dest,revision=revision+1,updated_at=clock_timestamp() where id=b.id;
 insert into public.booking_status_history(booking_id,actor_id,from_status,to_status,reason,created_at) values(b.id,actor,b.status,dest,reason,clock_timestamp());
 insert into public.audit_logs(actor_id,action,entity_type,entity_id,safe_metadata) values(actor,'booking.transition','booking',b.id,jsonb_build_object('from',b.status,'to',dest,'revision',p_revision+1));
 insert into public.idempotency_keys(actor_id,operation,key,request_hash,response_ref,expires_at) values(actor,'booking_transition',p_key::text,digest,b.id,now()+interval '7 days');
 return b.id;
end $$;
revoke all on function public.transition_booking(uuid,uuid,integer,text,text) from public,anon;
grant execute on function public.transition_booking(uuid,uuid,integer,text,text) to authenticated;

create function public.booking_lifecycle_details(p_id uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=auth.uid(); b public.bookings%rowtype; result jsonb;
begin
 select x.* into b from public.bookings x where x.id=p_id and ((public.is_active_customer() and x.customer_id=actor) or (public.is_active_provider() and exists(select 1 from public.provider_profiles p where p.id=x.provider_id and p.user_id=actor)));
 if not found then raise exception 'booking unavailable' using errcode='42501'; end if;
 select jsonb_build_object('revision',b.revision,'history',coalesce(jsonb_agg(jsonb_build_object('from',h.from_status,'to',h.to_status,'reason',h.reason,'at',h.created_at) order by h.created_at,h.id),'[]'::jsonb)) into result from public.booking_status_history h where h.booking_id=b.id;
 return result;
end $$;
revoke all on function public.booking_lifecycle_details(uuid) from public,anon;
grant execute on function public.booking_lifecycle_details(uuid) to authenticated;
