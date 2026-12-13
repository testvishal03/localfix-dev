# Database design

PostgreSQL via Supabase. UUID PKs unless noted, timestamps timestamptz UTC, money bigint integer paise with INR currency, nonnegative checks. All mutable tables have created_at/updated_at where meaningful. FK deletes restrictive for financial/history records; account deletion uses reviewed anonymization/retention process. The initial migration is in `supabase/migrations`; its application and RLS test status are recorded in the roadmap.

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
| quotations | id, request_id, provider_id, version, status, total_minor, currency, expires_at, proposed_start/end, scope, duration, exclusions, request_revision |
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

## Milestone 03 implementation and restrictions

`supabase/migrations/20261206000100_initial_schema.sql` defines the MVP tables, indexes, ownership foreign keys and RLS. Direct client table writes remain denied; later milestones add narrowly controlled RPCs. Private reads are limited to owner/participant policies, while unsupported workflows remain denied until their milestone. Generic booking reads omit the private address snapshot and public review reads omit customer identity. `public_provider_cards()` is a security-definer allowlist with explicit active/approved checks. The legacy parameterless acceptance skeleton and the booking transition skeleton remain ungranted; Milestone 09 adds a separate parameterized acceptance transaction. No identity documents, real provider data, or live payment integration are present.

Review completion eligibility remains a later milestone. Acceptance recalculates the agreed total, and the participant booking projection conditionally permits the selected provider to see the address after confirmation. Do not grant write permissions or expose private data without the corresponding milestone's server-side authorization, transactional enforcement and permission/concurrency tests. Public `bio` and display name are intentional projection fields; further catalog/search fields require a separately reviewed projection.

`supabase/tests/rls.test.sql` is a pgTAP suite with synthetic actors for RLS enablement, role escalation, public projection, private columns, cross-owner requests and addresses, and competing quote isolation. It is intended for an isolated local Supabase database only. Its presence does not establish that the tests have passed.

### Verified local database evidence

The approved isolated Supabase reset applied the migration and synthetic seed successfully. The local pgTAP suite passed 21 checks, including anonymous access, role escalation, cross-customer address and request isolation, competing-provider quote isolation, public projection filtering and private-column grants. Local database lint at error level found no schema errors. These results cover the implemented, deny-by-default foundation only; they do not verify deferred booking transactions, concurrency, authentication flows, admin functionality, or any remote environment.

## Milestone 04 profile functions

`20261207000100_auth_profiles.sql` adds `provision_own_profile` and `update_own_display_name`. Both derive the actor from `auth.uid()`, use a fixed empty search path and validate the confirmed account; only authenticated callers can execute them. Provisioning allows customer/provider only, is idempotent for the existing role, and rejects role changes. The name update checks active status and edits only the caller's name. Neither function grants verified provider privileges or direct table writes. The local suite now includes `auth_profiles.test.sql`; 35 pgTAP checks across both files passed. No remote migration was applied.

## Milestone 05 implementation

`20261207000200_provider_review.sql` adds provider availability, indicative service prices and a correction state. Scoped functions save complete drafts, submit review, retrieve own review feedback and retrieve an administrator queue. Review decisions lock the provider row, compare the expected status, update visibility and account suspension, and insert verification and audit records atomically. `20261207000300_review_feedback_order.sql` orders feedback by a monotonic identity because timestamps can tie. Approved, active providers with active accounts remain the only records returned by the public projection. `operator_provision_admin` is unavailable to API roles; its operator procedure is in the deployment guide. Direct client table writes and booking skeleton restrictions remain unchanged. These migrations have been applied only to the isolated local database; see the roadmap for acceptance evidence.

## Milestone 06 discovery

`20261207000400_discovery.sql` adds indexes and public search/detail functions that reuse the existing eligible-provider projection. They expose only public profile fields, active services and locality/PIN areas, with bounded inputs, a maximum 20-row SQL page plus one lookahead and deterministic keyset ordering. The app requests 12 plus one lookahead. No private table SELECT or write grants were added. A rollback-only local benchmark with 2,000 synthetic providers recorded 22.544 ms for a filtered price search and 20.861 ms for name search, one run each; these function-level plans do not expose the internal plan and are not a staging p95 or scale guarantee. Use `scripts/discovery-benchmark.sql` on the isolated local database only. Existing substring matching can scan and needs staging evaluation with representative data.

## Milestone 07 requests

`20261208000100_customer_requests.sql` adds optional budget and revision columns, strengthens customer address/request read policies to confirmed active customers, and adds narrowly granted address, request creation, request transition and redacted invitation functions. Creation locks the customer and relevant address/provider rows, verifies ownership and PIN/service eligibility, checks a per-customer request cap, and atomically creates invitations and a hashed idempotency record. Request updates and cancellation lock the request and compare its revision. `20261208000200_request_cancellation.sql` allows cancellation of open requests even when quotes exist; editing after a quote remains denied. Existing booking and acceptance skeletons remain ungranted. These migrations have been applied only locally.

## Milestone 08 quotations

`20261208000300_provider_quotations.sql` adds scope, duration and observed request revision, item bounds and history indexes; it strengthens quote reads for active confirmed customers and approved active providers. Narrow functions submit, revise, withdraw and page participant-only quotes. Submission locks the request first, rechecks its revision and status, locks/rechecks the provider and invitation eligibility, computes integer-paise totals, and atomically writes items and a hashed idempotency record. The existing partial unique index enforces at most one submitted quote per provider/request. Expired submitted records are displayed as expired at read time and are materialized as expired when a new quote is submitted. `20261208000400_quote_validation_and_status.sql` tightens JSON item types and includes request status in authorized history. `20261208000500_quote_invitation_privacy.sql` checks invitation membership before revealing request state. The acceptance and booking skeletons remain ungranted.

## Milestone 09 booking acceptance

`20261208000600_atomic_booking_acceptance.sql` adds a narrowly granted owner-authorized acceptance function and participant booking reads; `20261208000700_acceptance_sql_fix.sql` disambiguates the request identifier, and `20261208000800_immutable_booking_terms.sql` prevents updates to the agreed terms and address snapshot. Direct client writes and direct selection of `address_snapshot` remain denied. Existing unique constraints enforce one booking and one accepted quotation per request.

Acceptance takes an actor/key advisory transaction lock, locks the owned request, rechecks and locks the customer, then locks the selected provider profile and provider account, quotation and owned address. It revalidates eligibility, revision, expiry and the item sum after locks. It atomically inserts the booking and private address/price snapshots, updates quote and request states, closes competing submitted quotes, writes initial history/audit and stores the idempotency result. All failures roll back. Existing quote mutations lock request before provider and quote; administrator suspension locks provider before its user profile and does not lock requests. Provider address access is denied for `pending_confirmation`, `declined` and `cancelled`; it is conditionally allowed only for the selected active provider after confirmation through the approved subsequent states. Milestone 09 does not implement those transitions.


## Milestone 10 booking lifecycle

| Actor | Source | Action | Destination | Required reason |
|---|---|---|---|---|
| Selected provider | pending_confirmation | confirm | confirmed | No |
| Selected provider | pending_confirmation | decline | declined | Yes |
| Customer or selected provider | pending_confirmation, confirmed | cancel | cancelled | Yes |
| Selected provider | confirmed | start | in_progress | No |
| Selected provider | in_progress | work_done | work_done | No |
| Customer | work_done | complete | completed | No |
| Customer | in_progress, work_done | dispute | disputed | Yes |

Reasons are trimmed and limited to 3?500 characters. Actors must have confirmed, active accounts; providers must also remain approved and active. Provider confirmation, decline, start and work-done require an active customer. A customer may cancel before work starts even when the provider is suspended. Suspended actors cannot read or mutate participant data. Opening a dispute does not implement support resolution. No automatic completion occurs. Cancellation or decline closes the booking; the request remains booked and the quote accepted, and rebooking requires a new request.

The transaction takes an actor/idempotency-key advisory lock, then locks the request, customer account, provider profile and account, and booking, in that order. It checks an expected booking revision and writes the state, timestamped history, audit and actor-scoped idempotency record atomically. Replays with the same key and payload return the same booking; a different payload conflicts. The seven-day expiry is recorded but cleanup remains deferred. Booking snapshots stay immutable and ordinary client writes remain denied. The assigned active provider sees the structured address only in confirmed, in-progress, work-done, completed or disputed states; fresh reads after decline, cancellation or suspension withhold it. Previously delivered data cannot be recalled.


City search adds an optional `provider_areas.city` with an index and a bounded, public projection-based city-search function. Existing city values are left null. The city is part of a provider-declared public service area, not a customer address or geocoding claim. New provider profile UI requires a city for each area; older RPC callers remain compatible. Existing invitation and quotation eligibility rules continue to use exact service and PIN matching.


`provider_city_changes` stores proposed city corrections for existing service areas. RLS is enabled, direct client table grants are revoked, and scoped functions permit owner submission and administrator review. A partial unique index permits one pending proposal per area. Approval updates city under a lock only if the original city still matches; rejection does not modify the area. Existing bookings and the approved profile remain active while review is pending.
