-- Timestamps can tie (including within a single transaction); use a monotonic order.
alter table public.provider_verifications add column review_order bigint generated always as identity;
create unique index provider_verifications_review_order_idx on public.provider_verifications(review_order);
create or replace function public.own_provider_details() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare actor uuid := auth.uid(); result jsonb;
begin
  if not exists(select 1 from public.profiles p join auth.users u on u.id=p.id where p.id=actor and p.role='provider' and p.account_status='active' and u.email_confirmed_at is not null) then raise exception 'not authorized' using errcode='42501'; end if;
  select jsonb_build_object('id',p.id,'bio',p.bio,'experience',p.experience_years,'availability',p.availability,'status',p.verification_status,'services',coalesce((select jsonb_agg(jsonb_build_object('serviceId',s.service_id,'priceMinor',s.indicative_price_minor)) from public.provider_services s where s.provider_id=p.id),'[]'::jsonb),'areas',coalesce((select jsonb_agg(jsonb_build_object('pincode',a.pincode,'locality',a.locality)) from public.provider_areas a where a.provider_id=p.id),'[]'::jsonb),'feedback',(select v.reason from public.provider_verifications v where v.provider_id=p.id order by v.review_order desc limit 1)) into result from public.provider_profiles p where p.user_id=actor;
  return result;
end $$;
