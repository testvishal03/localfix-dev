-- Provider review operations are transactional, actor-scoped, and do not grant table writes.
alter table public.provider_profiles drop constraint provider_profiles_verification_status_check;
alter table public.provider_profiles add constraint provider_profiles_verification_status_check check (verification_status in ('draft','submitted','needs_correction','approved','rejected','suspended'));
alter table public.provider_profiles add column availability text not null default '' check (length(availability) <= 500);
alter table public.provider_services add column indicative_price_minor integer check (indicative_price_minor between 0 and 100000000);
alter table public.provider_verifications drop constraint provider_verifications_decision_check;
alter table public.provider_verifications add constraint provider_verifications_decision_check check (decision in ('approved','rejected','needs_correction','suspended'));
create index provider_review_queue_idx on public.provider_profiles(verification_status, updated_at);

create function public.save_provider_draft(p_bio text, p_experience integer, p_availability text, p_services jsonb, p_areas jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare actor uuid := auth.uid(); provider public.provider_profiles%rowtype; item jsonb; sid uuid; price integer;
begin
  if not exists(select 1 from public.profiles p join auth.users u on u.id=p.id where p.id=actor and p.role='provider' and p.account_status='active' and u.email_confirmed_at is not null) then raise exception 'not authorized' using errcode='42501'; end if;
  if p_bio is null or length(trim(p_bio)) not between 1 and 2000 or p_experience is null or p_experience not between 0 and 80 or p_availability is null or length(trim(p_availability)) not between 1 and 500 then raise exception 'invalid profile' using errcode='22023'; end if;
  if jsonb_typeof(p_services) <> 'array' or jsonb_array_length(p_services) not between 1 and 30 or jsonb_typeof(p_areas) <> 'array' or jsonb_array_length(p_areas) not between 1 and 30 then raise exception 'invalid selections' using errcode='22023'; end if;
  insert into public.provider_profiles(user_id) values(actor) on conflict(user_id) do nothing;
  select * into provider from public.provider_profiles where user_id=actor for update;
  if provider.verification_status not in ('draft','needs_correction','rejected') then raise exception 'profile cannot be edited in current state' using errcode='23514'; end if;
  update public.provider_profiles set bio=trim(p_bio),experience_years=p_experience,availability=trim(p_availability),updated_at=now() where id=provider.id;
  delete from public.provider_services where provider_id=provider.id;
  for item in select value from jsonb_array_elements(p_services) loop
    if jsonb_typeof(item) <> 'object' or not (item ? 'serviceId') or not (item ? 'priceMinor') or (select count(*) from jsonb_object_keys(item)) <> 2 then raise exception 'invalid service' using errcode='22023'; end if;
    sid := (item->>'serviceId')::uuid; price := (item->>'priceMinor')::integer;
    if price is null or price not between 0 and 100000000 or not exists(select 1 from public.services s join public.service_categories c on c.id=s.category_id where s.id=sid and s.active and c.active) then raise exception 'invalid service' using errcode='22023'; end if;
    insert into public.provider_services(provider_id,service_id,indicative_price_minor) values(provider.id,sid,price);
  end loop;
  delete from public.provider_areas where provider_id=provider.id;
  for item in select value from jsonb_array_elements(p_areas) loop
    if jsonb_typeof(item) <> 'object' or not (item ? 'pincode') or not (item ? 'locality') or (select count(*) from jsonb_object_keys(item)) <> 2 or coalesce(item->>'pincode','') !~ '^[0-9]{6}$' or length(trim(coalesce(item->>'locality',''))) not between 1 and 100 then raise exception 'invalid area' using errcode='22023'; end if;
    insert into public.provider_areas(provider_id,pincode,locality) values(provider.id,item->>'pincode',trim(item->>'locality'));
  end loop;
  return provider.id;
end $$;

create function public.submit_provider_review() returns void language plpgsql security definer set search_path = '' as $$
declare actor uuid := auth.uid(); provider public.provider_profiles%rowtype;
begin
  if not exists(select 1 from public.profiles p join auth.users u on u.id=p.id where p.id=actor and p.role='provider' and p.account_status='active' and u.email_confirmed_at is not null) then raise exception 'not authorized' using errcode='42501'; end if;
  select * into provider from public.provider_profiles where user_id=actor for update;
  if not found or provider.verification_status not in ('draft','needs_correction','rejected') then raise exception 'invalid state' using errcode='23514'; end if;
  if length(trim(provider.bio))=0 or length(trim(provider.availability))=0 or not exists(select 1 from public.provider_services where provider_id=provider.id) or not exists(select 1 from public.provider_areas where provider_id=provider.id) then raise exception 'incomplete profile' using errcode='23514'; end if;
  update public.provider_profiles set verification_status='submitted',active=false,updated_at=now() where id=provider.id;
end $$;

create function public.review_provider(p_provider_id uuid,p_expected_status text,p_decision text,p_reason text) returns void language plpgsql security definer set search_path = '' as $$
declare actor uuid := auth.uid(); provider public.provider_profiles%rowtype;
begin
  if not exists(select 1 from public.profiles p join auth.users u on u.id=p.id where p.id=actor and p.role='admin' and p.account_status='active' and u.email_confirmed_at is not null) then raise exception 'not authorized' using errcode='42501'; end if;
  if p_reason is null or length(trim(p_reason)) not between 1 and 1000 then raise exception 'reason required' using errcode='22023'; end if;
  select * into provider from public.provider_profiles where id=p_provider_id for update;
  if not found or provider.user_id=actor or provider.verification_status is distinct from p_expected_status then raise exception 'state conflict' using errcode='40001'; end if;
  if not ((provider.verification_status='submitted' and p_decision in ('approved','rejected','needs_correction')) or (provider.verification_status='approved' and p_decision='suspended')) then raise exception 'invalid transition' using errcode='23514'; end if;
  update public.provider_profiles set verification_status=p_decision,active=(p_decision='approved'),updated_at=now() where id=provider.id;
  if p_decision='suspended' then update public.profiles set account_status='suspended',updated_at=now() where id=provider.user_id; end if;
  insert into public.provider_verifications(provider_id,reviewer_id,decision,reason) values(provider.id,actor,p_decision,trim(p_reason));
  insert into public.audit_logs(actor_id,action,entity_type,entity_id,safe_metadata) values(actor,'provider.'||p_decision,'provider_profile',provider.id,jsonb_build_object('from',provider.verification_status,'to',p_decision));
end $$;

create function public.own_provider_details() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare actor uuid := auth.uid(); result jsonb;
begin
  if not exists(select 1 from public.profiles p join auth.users u on u.id=p.id where p.id=actor and p.role='provider' and p.account_status='active' and u.email_confirmed_at is not null) then raise exception 'not authorized' using errcode='42501'; end if;
  select jsonb_build_object('id',p.id,'bio',p.bio,'experience',p.experience_years,'availability',p.availability,'status',p.verification_status,'services',coalesce((select jsonb_agg(jsonb_build_object('serviceId',s.service_id,'priceMinor',s.indicative_price_minor)) from public.provider_services s where s.provider_id=p.id),'[]'::jsonb),'areas',coalesce((select jsonb_agg(jsonb_build_object('pincode',a.pincode,'locality',a.locality)) from public.provider_areas a where a.provider_id=p.id),'[]'::jsonb),'feedback',(select v.reason from public.provider_verifications v where v.provider_id=p.id order by v.reviewed_at desc limit 1)) into result from public.provider_profiles p where p.user_id=actor;
  return result;
end $$;

create function public.admin_provider_queue() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists(select 1 from public.profiles p join auth.users u on u.id=p.id where p.id=auth.uid() and p.role='admin' and p.account_status='active' and u.email_confirmed_at is not null) then raise exception 'not authorized' using errcode='42501'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'name',u.display_name,'status',p.verification_status,'bio',p.bio,'experience',p.experience_years,'availability',p.availability,'services',coalesce((select jsonb_agg(jsonb_build_object('name',s.name,'priceMinor',ps.indicative_price_minor)) from public.provider_services ps join public.services s on s.id=ps.service_id where ps.provider_id=p.id),'[]'::jsonb),'areas',coalesce((select jsonb_agg(jsonb_build_object('pincode',a.pincode,'locality',a.locality)) from public.provider_areas a where a.provider_id=p.id),'[]'::jsonb)) order by p.updated_at desc) from public.provider_profiles p join public.profiles u on u.id=p.user_id),'[]'::jsonb);
end $$;

-- This function is executable only by the database owner/operator, never API roles.
create function public.operator_provision_admin(p_target uuid,p_reason text) returns void language plpgsql security invoker set search_path = '' as $$
begin
  if p_reason is null or length(trim(p_reason)) not between 1 and 1000 then raise exception 'reason required' using errcode='22023'; end if;
  if not exists(select 1 from auth.users where id=p_target and email_confirmed_at is not null) then raise exception 'confirmed account required' using errcode='22023'; end if;
  update public.profiles set role='admin',updated_at=now() where id=p_target and role='customer' and account_status='active';
  if not found then raise exception 'active customer profile required' using errcode='22023'; end if;
  insert into public.audit_logs(actor_id,action,entity_type,entity_id,safe_metadata) values(p_target,'admin.operator_provision','profile',p_target,jsonb_build_object('reason',trim(p_reason),'operator',session_user));
end $$;
revoke all on function public.operator_provision_admin(uuid,text) from public,anon,authenticated;
revoke all on function public.save_provider_draft(text,integer,text,jsonb,jsonb),public.submit_provider_review(),public.review_provider(uuid,text,text,text),public.own_provider_details(),public.admin_provider_queue() from public,anon;
grant execute on function public.save_provider_draft(text,integer,text,jsonb,jsonb),public.submit_provider_review(),public.review_provider(uuid,text,text,text),public.own_provider_details(),public.admin_provider_queue() to authenticated;
