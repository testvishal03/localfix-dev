begin;
create extension if not exists pgtap with schema extensions;
select no_plan();
insert into auth.users(id,email,email_confirmed_at) values
 ('92000000-0000-4000-8000-000000000001','provider-a@example.test',now()),
 ('92000000-0000-4000-8000-000000000002','provider-b@example.test',now()),
 ('92000000-0000-4000-8000-000000000003','admin@example.test',now());
insert into public.profiles(id,role,display_name) values
 ('92000000-0000-4000-8000-000000000001','provider','Provider test 92000000-0000-4000-8000-000000000001'),
 ('92000000-0000-4000-8000-000000000002','provider','Provider B'),
 ('92000000-0000-4000-8000-000000000003','customer','Admin');
select public.operator_provision_admin('92000000-0000-4000-8000-000000000003','Synthetic operator test');
select ok(not has_function_privilege('authenticated','public.operator_provision_admin(uuid,text)','execute'),'public users cannot provision admins');
select ok(not has_table_privilege('authenticated','public.provider_profiles','update'),'direct provider updates denied');
set local role authenticated;
select set_config('request.jwt.claim.sub','92000000-0000-4000-8000-000000000001',true);
select lives_ok($$select public.save_provider_draft('Synthetic professional',4,'Weekdays','[{"serviceId":"00000000-0000-4000-8000-000000000011","priceMinor":50000}]','[{"pincode":"411001","locality":"Synthetic area"}]')$$,'provider can save complete draft');
select is((public.own_provider_details()->>'status'),'draft','own draft visible');
select lives_ok($$select public.submit_provider_review()$$,'provider can submit');
select throws_ok($$select public.submit_provider_review()$$,'23514',null,'duplicate submission denied');
select throws_ok($$select public.review_provider((public.own_provider_details()->>'id')::uuid,'submitted','approved','self approval')$$,'42501',null,'self approval denied');
select throws_ok($$select public.admin_provider_queue()$$,'42501',null,'provider cannot read admin queue');
select is((select count(*)::integer from public.public_provider_cards() where display_name='Provider test 92000000-0000-4000-8000-000000000001'),0,'submitted provider is not public');
select set_config('request.jwt.claim.sub','92000000-0000-4000-8000-000000000002',true);
select is(public.own_provider_details(),null::jsonb,'other provider cannot read draft through own RPC');
select set_config('request.jwt.claim.sub','92000000-0000-4000-8000-000000000003',true);
select lives_ok($$select public.review_provider((select (j->>'id')::uuid from jsonb_array_elements(public.admin_provider_queue()) j where j->>'name'='Provider test 92000000-0000-4000-8000-000000000001'),'submitted','needs_correction','Please clarify')$$,'admin requests correction');
select set_config('request.jwt.claim.sub','92000000-0000-4000-8000-000000000001',true);
select is(public.own_provider_details()->>'feedback','Please clarify','provider sees review feedback');
select lives_ok($$select public.save_provider_draft('Corrected synthetic profile',5,'Weekdays','[{"serviceId":"00000000-0000-4000-8000-000000000011","priceMinor":50000}]','[{"pincode":"411001","locality":"Synthetic area"}]')$$,'provider can correct');
select lives_ok($$select public.submit_provider_review()$$,'provider can resubmit');
select set_config('request.jwt.claim.sub','92000000-0000-4000-8000-000000000003',true);
select lives_ok($$select public.review_provider((select (j->>'id')::uuid from jsonb_array_elements(public.admin_provider_queue()) j where j->>'name'='Provider test 92000000-0000-4000-8000-000000000001'),'submitted','rejected','Further changes required')$$,'admin can reject');
select set_config('request.jwt.claim.sub','92000000-0000-4000-8000-000000000001',true);
select is(public.own_provider_details()->>'feedback','Further changes required','provider sees rejection feedback');
select lives_ok($$select public.submit_provider_review()$$,'rejected provider can resubmit');
select set_config('request.jwt.claim.sub','92000000-0000-4000-8000-000000000003',true);
select lives_ok($$select public.review_provider((select (j->>'id')::uuid from jsonb_array_elements(public.admin_provider_queue()) j where j->>'name'='Provider test 92000000-0000-4000-8000-000000000001'),'submitted','approved','Reviewed')$$,'admin approves');
select is((select count(*)::integer from public.public_provider_cards() where display_name='Provider test 92000000-0000-4000-8000-000000000001'),1,'approved provider is public');
select throws_ok($$select public.review_provider((select (j->>'id')::uuid from jsonb_array_elements(public.admin_provider_queue()) j where j->>'name'='Provider test 92000000-0000-4000-8000-000000000001'),'submitted','rejected','Stale decision')$$,'40001',null,'stale conflicting decision denied');
select lives_ok($$select public.review_provider((select (j->>'id')::uuid from jsonb_array_elements(public.admin_provider_queue()) j where j->>'name'='Provider test 92000000-0000-4000-8000-000000000001'),'approved','suspended','Safety review')$$,'admin suspends');
select is((select count(*)::integer from public.public_provider_cards() where display_name='Provider test 92000000-0000-4000-8000-000000000001'),0,'suspended provider is not public');
reset role;
select is((select count(*)::integer from public.audit_logs where entity_id in (select id from public.provider_profiles where user_id='92000000-0000-4000-8000-000000000001')),4,'all four admin decisions audited');
select is((select count(*)::integer from public.audit_logs where action='admin.operator_provision' and entity_id='92000000-0000-4000-8000-000000000003'),1,'operator provisioning audited');
select is((select account_status from public.profiles where id='92000000-0000-4000-8000-000000000001'),'suspended','provider account suspended');
select * from finish();
rollback;
