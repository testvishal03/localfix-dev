create or replace function public.admin_provider_queue() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists(select 1 from public.profiles p join auth.users u on u.id=p.id where p.id=auth.uid() and p.role='admin' and p.account_status='active' and u.email_confirmed_at is not null) then raise exception 'not authorized' using errcode='42501'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'name',u.display_name,'status',p.verification_status,'bio',p.bio,'experience',p.experience_years,'availability',p.availability,'services',coalesce((select jsonb_agg(jsonb_build_object('name',s.name,'priceMinor',ps.indicative_price_minor)) from public.provider_services ps join public.services s on s.id=ps.service_id where ps.provider_id=p.id),'[]'::jsonb),'areas',coalesce((select jsonb_agg(jsonb_build_object('pincode',a.pincode,'locality',a.locality,'city',a.city)) from public.provider_areas a where a.provider_id=p.id),'[]'::jsonb)) order by p.updated_at desc) from public.provider_profiles p join public.profiles u on u.id=p.user_id),'[]'::jsonb);
end $$;

