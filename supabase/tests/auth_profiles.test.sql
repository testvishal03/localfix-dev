begin;
create extension if not exists pgtap with schema extensions;
select no_plan();
insert into auth.users(id,email,email_confirmed_at) values
 ('91000000-0000-4000-8000-000000000001','customer1@example.test',now()),
 ('91000000-0000-4000-8000-000000000002','provider1@example.test',now()),
 ('91000000-0000-4000-8000-000000000003','unconfirmed@example.test',null);
select ok(not has_function_privilege('anon','public.provision_own_profile(text,text)','execute'),'anonymous cannot provision');
select ok(not has_column_privilege('authenticated','public.profiles','role','update'),'direct role writes still denied');
set local role authenticated;
select set_config('request.jwt.claim.sub','91000000-0000-4000-8000-000000000003',true);
select throws_ok($$select public.provision_own_profile('customer','Unconfirmed')$$,'42501',null,'unconfirmed user cannot provision');
select set_config('request.jwt.claim.sub','91000000-0000-4000-8000-000000000001',true);
select throws_ok($$select public.provision_own_profile('admin','Escalation')$$,'22023',null,'admin signup forbidden');
select throws_ok($$select public.provision_own_profile('customer','  ')$$,'22023',null,'empty name rejected');
select is(public.provision_own_profile('customer',' Customer A '),'customer','verified customer can onboard');
select is(public.provision_own_profile('customer','Different name'),'customer','retry is idempotent');
select is((select display_name from public.profiles),'Customer A','retry does not overwrite profile');
select throws_ok($$select public.provision_own_profile('provider','Switch')$$,'23505',null,'role cannot be changed through onboarding');
select is(public.update_own_display_name(' Renamed '),'Renamed','allowlisted own name update succeeds');
select throws_ok($$update public.profiles set role='admin'$$,'42501',null,'direct privilege escalation denied');
select set_config('request.jwt.claim.sub','91000000-0000-4000-8000-000000000002',true);
select is(public.provision_own_profile('provider','Provider B'),'provider','provider can onboard');
select is((select count(*)::integer from public.profiles),1,'cannot read another user profile');
select is((select count(*)::integer from public.provider_profiles),0,'onboarding does not create verified provider');
select * from finish();
rollback;
