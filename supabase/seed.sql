-- Synthetic catalog only; no real providers or personal information.
insert into public.service_categories (id,slug,name) values
 ('00000000-0000-4000-8000-000000000001','electrical','Electrical'),
 ('00000000-0000-4000-8000-000000000002','plumbing','Plumbing');
insert into public.services (id,category_id,slug,name) values
 ('00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000001','electrical-repair','Electrical repair'),
 ('00000000-0000-4000-8000-000000000012','00000000-0000-4000-8000-000000000002','plumbing-repair','Plumbing repair');
