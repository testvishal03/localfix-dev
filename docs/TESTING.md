# Testing strategy

## Layers
Vitest unit: validators, paise math, expiry, role/state rules, redaction. Integration: real isolated PostgreSQL/Supabase migrations, RLS, transactions, route handlers, idempotency. Playwright: complete browser journeys with synthetic users. Mock external adapters only at boundaries; never substitute mocks for database RLS evidence. Test local and staging separately; no production destructive tests.

## Critical matrix
| Test | Expected |
|---|---|
| Customer A reads customer B request/address | denied / no leak |
| Provider A reads provider B quote | denied, including when both are invited to the same request |
| Invited provider reads request before confirmation | redacted locality, no exact address |
| Suspended provider submits quote | rejected |
| Client sends admin role or arbitrary price | rejected/ignored with server-authoritative result |
| Expired/withdrawn quote acceptance | conflict |
| Two simultaneous accept calls with different quotes | exactly one booking; no partial writes |
| Retry acceptance same key/payload | same booking response |
| Same key different payload | conflict |
| Invalid booking transition / wrong actor | denied; no history change |
| Assigned provider reads address before confirmation or after cancellation | denied; allowed after confirmation and for completed bookings |
| Acceptance races with withdrawal, cancellation, expiry or suspension | no invalid booking or partial writes |
| Review before completion / duplicate review | rejected |
| Notifications/tickets cross-user access | denied |
| Admin verification action | state + audit record |
| Full customer/provider journey | request → quote → booking → completion → review |
| Mobile / keyboard / validation | no blocking accessibility issue |
| Migration on clean DB / backup restore | reproducible; evidence logged |

## CI and evidence
Foundation defines `npm run lint`, `npm run type-check`, `npm run test:unit`, `npm run test:integration`, `npm run test:e2e`, `npm run build` (integration/e2e require documented environment). `npm ci` with lockfile; CI blocks merge on required checks. Add DB migration/RLS jobs once DB exists. Store test artifacts without secrets. Run relevant tests each milestone and full suite at release. Report exact command, pass/fail counts, environment and skipped reasons. No invented coverage or screenshots. Proposed coverage target 80% of domain logic, prioritize risk over percentage. Manual UAT: pilot roles, cancellations, dispute process, accessibility and support. Defect severity: critical security/data loss blocks, high core workflow blocks, medium/low triage with owner.
# Milestone 04 local authentication tests

Run `npm run lint`, `npm run type-check`, `npm run test:unit`, `npm run build`, `npx --yes supabase@3.5.0 test db --local`, and `npx --yes supabase@3.5.0 db lint --local --level error --fail-on error`. The browser suite also needs local Auth, PostgREST and Mailpit, Docker, Chromium, and a separately started application server built and started with the same local configuration. Supply local-only `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and `APP_BASE_URL` to both the application and the test process; the auth tests require `http://127.0.0.1:54321` and either `http://127.0.0.1:3000` or `http://127.0.0.1:3001` respectively. Run `npm run test:e2e`. Never point this suite or its app server at a remote environment. The suite creates synthetic users, reads their local confirmation/recovery messages and uses a trusted local Docker database operator only to set up a synthetic admin/suspended fixture. Synthetic rows and local mail remain afterwards. Do not print CLI status output or mail links because they contain credentials or tokens.

The provider review suite additionally exercises draft submission, correction, rejection, approval, suspension, authorization and audit checks. Browser review tests create a synthetic admin through the local-only operator procedure and race opposing decisions. These tests use no identity documents.

The discovery pgTAP and Chromium suites cover filtering, keyset ordering, invalid inputs, eligibility, private fields and suspension visibility. Browser discovery tests insert identifiable synthetic providers into the local stack and leave them there; they must never run against remote infrastructure. `scripts/discovery-benchmark.sql` creates 2,000 synthetic providers inside a rolled-back transaction for a local-only, single-run query check. Existing pgTAP fixtures scope assertions to their own providers so the suite does not require an empty database or a reset.

Request tests cover own-address operations, service/category and provider eligibility, idempotency, owner isolation, redacted invitations, state transitions and concurrent duplicate submissions and cancellation. The browser suite may use `APP_BASE_URL=http://127.0.0.1:3001` if port 3000 is already occupied; build/start the test server and test process with the same local origin and allowlist its exact local Auth callbacks. The suite creates synthetic local users, providers and requests; do not use a remote project.

Quotation pgTAP tests cover exact amounts, malformed prices, expiry, revision, withdrawal, pagination, authorization, competing-provider isolation and disabled booking/acceptance. Chromium uses synthetic local actors and tests comparison, pagination, idempotent duplicate submissions and races between revisions, withdrawal and request cancellation. The local fixture setup leaves synthetic data in the isolated database.

Booking pgTAP tests cover acceptance, authorization, exact snapshots, state-dependent address access, uniqueness and a controlled audit failure with rollback. `tests/integration/booking_concurrency.py` requires Python `psycopg` and an isolated local database URL supplied privately in `LOCALFIX_TEST_DB_URL`; it rejects non-loopback targets. It uses distinct PostgreSQL sessions and confirms both are waiting on locks before releasing them. It tests same/different quote acceptance, same-key conflict, and races against cancellation, revision, withdrawal and provider suspension. It creates synthetic local fixture records and leaves them in place. Do not print the connection URL or run the script against remote infrastructure. Chromium covers the customer confirmation and selected/unselected provider views.


The booking lifecycle suite adds pgTAP transition and rollback checks and `tests/integration/booking_lifecycle_concurrency.py` for real two-session races. It requires the same private local-only database URL as the acceptance concurrency suite and leaves synthetic fixtures in the isolated local stack.


`tests/e2e/complete-journey.spec.ts` runs a single synthetic local customer, professional and administrator journey from professional signup and manual approval through a request, quotation, booking, provider confirmation and customer completion. It requires the same local-only browser test configuration and uses the local database operator solely to provision the synthetic administrator. Synthetic test records remain in the isolated local stack. Request and quotation browser tests also exercise preserving input after validation errors.
