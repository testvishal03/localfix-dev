# API contract baseline

Base `/api/v1` except `/api/health`. JSON, authenticated Supabase session for private endpoints; server validates identity and role; mutations validate origin/CSRF protections appropriate to session transport. Zod schemas shared with UI where safe. No privileged data in responses. Pagination `limit` 1–50 (default 20), opaque cursor, stable ordering. ISO 8601 timestamps, INR integer minor units. Contract changes update this document and tests.

| Method/path | Actor | Input / outcome |
|---|---|---|
| GET /api/health | public | minimal 200 health, no secrets |
| GET /categories | public | active catalog |
| GET /providers | public | serviceId,pincode,cursor,limit → approved public cards |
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
