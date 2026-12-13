# Architecture

## System context
Browser → Next.js web/server → Supabase Auth, PostgreSQL and private Storage. External providers (maps, payments, push) are optional adapters in later phases. GitHub CI validates; Vercel hosts web; separate Supabase projects for staging/production. Local Supabase via CLI/Docker or documented isolated dev project.

```mermaid
flowchart TD
 C[Customer browser] --> W[Next.js web and API]
 P[Provider browser] --> W
 A[Admin browser] --> W
 W --> D[Domain services and repositories]
 D --> S[Supabase Auth and PostgreSQL RLS]
 D --> O[Private Storage]
 D -. future adapters .-> X[Maps / payments / push]
```

## Modules and boundaries
`src/app` route groups, pages, route handlers; `src/modules/{auth,catalog,providers,requests,quotes,bookings,reviews,notifications,support,admin}` domain-specific schemas, services, repositories and components; `src/lib` server/client Supabase factories, errors, logging, config; `src/components` shared UI; `supabase/migrations`, `tests/{unit,integration,e2e}`. Domain modules own their writes; booking transaction coordinates quote/request/booking changes. Server components read through authorized services; route handlers expose REST for interactive mutations. No direct client privileged writes.

## Identity and access
Supabase Auth sessions via supported SSR integration; validate identity on server per request. Role stored in controlled profile table, not editable user metadata; admin provisioned by trusted operator. Use user-scoped DB client for normal queries and RLS. Privileged RPC only where necessary, fixed search_path, explicit role/ownership checks and restricted grants. Service role only isolated server jobs/admin operations with explicit authorization, never browser.

Milestone 04 implements separate `@supabase/ssr` browser and server clients and a Next.js proxy for cookie refresh. Sensitive server operations call Auth `getUser()` and read the RLS-protected profile; both role layouts and pages enforce active-account and exact-role checks. Confirmation and recovery callbacks exchange a PKCE code and redirect only to fixed application paths. Profile creation and display-name edits use narrowly granted, identity-checking database functions; ordinary table writes remain denied. No privileged API key is used. See ADR 013 and the deployment checklist for hosted configuration still requiring verification.

## Consistency and reliability
Quote acceptance is a DB transaction using request row lock, valid quote/state check, unique booking per request, snapshot and status history. Booking transitions also transactionally enforce expected state and actor. Notifications recorded in same transaction or deduplicated durable outbox if external delivery later. Idempotency for acceptance and retryable mutations. No distributed transaction assumptions. Log request ID, action, latency, error code, no PII.

## Search and storage
Search normalized pincode/locality/category using indexes and pagination; provider public projection excludes contact/private records. Optional PostGIS/geocoding after demand validation. Uploads optional post-MVP; private bucket, signed short-lived URLs, size/MIME checks, ownership policies, no identity documents. Use synthetic seed only locally.

Milestone 06 uses the anonymous publishable-key client and bounded, allowlisted database RPCs built on `public_provider_cards()`. Filtering and deterministic keyset pagination run in PostgreSQL; public pages and APIs use uncached requests, with the visibility guarantee and browser-history limitation specified in the API contract. Keyword and locality substring search may require scans; assess indexes and staging load before scaling.

Milestone 08 keeps quotation writes in database-controlled transactions. Submission, revision and withdrawal lock the request before quotation state, so they serialize with request edits and cancellation. The observed request revision prevents a provider from quoting stale requirements; the Milestone 07 rule disallowing request edits once any quotation exists remains in place. Participant-only keyset reads supply comparison and history. Acceptance was added in Milestone 09 below.

Milestone 09 implements acceptance as one database transaction using the existing request-first protocol, actor-scoped idempotency and immutable booking snapshots. It never accepts client-supplied amounts and returns only participant-authorized views. The selected provider receives a pending booking without the private address; later state-dependent access follows the approved privacy rule. The legacy booking lifecycle skeleton remains fail-closed; scoped lifecycle mutations are described below.

## Evolution
Keep modular monolith until measured bottlenecks justify extraction; introduce outbox worker only for asynchronous external delivery. Future business tenant model requires separate ADR and authorization tests. For payments use sandbox provider adapter and reconcile authoritative webhooks. Document version choices and verification links at foundation.


Milestone 10 adds participant lifecycle mutations using request-first locking and a booking revision; see the transition matrix in DATABASE.md. The legacy transition skeleton remains ungranted. Support resolution and REST endpoints remain later work.


City filtering runs in PostgreSQL against a provider service area; an unknown city remains unknown. The customer request UI searches by service and address PIN through the existing public endpoint and resets stale selections. No external maps or geocoding service is used.


Reviewed city corrections are stored separately from the public provider area until an administrator approves them. Provider profile and area locks serialize submission, decisions and suspension; status and audit records are transactional. This does not implement other approved-profile edits.
