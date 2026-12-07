-- Local-only synthetic benchmark; rolls back all fixture rows.
begin;
insert into auth.users(id,email,email_confirmed_at) select md5('benchmark-user-'||i)::uuid,'synthetic-benchmark-'||i||'@example.test',now() from generate_series(1,2000) i;
insert into public.profiles(id,role,display_name) select md5('benchmark-user-'||i)::uuid,'provider','Synthetic Benchmark '||lpad(i::text,5,'0') from generate_series(1,2000) i;
insert into public.provider_profiles(id,user_id,bio,experience_years,verification_status,active,availability) select md5('benchmark-provider-'||i)::uuid,md5('benchmark-user-'||i)::uuid,'Synthetic benchmark description',i%30,'approved',true,'Weekdays' from generate_series(1,2000) i;
insert into public.provider_services(provider_id,service_id,indicative_price_minor) select md5('benchmark-provider-'||i)::uuid,case when i%2=0 then '00000000-0000-4000-8000-000000000011'::uuid else '00000000-0000-4000-8000-000000000012'::uuid end,(i%100)*10000 from generate_series(1,2000) i;
insert into public.provider_areas(provider_id,pincode,locality) select md5('benchmark-provider-'||i)::uuid,case when i%2=0 then '411001' else '411002' end,'Synthetic area' from generate_series(1,2000) i;
set local role anon;
explain (analyze,buffers) select public.search_public_providers(p_keyword=>'Synthetic Benchmark',p_category=>'electrical',p_pincode=>'411001',p_sort=>'price');
explain (analyze,buffers) select public.search_public_providers(p_keyword=>'Synthetic Benchmark',p_sort=>'name');
rollback;
