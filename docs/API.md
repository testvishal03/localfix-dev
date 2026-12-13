# API contract baseline

Base `/api/v1` except `/api/health`. JSON, authenticated Supabase session for private endpoints; server validates identity and role; mutations validate origin/CSRF protections appropriate to session transport. Zod schemas shared with UI where safe. No privileged data in responses. Planned list contracts use `limit` 1–50 (default 20); the implemented discovery endpoint uses a fixed 12-item page and an opaque cursor. ISO 8601 timestamps, INR integer minor units. Contract changes update this document and tests.

| Method/path | Actor | Input / outcome |
|---|---|---|
| GET /api/health | public | minimal 200 health, no secrets |
| GET /categories | public | active catalog |
| GET /providers | public | filters and fixed-size cursor pages of approved public cards; see discovery contract below |
| GET /providers/:id | public | public profile only |
| GET/PATCH /me | authenticated | own profile; allowlisted editable fields |
| POST /provider/profile | provider | draft profile / service areas |
| POST /provider/submit | provider | submit verification review |
| POST /admin/providers/:id/decision | admin | approve/reject/suspend + reason, audit |
| GET/POST /addresses | customer | own addresses; validate pincode |
| POST /requests | customer | serviceId,addressId,description,preferredStart/End,providerIds → open request |
| GET /requests | customer/provider | own or invited redacted records |
| GET /requests/:id | participant | scoped request view |
| POST /requests/:id/cancel | owner | reason; open only |
| POST /requests/:id/quotes | invited provider | items, expiry, proposed window, exclusions; server total |
| GET /requests/:id/quotes | request owner / quoting provider | scoped quote list |
| POST /quotes/:id/withdraw | quote owner | submitted only |
| POST /quotes/:id/accept | request owner | Idempotency-Key; atomic booking snapshot |
| GET /bookings | participants | scoped paginated list |
| GET /bookings/:id | participants | state-dependent address visibility |
| POST /bookings/:id/transitions | participant/admin support | action, expectedStatus, reason; explicit allowed transition |
| POST /bookings/:id/offline-payment | customer/provider | reported status; no verified online claim |
| POST /bookings/:id/review | customer | rating/body; completed only |
| GET /notifications | recipient | own list |
| POST /notifications/:id/read | recipient | mark read |
| GET/POST /support/tickets | authenticated | own tickets/create |
| POST /admin/tickets/:id/resolve | admin | resolution + audit |
| POST /admin/reviews/:id/moderate | admin | moderation decision + reason |

Success `{ "data": {...}, "meta": {"requestId":"..."} }`; lists add `nextCursor`. Errors `{ "error": {"code":"STATE_CONFLICT","message":"Booking changed. Refresh and try again.","requestId":"..."} }`. 400 malformed, 401 unauthenticated, 403 role forbidden, 404 missing or inaccessible object, 409 state/idempotency conflict, 422 invalid domain input, 429 rate limit, 500 generic. Use 201 for creation, 200 for reads/actions. No raw DB errors. Rate-limit auth abuse, search, invitations, quotes, support and uploads. Retry same idempotency key only for same payload; never retry destructive actions blindly.

Example quote input: `{ "items":[{"label":"Tap replacement labour","quantity":1,"unitMinor":45000}],"expiresAt":"2027-01-15T12:00:00Z","proposedStart":"2027-01-16T04:30:00Z","proposedEnd":"2027-01-16T05:30:00Z","exclusions":"Parts not included" }`. Server computes 45000 paise = ₹450; acceptance displays exclusions. Dates illustrative. Future webhooks use separate raw-body signature validation and event deduplication; never trust client payment success.

## Contract gaps for later milestones
The table is a planning inventory, not an exhaustive implementable contract. Before the relevant milestone, specify address update/delete behavior, quote revision, published review reads and report submission, privacy requests, notification pagination, administrative queue reads, service catalog access, and each transition action. Define schemas, limits, authorization, conflict semantics and tests before implementation; do not assume unspecified endpoints exist. Exact address is withheld from providers until confirmation, remains available for completed bookings, and is revoked on decline or cancellation. Free-text request descriptions must warn customers not to include addresses or contact details; this reduces but cannot eliminate disclosure.

## Implemented account contract

`GET /api/v1/me` returns `data.displayName` and `data.role` for a confirmed, active user with a profile. `PATCH /api/v1/me` accepts only JSON `{ "displayName": "..." }`; the request must have an Origin exactly matching `APP_BASE_URL` and a content length of 1–4096 bytes. The server also bounds the actual streamed body. Invalid JSON returns 400, unavailable identity 401, invalid origin 403, excess or missing length 413, and invalid or extra fields 422. The result contains the updated display name. Responses carry request IDs and `Cache-Control: no-store`. Role and account status cannot be patched. Other listed endpoints remain planned.

Registration, sign-in, recovery, password update and onboarding use validated server actions. `/auth/callback` exchanges an Auth code and accepts only the fixed recovery destination or onboarding; it does not accept arbitrary redirect URLs.

## Provider review (Milestone 05)

Provider draft save and submission use authenticated server actions and narrowly scoped RPCs. `GET /api/v1/admin/providers` returns review records only to an active administrator. `POST /api/v1/admin/providers` accepts `{ providerId, expectedStatus, decision, reason }`, enforces the configured Origin, bounds the request to 4096 bytes and invokes a row-locked decision RPC. Allowed submitted decisions are approved, rejected and needs_correction; approved can transition to suspended. A stale or invalid database transition returns 409. These responses are non-cacheable. Provider-facing feedback is private; public cards exclude review reasons and application details.

## Public discovery (Milestone 06)

`GET /api/v1/providers` accepts `q` (up to 100 characters), category and service slugs (up to 80), `locality` (up to 100), six-digit `pincode`, integer `min` and `max` in paise (0–100000000), `sort` (`name` or `price`) and an opaque `cursor`. Unknown, repeated or malformed parameters return 400. The response contains at most 12 providers and `meta.nextCursor` when another page exists. Results sort ascending by name or matching indicative price, then provider UUID. Price and category/service filters must match the same active service offering; locality and PIN filters must match the same service area. `GET /api/v1/providers/:id` returns the public profile or 404, with no verification feedback, contact details, exact address, account fields or audit data. Both APIs send `Cache-Control: private, no-store, max-age=0`. The directory UI uses rupees with up to two decimal places in its URL, converting to integer paise before querying; API values are always paise. Pagination is keyset-based, not a snapshot: changing eligibility or sort keys between requests can change subsequent pages.

The API's database query re-evaluates eligibility on every request. The HTML pages use dynamic rendering and uncached Supabase fetches; on a fresh request following a committed suspension, that profile is absent. A browser can retain data already delivered or displayed before suspension, which cannot be recalled; navigating or reloading makes a fresh request. Next.js may stream the not-found HTML after headers have been sent, giving an HTML status of 200 while showing the not-found page. The detail API returns 404 for the same inaccessible ID.

## Customer requests (Milestone 07)

The implemented request and address mutations are validated Next.js server actions backed by scoped database functions; the REST endpoints in the planning inventory above have not yet been implemented. An active confirmed customer can create, update or delete an unused own address; an address referenced by a request cannot be edited or deleted. Creation accepts an active matching category and service, an owned address, description (10–2000 characters), future preferred window, optional integer-paise budget and one to five distinct provider IDs. Eligibility requires an approved, active provider with an active account, the selected service and the address PIN code. An actor-scoped UUID submission key and a canonical payload hash give an atomic replay of the same result; reuse for a different payload fails. At most 20 requests per customer per hour can be created.

An owner can edit description, schedule and budget while a request is open and no quotes exist, or cancel an open request before acceptance. Both operations compare an integer revision under a row lock; stale edits or repeated cancellation fail. Service, address and invitations cannot be changed after submission. Provider invitation data is a separate redacted projection, available only while the request is open and the invited provider remains eligible. It includes locality and customer-entered description but no structured exact address or contact fields. Customers are warned not to include private information in free text; this cannot guarantee its absence.

## Quotation implementation (Milestone 08)

The quotation and comparison workflows use authenticated Next.js server actions and narrowly scoped database functions. The `POST /requests/:id/quotes`, `GET /requests/:id/quotes`, and `POST /quotes/:id/withdraw` REST routes in the planning inventory remain **deferred**; they have not been implemented. The functions require a confirmed, active, approved provider, an open request, an invitation and current service/PIN eligibility. Submission carries the observed request revision, a per-actor UUID idempotency key, and, when revising, the current quote ID. A changed payload using the same key fails; retrying the same payload returns the same quote ID.

One to 20 items each contain a label, integer quantity (1–1000) and integer unit price (0–100000000 paise). PostgreSQL computes line amounts and the total, capped at 1000000000 paise; currency is always INR. Work scope, exclusions, duration, availability and validity are bounded and validated. Form prices are entered in rupees and converted exactly to paise before the database recomputes the total. Expiry must be in the future and no more than 30 days away; availability starts in the future within one year. Acceptance is described separately below.

Customer comparison is limited to the customer's own request; provider history contains only the actor's quotes. Both use descending `(created_at, id)` keyset pages of ten with one lookahead. Authorized reads derive `expired` when a submitted quote is past its expiry; request status is shown separately. A current unexpired quote can be revised (the prior version becomes `superseded`) or withdrawn. Stale request revisions, competing mutations, invalid states and ineligible actors are rejected. Exact addresses, customer contact information and competing provider quotes are not returned to a provider.

## Booking acceptance (Milestone 09)

The customer reviews the quote and invokes a validated server action, which calls the authenticated `accept_customer_quote` database function once with an actor-scoped UUID key, quote ID, quote version and request revision. No price, customer ID, provider ID or booking status is accepted from the client. The same key and payload returns the same booking while the idempotency record is retained; changed reuse is rejected. An active confirmed owner may accept only a current, unexpired, eligible quote for an open request. Conflicts return a generic review/refresh message. The planned REST `POST /quotes/:id/accept` and booking GET endpoints remain deferred; no REST endpoint was silently implemented.

Acceptance creates a `pending_confirmation` booking with immutable quote/item, amount, currency, scope, exclusions, duration, schedule and private address snapshots. The selected quote becomes accepted, other submitted quotes become superseded or expired, and the request becomes booked. Authorized booking reads return the snapshot to the customer and selected active provider; the provider's structured address is null before confirmation and after decline or cancellation. An authenticated participant-only RPC provides bounded keyset pages. Confirmation, decline and all other lifecycle transitions remain unimplemented.


Milestone 10 uses the authenticated Next.js `transitionBooking` server action and `transition_booking` database function with booking ID, expected revision, action, optional reason and actor-scoped idempotency key. Participant history is returned by `booking_lifecycle_details`; database-filtered, keyset-paginated lists use `read_filtered_bookings`. Planned REST booking lifecycle endpoints remain deferred.


The public `/api/v1/providers` accepts an optional `city` filter (up to 100 characters), matched case-insensitively against the declared city on the same provider area as locality and PIN. City search omits areas without a recorded city. Results remain bounded, no-store and projected from approved active providers. The request server action submits a null budget for newly created requests; existing RPC contracts retain optional budget support.


City corrections use the authenticated `submitCity` and `reviewCity` server actions backed by scoped `submit_city_change`, `read_city_changes` and `review_city_change` functions. Submission is restricted to the active approved professional and an existing own area. Only an active administrator can approve or reject; the decision compares the original city under locks and writes an audit entry atomically. No REST city-review endpoints are implemented.


The confirmation-resend screen invokes a validated server action using Supabase Auth signup resend and the fixed `/auth/callback` URL. It returns a generic message without exposing account existence; it is not a new REST endpoint. Professional profile availability remains a bounded text field; structured day/time input is serialized into that field and older free-text values remain supported.
