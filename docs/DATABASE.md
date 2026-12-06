# Database design

PostgreSQL via Supabase. UUID PKs unless noted, timestamps timestamptz UTC, money bigint integer paise with INR currency, nonnegative checks. All mutable tables have created_at/updated_at where meaningful. FK deletes restrictive for financial/history records; account deletion uses reviewed anonymization/retention process. SQL migrations are implementation deliverables, not included here.

| Table | Key columns / relationships |
|---|---|
| profiles | id → auth.users, role customer/provider/admin, display_name, account_status |
| provider_profiles | id, user_id unique → profiles, bio, experience_years, verification_status, active |
| service_categories | id, slug unique, name, active |
| services | id, category_id, slug unique, name, active |
| provider_services | provider_id, service_id composite PK |
| provider_areas | provider_id, pincode, locality; unique pair |
| provider_verifications | id, provider_id, reviewer_id, decision, reason, reviewed_at; private metadata only |
| addresses | id, customer_id, address fields, pincode, locality |
| service_requests | id, customer_id, service_id, address_id, locality snapshot, description, preferred_start/end, status |
| request_invites | request_id, provider_id composite PK, invited_at |
| quotations | id, request_id, provider_id, version, status, total_minor, currency, expires_at, proposed_start/end, exclusions |
| quotation_items | id, quotation_id, label, quantity, unit_minor, line_total_minor |
| bookings | id, request_id unique, quotation_id unique, customer_id, provider_id, price_snapshot jsonb, address_snapshot (private), total_minor, currency, status, scheduled_start/end, offline_payment_status |
| booking_status_history | id, booking_id, actor_id, from_status, to_status, reason, created_at |
| reviews | id, booking_id unique, customer_id, provider_id, rating check 1–5, body, moderation_status |
| notifications | id, recipient_id, event_key unique per recipient, type, safe payload, read_at |
| support_tickets | id, creator_id, booking_id nullable, status, subject, body, resolution |
| audit_logs | id, actor_id, action, entity_type/id, safe metadata, created_at; append-only |
| idempotency_keys | actor_id, operation, key composite PK, request_hash, response_ref, expires_at |

## States
Request: open → booked or cancelled. Quote: submitted → accepted/withdrawn/superseded/expired; competing submitted quotes become superseded on acceptance. Booking: pending_confirmation → confirmed or declined/cancelled; confirmed → in_progress or cancelled; in_progress → work_done or disputed; work_done → completed or disputed; disputed → completed or cancelled via audited support resolution. Terminal states do not reopen. Offline payment: unknown/reported_paid/disputed; not a verified online transaction.

## Invariants
Address belongs to request customer; invited provider is approved, active and service eligible. Quote items use positive integer quantity, totals calculated server-side and validated in DB transaction. Quote provider matches invitation; accepted quote matches booking/request/customer/provider. At most one submitted current version per provider/request and one accepted quote per request (partial unique indexes). Acceptance uses row lock; reject invalid expiry/state and conflicting idempotency payload. Snapshot price/items/schedule/exclusions; no later quote changes alter booking. Address snapshot or versioned address to prevent edits changing confirmed job location. Reviews only after completed booking. Status histories written atomically.

## RLS matrix
| Data | Customer | Provider | Admin |
|---|---|---|---|
| Public catalog / approved public projection | read | read | manage |
| Profile / private verification | own profile | own profile / own status | scoped review |
| Address | own | assigned confirmed/in_progress/work_done/completed/disputed booking only; revoked on decline or cancellation | support need, audited |
| Requests/invites | own | invited, redacted view | scoped support |
| Quotes | own request | own quote | scoped support |
| Bookings/history | participant | participant | scoped support |
| Reviews | own create after completion; public published read | public published read | moderate |
| Notifications | own | own | no broad routine access |
| Tickets | own | own | manage |
| Audit | none | none | authorized read |

RLS enabled on all exposed tables, default deny. Public projections must not bypass underlying protections accidentally; explicitly test view/RPC security. Column restrictions via projection/RPC, not RLS alone. Revoke arbitrary status/role writes; expose narrow transactional functions. Test anon, two customers, two providers, suspended provider, admin and cross-owner FKs. Index category/area, invitation provider, request customer/status, quote request/status, booking participants/status, unread notifications. Future tables (businesses, payments, payment_events, conversations/messages, outbox) require new ADR and migration.
