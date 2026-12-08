begin;
create extension if not exists pgtap with schema extensions;
select no_plan();
select is((select count(*)::integer from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r' and c.relname in ('profiles','provider_profiles','service_categories','services','provider_services','provider_areas','provider_verifications','addresses','service_requests','request_invites','quotations','quotation_items','bookings','booking_status_history','reviews','notifications','support_tickets','audit_logs','idempotency_keys') and c.relrowsecurity),19,'all application tables have RLS');
select ok(not has_table_privilege('anon','public.profiles','select'),'anonymous users cannot select profiles');
select ok(not has_table_privilege('authenticated','public.profiles','insert'),'authenticated users cannot insert profiles or self-assign roles');
select ok(not has_column_privilege('authenticated','public.profiles','role','update'),'authenticated users cannot update role');
select ok(not has_column_privilege('authenticated','public.bookings','address_snapshot','select'),'generic booking access excludes private address');
select ok(not has_column_privilege('anon','public.reviews','customer_id','select'),'public reviews exclude customer identity');
select ok(not has_function_privilege('authenticated','public.accept_quote_skeleton()','execute'),'unimplemented acceptance cannot be invoked');
select ok(not has_function_privilege('authenticated','public.booking_transition_skeleton()','execute'),'unimplemented transitions cannot be invoked');
insert into auth.users(id,email,email_confirmed_at) values
 ('10000000-0000-4000-8000-000000000001','customer-a@example.test',now()),
 ('10000000-0000-4000-8000-000000000002','customer-b@example.test',now()),
 ('10000000-0000-4000-8000-000000000003','provider-a@example.test',now()),
 ('10000000-0000-4000-8000-000000000004','provider-b@example.test',now());
insert into public.profiles(id,role,display_name) values
 ('10000000-0000-4000-8000-000000000001','customer','Customer A'),
 ('10000000-0000-4000-8000-000000000002','customer','Customer B'),
 ('10000000-0000-4000-8000-000000000003','provider','Provider A'),
 ('10000000-0000-4000-8000-000000000004','provider','Provider B');
insert into public.provider_profiles(id,user_id,bio,verification_status,active) values
 ('20000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000003','Public description','approved',true),
 ('20000000-0000-4000-8000-000000000004','10000000-0000-4000-8000-000000000004','Hidden description','submitted',false);
insert into public.addresses(id,customer_id,address_line,locality,pincode) values
 ('30000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','Synthetic A','Pune','411001'),
 ('30000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000002','Synthetic B','Pune','411002');
select throws_ok($$insert into public.service_requests(customer_id,service_id,address_id,locality_snapshot,description,preferred_start,preferred_end) values ('10000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000011','30000000-0000-4000-8000-000000000002','Pune','Synthetic',now(),now()+interval '1 hour')$$,'23503',null,'cross-owner address rejected');
insert into public.service_requests(id,customer_id,service_id,address_id,locality_snapshot,description,preferred_start,preferred_end) values
 ('40000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000011','30000000-0000-4000-8000-000000000001','Pune','Synthetic',now(),now()+interval '1 hour');
insert into public.request_invites(request_id,provider_id) values
 ('40000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000003'),
 ('40000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000004');
insert into public.quotations(id,request_id,provider_id,version,status,total_minor,expires_at,proposed_start,proposed_end) values
 ('50000000-0000-4000-8000-000000000003','40000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000003',1,'submitted',100,now()+interval '1 day',now()+interval '2 days',now()+interval '2 days 1 hour'),
 ('50000000-0000-4000-8000-000000000004','40000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000004',1,'submitted',200,now()+interval '1 day',now()+interval '2 days',now()+interval '2 days 1 hour');
set local role anon;
select is((select count(*)::integer from public.public_provider_cards() where id in ('20000000-0000-4000-8000-000000000003','20000000-0000-4000-8000-000000000004')),1,'public projection shows approved active provider only');
select throws_ok('select * from public.profiles','42501',null,'anonymous profile access denied');
reset role;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select is((select count(*)::integer from public.addresses),1,'customer can read only own address');
select is((select address_line from public.addresses),'Synthetic A','customer sees own address');
select throws_ok($$update public.profiles set role='admin' where id='10000000-0000-4000-8000-000000000001'$$,'42501',null,'self-promotion denied');
select throws_ok('select address_snapshot from public.bookings','42501',null,'booking address projection denied');
reset role;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select is((select count(*)::integer from public.service_requests),0,'another customer cannot read request');
select is((select count(*)::integer from public.quotations),0,'another customer cannot read quotes');
reset role;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000003',true);
set local role authenticated;
select is((select count(*)::integer from public.quotations),1,'invited provider sees only own quote');
select is((select total_minor from public.quotations),100::bigint,'competing provider quote remains private');
select is((select count(*)::integer from public.addresses),0,'provider cannot read customer addresses');
select throws_ok('select * from public.request_invites','42501',null,'direct invitation reads denied pending redacted projection');
reset role;
select * from finish();
rollback;
