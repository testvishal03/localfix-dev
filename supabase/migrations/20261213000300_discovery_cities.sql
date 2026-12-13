-- City is unknown for existing service areas; no inferred backfill.
alter table public.provider_areas add column city text check (city is null or length(trim(city)) between 1 and 100);
create index provider_areas_city_idx on public.provider_areas(lower(city),provider_id) where city is not null;

create or replace function public.save_provider_draft(p_bio text, p_experience integer, p_availability text, p_services jsonb, p_areas jsonb)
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
    if jsonb_typeof(item) <> 'object' or not (item ? 'pincode') or not (item ? 'locality') or (select count(*) from jsonb_object_keys(item)) not in (2,3) or (item ? 'city' and length(trim(coalesce(item->>'city',''))) not between 1 and 100) or coalesce(item->>'pincode','') !~ '^[0-9]{6}$' or length(trim(coalesce(item->>'locality',''))) not between 1 and 100 then raise exception 'invalid area' using errcode='22023'; end if;
    insert into public.provider_areas(provider_id,pincode,locality,city) values(provider.id,item->>'pincode',trim(item->>'locality'),nullif(trim(item->>'city'),''));
  end loop;
  return provider.id;
end $$;


create or replace function public.own_provider_details() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare actor uuid := auth.uid(); result jsonb;
begin
  if not exists(select 1 from public.profiles p join auth.users u on u.id=p.id where p.id=actor and p.role='provider' and p.account_status='active' and u.email_confirmed_at is not null) then raise exception 'not authorized' using errcode='42501'; end if;
  select jsonb_build_object('id',p.id,'bio',p.bio,'experience',p.experience_years,'availability',p.availability,'status',p.verification_status,'services',coalesce((select jsonb_agg(jsonb_build_object('serviceId',s.service_id,'priceMinor',s.indicative_price_minor)) from public.provider_services s where s.provider_id=p.id),'[]'::jsonb),'areas',coalesce((select jsonb_agg(jsonb_build_object('pincode',a.pincode,'locality',a.locality,'city',a.city)) from public.provider_areas a where a.provider_id=p.id),'[]'::jsonb),'feedback',(select v.reason from public.provider_verifications v where v.provider_id=p.id order by v.review_order desc limit 1)) into result from public.provider_profiles p where p.user_id=actor;
  return result;
end $$;

create function public.search_public_providers_by_city(
  p_keyword text default '', p_category text default '', p_service text default '',
  p_city text default '', p_locality text default '', p_pincode text default '', p_min_price integer default null,
  p_max_price integer default null, p_sort text default 'name', p_limit integer default 12,
  p_after_id uuid default null, p_after_name text default null, p_after_price integer default null
) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
  if p_city is null or length(p_city)>100 or p_keyword is null or length(p_keyword)>100 or p_category is null or length(p_category)>80 or p_service is null or length(p_service)>80 or p_locality is null or length(p_locality)>100 or p_pincode is null or (p_pincode<>'' and p_pincode !~ '^[0-9]{6}$') or p_sort not in ('name','price') or p_sort is null or p_limit is null or p_limit not between 1 and 20 or (p_min_price is not null and p_min_price not between 0 and 100000000) or (p_max_price is not null and p_max_price not between 0 and 100000000) or (p_min_price is not null and p_max_price is not null and p_min_price>p_max_price) or (p_after_id is null and (p_after_name is not null or p_after_price is not null)) or (p_after_id is not null and ((p_sort='name' and (p_after_name is null or length(p_after_name)>100 or p_after_price is not null)) or (p_sort='price' and (p_after_price is null or p_after_price not between 0 and 100000000 or p_after_name is not null)))) then
    raise exception 'invalid discovery parameters' using errcode='22023';
  end if;
  with eligible as (
    select c.id,c.display_name,c.bio,c.experience_years,p.availability, matched.price
    from public.public_provider_cards() c
    join public.provider_profiles p on p.id=c.id
    join lateral (
      select min(ps.indicative_price_minor) as price
      from public.provider_services ps join public.services s on s.id=ps.service_id join public.service_categories cat on cat.id=s.category_id
      where ps.provider_id=c.id and s.active and cat.active and ps.indicative_price_minor is not null
        and (p_category='' or cat.slug=p_category) and (p_service='' or s.slug=p_service)
        and (p_min_price is null or ps.indicative_price_minor>=p_min_price) and (p_max_price is null or ps.indicative_price_minor<=p_max_price)
    ) matched on matched.price is not null
    where (p_keyword='' or position(lower(p_keyword) in lower(c.display_name||' '||c.bio))>0 or exists(select 1 from public.provider_services ps join public.services s on s.id=ps.service_id join public.service_categories cat on cat.id=s.category_id where ps.provider_id=c.id and s.active and cat.active and position(lower(p_keyword) in lower(s.name||' '||cat.name))>0))
      and ((p_city='' and p_locality='' and p_pincode='') or exists(select 1 from public.provider_areas a where a.provider_id=c.id and (p_city='' or lower(a.city)=lower(trim(p_city))) and (p_locality='' or position(lower(p_locality) in lower(a.locality))>0) and (p_pincode='' or a.pincode=p_pincode)))
  ), page as (
    select * from eligible e
    where p_after_id is null or (p_sort='name' and (e.display_name collate "C",e.id)>(p_after_name collate "C",p_after_id)) or (p_sort='price' and (e.price,e.id)>(p_after_price,p_after_id))
    order by case when p_sort='name' then e.display_name end collate "C", case when p_sort='price' then e.price end, e.id
    limit p_limit+1
  )
  select coalesce(jsonb_agg(jsonb_build_object('id',e.id,'name',e.display_name,'bio',e.bio,'experience',e.experience_years,'availability',e.availability,'priceMinor',e.price,
    'services',coalesce((select jsonb_agg(jsonb_build_object('name',s.name,'category',cat.name,'priceMinor',ps.indicative_price_minor) order by s.name,s.id) from public.provider_services ps join public.services s on s.id=ps.service_id join public.service_categories cat on cat.id=s.category_id where ps.provider_id=e.id and s.active and cat.active),'[]'::jsonb),
    'areas',coalesce((select jsonb_agg(jsonb_build_object('locality',a.locality,'pincode',a.pincode,'city',a.city) order by a.locality,a.pincode) from public.provider_areas a where a.provider_id=e.id),'[]'::jsonb))
    order by case when p_sort='name' then e.display_name end collate "C",case when p_sort='price' then e.price end,e.id),'[]'::jsonb) into result from page e;
  return result;
end $$;


create or replace function public.public_provider_detail(p_id uuid) returns jsonb language sql stable security definer set search_path='' as $$
  select jsonb_build_object('id',c.id,'name',c.display_name,'bio',c.bio,'experience',c.experience_years,'availability',p.availability,
    'services',coalesce((select jsonb_agg(jsonb_build_object('name',s.name,'category',cat.name,'priceMinor',ps.indicative_price_minor) order by s.name,s.id) from public.provider_services ps join public.services s on s.id=ps.service_id join public.service_categories cat on cat.id=s.category_id where ps.provider_id=c.id and s.active and cat.active),'[]'::jsonb),
    'areas',coalesce((select jsonb_agg(jsonb_build_object('locality',a.locality,'pincode',a.pincode,'city',a.city) order by a.locality,a.pincode) from public.provider_areas a where a.provider_id=c.id),'[]'::jsonb))
  from public.public_provider_cards() c join public.provider_profiles p on p.id=c.id where c.id=p_id
$$;

revoke all on function public.search_public_providers_by_city(text,text,text,text,text,text,integer,integer,text,integer,uuid,text,integer) from public;
grant execute on function public.search_public_providers_by_city(text,text,text,text,text,text,integer,integer,text,integer,uuid,text,integer) to anon,authenticated;
