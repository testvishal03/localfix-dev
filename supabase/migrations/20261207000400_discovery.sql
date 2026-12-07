-- Public discovery extends the existing eligible-provider projection without exposing tables.
create index provider_public_eligible_idx on public.provider_profiles(id) where verification_status='approved' and active;
create index provider_services_price_idx on public.provider_services(service_id,indicative_price_minor,provider_id);
create index provider_areas_provider_idx on public.provider_areas(provider_id,pincode);

create function public.search_public_providers(
  p_keyword text default '', p_category text default '', p_service text default '',
  p_locality text default '', p_pincode text default '', p_min_price integer default null,
  p_max_price integer default null, p_sort text default 'name', p_limit integer default 12,
  p_after_id uuid default null, p_after_name text default null, p_after_price integer default null
) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
  if p_keyword is null or length(p_keyword)>100 or p_category is null or length(p_category)>80 or p_service is null or length(p_service)>80 or p_locality is null or length(p_locality)>100 or p_pincode is null or (p_pincode<>'' and p_pincode !~ '^[0-9]{6}$') or p_sort not in ('name','price') or p_sort is null or p_limit is null or p_limit not between 1 and 20 or (p_min_price is not null and p_min_price not between 0 and 100000000) or (p_max_price is not null and p_max_price not between 0 and 100000000) or (p_min_price is not null and p_max_price is not null and p_min_price>p_max_price) or (p_after_id is null and (p_after_name is not null or p_after_price is not null)) or (p_after_id is not null and ((p_sort='name' and (p_after_name is null or length(p_after_name)>100 or p_after_price is not null)) or (p_sort='price' and (p_after_price is null or p_after_price not between 0 and 100000000 or p_after_name is not null)))) then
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
      and ((p_locality='' and p_pincode='') or exists(select 1 from public.provider_areas a where a.provider_id=c.id and (p_locality='' or position(lower(p_locality) in lower(a.locality))>0) and (p_pincode='' or a.pincode=p_pincode)))
  ), page as (
    select * from eligible e
    where p_after_id is null or (p_sort='name' and (e.display_name collate "C",e.id)>(p_after_name collate "C",p_after_id)) or (p_sort='price' and (e.price,e.id)>(p_after_price,p_after_id))
    order by case when p_sort='name' then e.display_name end collate "C", case when p_sort='price' then e.price end, e.id
    limit p_limit+1
  )
  select coalesce(jsonb_agg(jsonb_build_object('id',e.id,'name',e.display_name,'bio',e.bio,'experience',e.experience_years,'availability',e.availability,'priceMinor',e.price,
    'services',coalesce((select jsonb_agg(jsonb_build_object('name',s.name,'category',cat.name,'priceMinor',ps.indicative_price_minor) order by s.name,s.id) from public.provider_services ps join public.services s on s.id=ps.service_id join public.service_categories cat on cat.id=s.category_id where ps.provider_id=e.id and s.active and cat.active),'[]'::jsonb),
    'areas',coalesce((select jsonb_agg(jsonb_build_object('locality',a.locality,'pincode',a.pincode) order by a.locality,a.pincode) from public.provider_areas a where a.provider_id=e.id),'[]'::jsonb))
    order by case when p_sort='name' then e.display_name end collate "C",case when p_sort='price' then e.price end,e.id),'[]'::jsonb) into result from page e;
  return result;
end $$;

create function public.public_provider_detail(p_id uuid) returns jsonb language sql stable security definer set search_path='' as $$
  select jsonb_build_object('id',c.id,'name',c.display_name,'bio',c.bio,'experience',c.experience_years,'availability',p.availability,
    'services',coalesce((select jsonb_agg(jsonb_build_object('name',s.name,'category',cat.name,'priceMinor',ps.indicative_price_minor) order by s.name,s.id) from public.provider_services ps join public.services s on s.id=ps.service_id join public.service_categories cat on cat.id=s.category_id where ps.provider_id=c.id and s.active and cat.active),'[]'::jsonb),
    'areas',coalesce((select jsonb_agg(jsonb_build_object('locality',a.locality,'pincode',a.pincode) order by a.locality,a.pincode) from public.provider_areas a where a.provider_id=c.id),'[]'::jsonb))
  from public.public_provider_cards() c join public.provider_profiles p on p.id=c.id where c.id=p_id
$$;
revoke all on function public.search_public_providers(text,text,text,text,text,integer,integer,text,integer,uuid,text,integer),public.public_provider_detail(uuid) from public;
grant execute on function public.search_public_providers(text,text,text,text,text,integer,integer,text,integer,uuid,text,integer),public.public_provider_detail(uuid) to anon,authenticated;
