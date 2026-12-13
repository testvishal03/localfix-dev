# Architecture decision records

Status: baseline approved by the product owner for foundation on 2026-12-06; detailed unresolved decisions listed below remain open. Update with date, context, alternatives, decision, consequences and evidence; supersede rather than silently rewrite.

| ADR | Decision / alternatives | Consequences |
|---|---|---|
| 001 | Modular monolith over microservices | Easier local dev and transactions; enforce module boundaries |
| 002 | Next.js/TypeScript over separate Java API + SPA | One deployment, shared types; Java backend remains possible later if justified |
| 003 | Supabase PostgreSQL/Auth over custom auth or document DB | Relational constraints and RLS; verify SSR/auth and policies carefully |
| 004 | Locality/pincode search before paid maps | Lower spend, less precise discovery; validate user needs |
| 005 | Invite-and-quote workflow over fixed-price catalog | Transparent comparison; supply responsiveness is a risk |
| 006 | Offline settlement before integrated payments | Avoid premature payment complexity; no verified payment claim |
| 007 | Three MVP roles; business teams later | Reduced authorization scope; later tenant design required |
| 008 | Human verification metadata, no document uploads | Lower privacy risk; operational review capacity needed |
| 009 | INR minor units, UTC storage, immutable quote snapshot | Correct arithmetic/time handling, explicit amendments later |
| 010 | CI, isolated staging and approved releases | More setup, safer rollouts; validate cost and restore capabilities |
| 011 | Transactional acceptance and RLS defense in depth | Strong consistency, SQL integration tests required |
| 012 | English first, localization-ready | Faster pilot; validate Marathi/Hindi demand before expansion |

Revisit when pilot evidence, legal review, measured load or cost changes justify it. Unresolved: commercial model, provider verification criteria, exact service areas, legal retention, production vendor plan and payment eligibility.

## ADR 013 — Authenticated profile provisioning (2026-12-07)

After email confirmation, a user chooses customer or provider during onboarding. A database-controlled, idempotent function derives the user from `auth.uid()`, checks confirmation and permits only those two roles. It creates one profile and refuses a conflicting later role selection. An alternative of trusting signup metadata was rejected because users control that metadata. Admin promotion requires a separately controlled operator procedure; this milestone provides no public promotion path. Provider onboarding does not approve or verify a provider. Concurrent competing choices are resolved by the unique profile key; role changes require a separately designed process.

## ADR 014 — Manual provider review (2026-12-07)

Provider review uses submitted, needs-correction, approved, rejected and suspended states with a locked expected-state transition and an audit entry in the same transaction. Rejected and correction-requested applications may be edited and resubmitted. Suspension also suspends the provider account. Review reasons are private feedback, never included in public cards. No identity documents or uploads are collected in this milestone. Approved profiles are not editable through this workflow until a separate safe re-review process is designed; operator-controlled reinstatement also remains unspecified.

## ADR 015 — Public discovery and visibility (2026-12-07)

Discovery reuses the existing eligibility projection and performs filters and keyset paging in PostgreSQL using the anonymous client. Compared with an in-memory directory or cached public index, this keeps filtering bounded at the API and rechecks eligibility on every fresh request. Sort by name or matching indicative price with UUID as a tiebreaker; pages are not a transactional snapshot. The API uses integer paise and fixed 12-item pages, while the form accepts rupees. Public responses are uncached; previously delivered browser content cannot be recalled. Keyword substring scans and scale remain subject to staging measurement.

## ADR 016 — Request creation safeguards (2026-12-08)

For the MVP, invitation eligibility uses an exact service and PIN match; customers invite one to five providers, and request creation is limited to 20 per customer per hour. These operational defaults address still-open product-policy questions and require pilot review. Idempotency is keyed per actor and operation; same-key changed payloads fail. An address used in any request cannot be modified or deleted, preserving location consistency. Editing is restricted to open requests without quotes and only changes description, schedule and budget; cancellation remains available for open requests. Suspended or otherwise ineligible providers lose access to redacted invitation views. Separate IP abuse controls, retention policy and finer locality rules remain open.

## ADR 017 — Versioned quotation transactions (2026-12-08)

Quotation mutations acquire the request row first, compare its observed revision, then recheck and lock the provider before writing. This shares the request-edit/cancellation lock order and avoids silently quoting changed requirements. A revision supersedes the current unexpired version; an expired or withdrawn quote permits a fresh version. Exact integer-paise item totals are computed in PostgreSQL, and actor-scoped idempotency resolves retries. As implementation bounds pending pilot review, quotes contain at most 20 items, have a total at most 1000000000 paise, and expire within 30 days. Acceptance was not granted in Milestone 08; ADR 018 records its later implementation. Request edits after any quote remain denied under ADR 016, including after withdrawal or expiry.

## ADR 018 — Atomic acceptance and private snapshots (2026-12-08)

Acceptance uses an actor/key advisory lock followed by the request row, active customer, provider profile, provider account, selected quote and address. It rechecks state and eligibility and atomically writes a single pending booking, immutable item/price/address snapshots, status changes, history, audit and idempotency result. Unique indexes backstop one booking and accepted quote per request. The selected provider sees no structured address before confirmation; after confirmation the approved later-state rule applies. This avoids trusting an application-supplied total or exposing the address in generic booking reads. The legacy parameterless acceptance skeleton remains revoked for compatibility; the scoped acceptance function is the implemented path. Lifecycle state changes were subsequently added in Milestone 10 (ADR 019).


## ADR 019 ? Booking lifecycle boundary

Participant actions follow the transition matrix in DATABASE.md. The customer may cancel before work starts even when the provider is suspended; a suspended provider cannot act. Customer dispute initiation changes booking status without implementing support resolution. Cancellation does not reopen the request or quote. Idempotency cleanup remains deferred.


## ADR 020 ? Multi-city discovery and customer quotations

The owner approved multi-city search. Provider service areas may contain a city; city matching is case-insensitive exact matching, and city, locality and PIN filters must match the same area. Legacy areas have an unknown city, not an assumed Pune value. Customers no longer enter a budget in the request creation interface; professionals provide itemized quotations. Existing budget data and the legacy database RPC remain available for compatibility. Request matching continues to use service plus the address PIN code and is revalidated transactionally. Approved-profile area editing and re-review remain an outstanding prerequisite for updating existing approved profiles.


## ADR 021 ? Reviewed corrections for approved service-area cities

An approved active professional can request a city correction for an existing area without changing that area or hiding their current profile and bookings. An active administrator reviews the request; approval atomically updates the city and rejection preserves the old value. One pending request per area is permitted, stale and duplicate decisions fail, and submission and review are audited. This does not authorize changes to the PIN, locality, service or other approved profile details.
