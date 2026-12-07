-- Milestone 03: foundational schema. All client writes are intentionally denied.
create table public.profiles (
  id uuid primary key references auth.users(id),
  role text not null check (role in ('customer','provider','admin')),
  display_name text not null check (length(trim(display_name)) between 1 and 100),
  account_status text not null default 'active' check (account_status in ('active','suspended')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.provider_profiles (
  id uuid primary key default gen_random_uuid(), user_id uuid not null unique references public.profiles(id),
  bio text not null default '', experience_years integer not null default 0 check (experience_years between 0 and 80),
  verification_status text not null default 'draft' check (verification_status in ('draft','submitted','approved','rejected','suspended')),
  active boolean not null default false, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.service_categories (
  id uuid primary key default gen_random_uuid(), slug text not null unique, name text not null, active boolean not null default true,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.services (
  id uuid primary key default gen_random_uuid(), category_id uuid not null references public.service_categories(id),
  slug text not null unique, name text not null, active boolean not null default true,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.provider_services (
  provider_id uuid not null references public.provider_profiles(id), service_id uuid not null references public.services(id), primary key(provider_id,service_id)
);
create table public.provider_areas (
  provider_id uuid not null references public.provider_profiles(id), pincode text not null check (pincode ~ '^[0-9]{6}$'),
  locality text not null check (length(trim(locality)) between 1 and 100), primary key(provider_id,pincode,locality)
);
create table public.provider_verifications (
  id uuid primary key default gen_random_uuid(), provider_id uuid not null references public.provider_profiles(id),
  reviewer_id uuid not null references public.profiles(id), decision text not null check (decision in ('approved','rejected','suspended')),
  reason text not null check (length(trim(reason)) > 0), reviewed_at timestamptz not null default now()
);
create table public.addresses (
  id uuid primary key default gen_random_uuid(), customer_id uuid not null references public.profiles(id),
  address_line text not null, locality text not null, pincode text not null check (pincode ~ '^[0-9]{6}$'),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(id,customer_id)
);
create table public.service_requests (
  id uuid primary key default gen_random_uuid(), customer_id uuid not null references public.profiles(id),
  service_id uuid not null references public.services(id), address_id uuid not null, locality_snapshot text not null,
  description text not null, preferred_start timestamptz not null, preferred_end timestamptz not null,
  status text not null default 'open' check (status in ('open','booked','cancelled')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  foreign key(address_id,customer_id) references public.addresses(id,customer_id),
  check (preferred_end > preferred_start), unique(id,customer_id)
);
create table public.request_invites (
  request_id uuid not null references public.service_requests(id), provider_id uuid not null references public.provider_profiles(id),
  invited_at timestamptz not null default now(), primary key(request_id,provider_id)
);
create table public.quotations (
  id uuid primary key default gen_random_uuid(), request_id uuid not null, provider_id uuid not null,
  version integer not null check (version > 0), status text not null check (status in ('submitted','accepted','withdrawn','superseded','expired')),
  total_minor bigint not null check (total_minor >= 0), currency text not null default 'INR' check (currency = 'INR'),
  expires_at timestamptz not null, proposed_start timestamptz not null, proposed_end timestamptz not null, exclusions text not null default '',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  foreign key(request_id,provider_id) references public.request_invites(request_id,provider_id),
  unique(request_id,provider_id,version), unique(id,request_id,provider_id), check (proposed_end > proposed_start)
);
create unique index quotations_current_per_provider on public.quotations(request_id,provider_id) where status='submitted';
create unique index quotations_one_accepted on public.quotations(request_id) where status='accepted';
create table public.quotation_items (
  id uuid primary key default gen_random_uuid(), quotation_id uuid not null references public.quotations(id), label text not null check (length(trim(label)) > 0),
  quantity integer not null check (quantity > 0), unit_minor bigint not null check (unit_minor >= 0),
  line_total_minor bigint generated always as (quantity::bigint * unit_minor) stored
);
create table public.bookings (
  id uuid primary key default gen_random_uuid(), request_id uuid not null unique, quotation_id uuid not null unique,
  customer_id uuid not null, provider_id uuid not null, price_snapshot jsonb not null, address_snapshot jsonb not null,
  total_minor bigint not null check (total_minor >= 0), currency text not null default 'INR' check (currency='INR'),
  status text not null check (status in ('pending_confirmation','confirmed','declined','cancelled','in_progress','work_done','completed','disputed')),
  scheduled_start timestamptz not null, scheduled_end timestamptz not null,
  offline_payment_status text not null default 'unknown' check (offline_payment_status in ('unknown','reported_paid','disputed')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  foreign key(request_id,customer_id) references public.service_requests(id,customer_id),
  foreign key(quotation_id,request_id,provider_id) references public.quotations(id,request_id,provider_id),
  check(scheduled_end > scheduled_start), unique(id,customer_id,provider_id)
);
create table public.booking_status_history (
  id uuid primary key default gen_random_uuid(), booking_id uuid not null references public.bookings(id), actor_id uuid not null references public.profiles(id),
  from_status text, to_status text not null, reason text, created_at timestamptz not null default now()
);
create table public.reviews (
  id uuid primary key default gen_random_uuid(), booking_id uuid not null unique, customer_id uuid not null, provider_id uuid not null,
  rating integer not null check (rating between 1 and 5), body text not null default '',
  moderation_status text not null default 'pending' check (moderation_status in ('pending','published','hidden')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  foreign key(booking_id,customer_id,provider_id) references public.bookings(id,customer_id,provider_id)
);
create table public.notifications (
  id uuid primary key default gen_random_uuid(), recipient_id uuid not null references public.profiles(id), event_key text not null,
  type text not null, safe_payload jsonb not null default '{}', read_at timestamptz, created_at timestamptz not null default now(), unique(recipient_id,event_key)
);
create table public.support_tickets (
  id uuid primary key default gen_random_uuid(), creator_id uuid not null references public.profiles(id), booking_id uuid references public.bookings(id),
  status text not null default 'open' check (status in ('open','resolved')), subject text not null, body text not null, resolution text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.audit_logs (
  id uuid primary key default gen_random_uuid(), actor_id uuid not null references public.profiles(id), action text not null,
  entity_type text not null, entity_id uuid not null, safe_metadata jsonb not null default '{}', created_at timestamptz not null default now()
);
create table public.idempotency_keys (
  actor_id uuid not null references public.profiles(id), operation text not null, key text not null,
  request_hash text not null, response_ref uuid, expires_at timestamptz not null, primary key(actor_id,operation,key)
);
create index provider_services_service_idx on public.provider_services(service_id,provider_id);
create index provider_areas_pincode_idx on public.provider_areas(pincode,locality);
create index request_invites_provider_idx on public.request_invites(provider_id,request_id);
create index service_requests_customer_idx on public.service_requests(customer_id,status);
create index quotations_request_status_idx on public.quotations(request_id,status);
create index bookings_customer_status_idx on public.bookings(customer_id,status);
create index bookings_provider_status_idx on public.bookings(provider_id,status);
create index notifications_unread_idx on public.notifications(recipient_id,created_at desc) where read_at is null;

-- Revoke the default Supabase table grants before adding narrow read access.
revoke all on all tables in schema public from anon, authenticated;
alter table public.profiles enable row level security;
alter table public.provider_profiles enable row level security;
alter table public.service_categories enable row level security;
alter table public.services enable row level security;
alter table public.provider_services enable row level security;
alter table public.provider_areas enable row level security;
alter table public.provider_verifications enable row level security;
alter table public.addresses enable row level security;
alter table public.service_requests enable row level security;
alter table public.request_invites enable row level security;
alter table public.quotations enable row level security;
alter table public.quotation_items enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_status_history enable row level security;
alter table public.reviews enable row level security;
alter table public.notifications enable row level security;
alter table public.support_tickets enable row level security;
alter table public.audit_logs enable row level security;
alter table public.idempotency_keys enable row level security;
create policy categories_public on public.service_categories for select to anon, authenticated using (active);
create policy services_public on public.services for select to anon, authenticated using (active and exists (select 1 from public.service_categories c where c.id=category_id and c.active));
create policy own_profile on public.profiles for select to authenticated using (id=(select auth.uid()));
create policy own_provider_profile on public.provider_profiles for select to authenticated using (user_id=(select auth.uid()));
create policy own_address on public.addresses for select to authenticated using (customer_id=(select auth.uid()));
create policy own_request on public.service_requests for select to authenticated using (customer_id=(select auth.uid()));
create policy own_notification on public.notifications for select to authenticated using (recipient_id=(select auth.uid()));
create policy own_ticket on public.support_tickets for select to authenticated using (creator_id=(select auth.uid()));
create policy participant_booking on public.bookings for select to authenticated using (customer_id=(select auth.uid()) or exists (select 1 from public.provider_profiles p where p.id=provider_id and p.user_id=(select auth.uid())));
create policy own_quote on public.quotations for select to authenticated using (exists (select 1 from public.service_requests r where r.id=request_id and r.customer_id=(select auth.uid())) or exists (select 1 from public.provider_profiles p where p.id=provider_id and p.user_id=(select auth.uid())));
create policy own_quote_items on public.quotation_items for select to authenticated using (exists (select 1 from public.quotations q where q.id=quotation_id));
create policy published_reviews on public.reviews for select to anon, authenticated using (moderation_status='published');
grant select on public.service_categories,public.services to anon,authenticated;
grant select (id,provider_id,rating,body,created_at) on public.reviews to anon,authenticated;
grant select on public.profiles,public.provider_profiles,public.addresses,public.service_requests,public.notifications,public.support_tickets,public.quotations,public.quotation_items to authenticated;
-- Exact address is never part of the generic booking read, even after confirmation.
grant select (id,request_id,quotation_id,customer_id,provider_id,price_snapshot,total_minor,currency,status,scheduled_start,scheduled_end,offline_payment_status,created_at,updated_at) on public.bookings to authenticated;

-- A deliberately narrow projection. The definer can bypass RLS, so the function
-- contains its own visibility filter and exposes no private columns.
create function public.public_provider_cards()
returns table(id uuid, display_name text, bio text, experience_years integer)
language sql stable security definer set search_path = ''
as $$
  select p.id, u.display_name, p.bio, p.experience_years
  from public.provider_profiles p join public.profiles u on u.id=p.user_id
  where p.verification_status='approved' and p.active and u.account_status='active'
$$;
revoke all on function public.public_provider_cards() from public;
grant execute on function public.public_provider_cards() to anon, authenticated;

-- Fail closed until the later booking milestones implement and test the transaction.
create function public.accept_quote_skeleton() returns void
language plpgsql security invoker set search_path = '' as $$
begin raise exception 'quote acceptance is not implemented' using errcode = '0A000'; end;
$$;
revoke all on function public.accept_quote_skeleton() from public, anon, authenticated;
create function public.booking_transition_skeleton() returns void
language plpgsql security invoker set search_path = '' as $$
begin raise exception 'booking transitions are not implemented' using errcode = '0A000'; end;
$$;
revoke all on function public.booking_transition_skeleton() from public, anon, authenticated;
