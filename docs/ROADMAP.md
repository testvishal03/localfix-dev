# Implementation roadmap

Milestones begin **Not started**. Update status to In progress, Blocked or Done with dated evidence, test results and commit reference (if available). Do not mark deployment complete without actual deployment. 00–16 are pilot path; 17 learning; 18–20 optional only after approval.

| ID | Milestone | Depends on | Status | Exit gate |
|---|---|---|---|---|
| 00 | [Review and approve scope](../prompts/00_PROJECT_PLANNING.md) | none | Done - owner approved | Documented scope, unresolved decisions and milestone order; no application code. |
| 01 | [Initialize repository](../prompts/01_PROJECT_FOUNDATION.md) | 00 | Done | App boots; health 200; lint/types/unit/build pass; document Playwright setup. |
| 02 | [Design system and public shell](../prompts/02_UI_DESIGN.md) | 01 | Done | 360px and desktop views; keyboard navigation; component tests; fixtures isolated. |
| 03 | [Database schema and RLS](../prompts/03_DATABASE.md) | 02 | Done | Clean migration/reset on isolated local DB; deny-by-default tests; no public private fields. |
| 04 | [Authentication and authorization](../prompts/04_AUTH.md) | 03 | Done (local) | Cross-role and unauthenticated access denied; role escalation test; auth journey passes. |
| 05 | [Provider onboarding and verification](../prompts/05_PROVIDER_ADMIN.md) | 04 | Done (local) | Only approved active profiles visible; audit records; suspended provider blocked. |
| 06 | [Catalog and provider discovery](../prompts/06_DISCOVERY.md) | 05 | Done (local) | Search filters correct; no private fields; pagination and empty/error tests. |
| 07 | [Customer service requests](../prompts/07_REQUESTS.md) | 06 | Done (local) | Cross-owner address rejected; eligible invitations only; provider cannot see exact address. |
| 08 | [Quotation and comparison](../prompts/08_QUOTES.md) | 07 | Done (local) | Server totals; invalid and expired cases; quote isolation; exclusions shown. |
| 09 | [Atomic quote acceptance](../prompts/09_BOOKING_ACCEPTANCE.md) | 08 | Done (local) | Concurrent acceptance creates one booking; retry same key returns same booking; rollback on failure. |
| 10 | [Booking workflow](../prompts/10_BOOKING_LIFECYCLE.md) | 09 | Done (local) | Invalid transition/actor denied; history atomic; address visibility changes tested. |
| 11 | [Reviews and in-app notifications](../prompts/11_REVIEWS_NOTIFICATIONS.md) | 10 | Not started | Duplicate/premature review denied; notifications private and deduplicated. |
| 12 | [Support and offline payment reporting](../prompts/12_SUPPORT_OFFLINE.md) | 11 | Not started | No online payment claim; ticket isolation; audited support actions; disputes tested. |
| 13 | [Hardening and accessibility](../prompts/13_SECURITY_ACCESSIBILITY.md) | 12 | Not started | No unresolved critical/high findings; negative tests and accessibility evidence. |
| 14 | [Full workflow and CI](../prompts/14_E2E_CI.md) | 13 | Not started | Full suite on isolated environment; document actual CI run or blocker; no skipped critical tests. |
| 15 | [Staging release preparation](../prompts/15_STAGING.md) | 14 | Not started | Staging checklist and smoke/restore evidence if authorized; otherwise mark deployment blocked. |
| 16 | [Production pilot readiness](../prompts/16_PILOT_RELEASE.md) | 15 | Not started | Product owner launch decision; real deployment evidence only if authorized; otherwise blocked. |
| 17 | [Pilot feedback and optimization](../prompts/17_PILOT_LEARNING.md) | 16 | Not started | Dashboard/measurement plan and documented evidence or data gap; no unapproved expansion. |
| 18 | [Optional location enhancement](../prompts/18_OPTIONAL_MAPS.md) | 17 | Not started | Sandbox/mock boundary tests and actual verification if credentials available; no exact public location. |
| 19 | [Optional online payments](../prompts/19_OPTIONAL_PAYMENTS.md) | 17 | Not started | Sandbox signature, duplicate, mismatch and refund tests; live rollout separately approved. |
| 20 | [Optional business/chat/push/AI planning](../prompts/20_OPTIONAL_EXPANSION.md) | 17 | Not started | Approved individual future milestones or documented deferrals; no automatic expansion. |

## Milestone 00 evidence ? 2026-12-06
Reviewed the planning package and recorded findings in [planning report](PROJECT_PLANNING_REPORT.md). Documentation consistency and local-link checks are recorded there. No application code, dependencies, migrations, external resources or deployment were created. Scope and ADRs remain proposed pending product owner review; milestone 01 must not start until milestone 00 is approved and marked Done.

## Environment setup note ? 2026-12-06
Owner reports `localfix-dev` created; remote settings, connectivity and auth redirects have not been verified. A placeholder environment template and setup guidance were added without application code, dependencies, migrations or remote changes. Milestone 00 remains in progress pending owner review; milestone 01 remains not started.

## Owner review ? 2026-12-06
The owner referred to the documentation as approved and requested milestone 01. Scope and baseline decisions are approved for foundation; the previously identified detailed product and launch questions remain open until decided.

## Milestone 01 evidence - 2026-12-06

Foundation implemented with Node 26.13.0, npm 12.0.2, Next.js 16.5.0, React 19.3.1 and pinned dependencies in `package-lock.json`. `npm.cmd run lint`, `npm.cmd run type-check`, `npm.cmd run test:unit` (1 test), and `npm.cmd run build` passed. `npm.cmd run start -- --hostname 127.0.0.1` served `/` and `/api/health` with HTTP 200; health returned `{ "status": "ok" }`. `npx.cmd playwright install chromium` succeeded and `npm.cmd run test:e2e` passed 1 Chromium test with a separately started server. Automatic Playwright server cleanup hung on this Windows host; the documented setup uses a separate server. Database integration and RLS tests are not applicable until milestone 03. No deployment, remote DB change or auth integration was performed. No commit was created.

The installed ESLint 9.39.5 is peer-compatible with the Next.js lint plugins but npm reports it unsupported. ESLint 10.16.0 produced invalid peer dependencies; monitor upstream compatibility and update when compatible. npm install reported zero vulnerabilities; this is not a security certification. shadcn configuration and base tokens are present; no components or completed design system are claimed.

## Milestone 02 evidence - 2026-12-06

Implemented responsive public and role-preview shells, isolated synthetic fixtures, local example filtering, disabled account UI, light/dark tokens and reusable UI states. `npm.cmd run lint`, `npm.cmd run type-check`, `npm.cmd run test:unit` (3 tests), `npm.cmd run build`, and `npm.cmd run test:e2e` (6 Chromium tests) passed. Browser tests covered 360/768/1440px, valid route status, overflow and console errors, expected 404, keyboard menu and theme, and search empty state. Desktop/mobile screenshots were inspected. An initial browser check incorrectly counted the expected 404 console message, and a later run caught a transient loading landmark; the final test separates expected 404 and waits for loading to finish. Screen-reader and full accessibility audit remain unrun; see [UI/UX](UI_UX.md). No authentication, database, integration, deployment or commit. Milestone 03 has not started.

## Milestone 03 evidence - 2026-12-06

Drafted local Supabase configuration, initial schema/RLS migration, synthetic catalog seed, and pgTAP permission tests. `npx.cmd --yes supabase@3.5.0 init` completed. Local Docker Desktop was started, but `npx.cmd --yes supabase@3.5.0 start` and then `npx.cmd --yes supabase@3.5.0 db start` did not finish while the required Supabase database image was unavailable; both attempts were stopped. No Supabase migration/reset or pgTAP test was completed. A local reset would destroy local data and requires the separate approval mandated by AGENTS.md.

A separate network-isolated `postgres:17-alpine` container with synthetic `auth.users` and `auth.uid()` stubs accepted the final migration and seed in a fresh database. Earlier checks in the same disposable container passed for RLS on all 19 tables, restricted booking/review columns, owner address isolation, anonymous profile denial, role-promotion denial and the filtered provider projection. This is preliminary PostgreSQL evidence only; it does not verify Supabase Auth, default grants, pgTAP, full permission coverage, or reset. Static inspection found RLS enabled on 19/19 defined tables and no client write grants. The temporary test container was stopped, not deleted.

`npm.cmd run lint`, `npm.cmd run type-check`, `npm.cmd run test:unit` (3 tests), and `npm.cmd run build` passed. Browser tests were not rerun for this database-only milestone. Transaction skeletons remain deliberately ungranted and fail closed. No remote project was modified. Milestone 03 remains blocked until an isolated Supabase instance successfully applies the migration, the pgTAP and permission tests pass, and the clean local reset gate is completed with required approval. Milestone 04 must not start before that gate.

## Milestone 03 continuation - owner approval

The owner separately approved resetting the newly created, isolated local LocalFix Supabase database; that approval does not cover any remote project. Docker was running and `npx.cmd --yes supabase@3.5.0 db start` began pulling `supabase/postgres`, but the image pull did not complete during this attempt. No local reset or Supabase pgTAP test has been run. The milestone remains blocked on local runtime availability and actual reset/test evidence.

## Milestone 03 completed - approved local reset

After the owner approved resetting the isolated local database, `npx.cmd --yes supabase@3.5.0 db start` completed. The running container was confirmed as `supabase_db_LocalFix`. `npx.cmd --yes supabase@3.5.0 db reset --local` exited 0, reporting target `127.0.0.1:54322`, application of `20261206000100_initial_schema.sql`, and `supabase/seed.sql`. `npx.cmd --yes supabase@3.5.0 test db --local` passed 21 pgTAP checks in one file; `npx.cmd --yes supabase@3.5.0 db lint --local --level error` found no schema errors. The CLI warns that `--local` is redundant and scheduled for removal in v4; it explicitly targeted the local stack here. No remote project was modified.

The earlier application checks (`npm.cmd run lint`, `npm.cmd run type-check`, `npm.cmd run test:unit` with 3 tests, and `npm.cmd run build`) passed; application code did not change in this continuation. The milestone intentionally denies client writes and leaves acceptance and transition RPCs ungranted and fail closed. Workflow authorization, admin actions, redacted invitation views, exact address release, transaction and concurrency tests remain required in their assigned milestones. No deployment or commit.

### Milestone 04 evidence (2026-12-07)

Implemented SSR sessions, email confirmation and recovery, post-confirmation customer/provider onboarding, exact-role guards, safe own-profile access and database-controlled provisioning. `npm.cmd run lint`, `npm.cmd run type-check`, `npm.cmd run test:unit` (8 tests), and `npm.cmd run build` passed. With a separately started production server and local-only Supabase configuration, `npm.cmd run test:e2e` passed 11 Chromium tests, including confirmation, recovery, cross-role denial, escalation denial, cookie refresh, competing onboarding and suspended-account denial. `npx.cmd --yes supabase@3.5.0 migration up --local` applied the auth migration; `npx.cmd --yes supabase@3.5.0 test db --local` passed 35 pgTAP checks and `npx.cmd --yes supabase@3.5.0 db lint --local --level error --fail-on error` passed. Synthetic test users remain in the local stack. No hosted settings, remote database, deployment or commit were changed. Hosted email confirmation, callback allowlists, delivery, rate limits and administrative provisioning need separate verification before launch; see deployment and security notes. Milestone 05 has not started.

### Milestone 05 evidence (2026-12-07)

Implemented provider drafts, categorized services with indicative prices, service areas and availability, private feedback, submission and resubmission, and administrator search, review and suspension. Locked, expected-state decisions and audit records are transactional; trusted operator provisioning is unavailable to API roles. No identity documents are collected. `npm.cmd run lint` and `npm.cmd run type-check` passed; `npm.cmd run test:unit` passed 10 tests, and `npm.cmd run build` passed. `npx.cmd --yes supabase@3.5.0 migration up --local` applied the two new migrations without a reset. `npx.cmd --yes supabase@3.5.0 test db --local` passed 60 checks and `npx.cmd --yes supabase@3.5.0 db lint --local --level error --fail-on error` passed. With a separately started local production server, `npm.cmd run test:e2e` passed 12 Chromium tests, including concurrent conflicting review decisions and the existing auth suite. A first 60-check database run found tied review timestamps could show old feedback; the separate ordering migration fixed it and the final tests passed. Synthetic local accounts and review data remain. No remote project, deployment or commit was changed. Approved profile editing and suspended-provider reinstatement need separately designed workflows; the admin queue currently filters in memory and needs pagination before scale. Existing security launch requirements remain open. Milestone 06 has not started.

### Milestone 06 evidence (2026-12-07)

Implemented database-driven categories, public search and detail pages and APIs with keyword, category/service, locality/PIN and indicative-price filters, deterministic keyset cursors and uncached public reads. The new local migration reuses the existing eligibility projection and adds no private table grants. `npm.cmd run lint`, `npm.cmd run type-check`, `npm.cmd run test:unit` (12 tests) and `npm.cmd run build` passed. `npx.cmd --yes supabase@3.5.0 migration up --local` applied the new migration without reset; `npx.cmd --yes supabase@3.5.0 test db --local` passed 85 pgTAP checks and `npx.cmd --yes supabase@3.5.0 db lint --local --level error --fail-on error` passed. `npm.cmd run test:e2e` passed 13 Chromium tests, including auth and provider-review regressions, filters, privacy and fresh suspension visibility. The browser tests preceded a final homepage copy-only adjustment; the final build and checks passed afterward. Older pgTAP public-count assertions were scoped to their own synthetic fixtures so the suite works with preexisting local data. A local rollback-only 2,000-provider benchmark measured 22.544 ms for a filtered search and 20.861 ms for a name search in one run each; this is not staging p95 evidence. Synthetic browser fixtures remain locally. No remote change, reset, deployment or commit. Browser history may retain already-delivered information, and streamed not-found HTML can carry status 200; the public detail API returns 404. Existing Milestone 04/05 launch and technical-debt findings remain open. Milestone 07 has not started.

### Milestone 07 evidence (2026-12-08)

Implemented customer-owned address management; request preview, submission, paginated history, detail, edit and cancellation; eligible provider invitations and redacted provider views. Database functions enforce actor/ownership checks, category/service and PIN eligibility, row locks, revisions, a creation cap and idempotency. `npx.cmd --yes supabase@3.5.0 migration up --local` applied the two request migrations without reset. `npx.cmd --yes supabase@3.5.0 test db --local` passed 116 checks and `npx.cmd --yes supabase@3.5.0 db lint --local --level error --fail-on error` passed. `npm.cmd run lint`, `npm.cmd run type-check`, `npm.cmd run test:unit` (14 tests), and `npm.cmd run build` passed. `npm.cmd run test:e2e` passed 14 Chromium tests against the final build, including earlier milestone regressions, request history, concurrent retries/cancellation and 360/768/1440px overflow checks. The test server used port 3001 because a user-owned server occupied port 3000; the local Auth allowlist was extended and the local stack restarted with volumes retained. A lint run concurrent with pgTAP produced transient extension errors; a sequential rerun passed. Synthetic local users, addresses and requests remain. No remote change, reset, deployment or commit. Free-text privacy, IP abuse controls and earlier security/accessibility launch findings remain open. Milestone 08 has not started.

### Milestone 08 evidence (2026-12-08)

Implemented provider quotation submission, revisions, withdrawal and paginated history, and customer comparison with itemized totals, scope, exclusions and availability. The database computes integer-paise amounts and enforces invitation ownership, request revisions, idempotency and transaction locks; quote acceptance and booking creation remain unavailable. `npx.cmd --yes supabase@3.5.0 migration up --local` applied three new migrations without a reset. `npx.cmd --yes supabase@3.5.0 test db --local` passed 161 checks and `npx.cmd --yes supabase@3.5.0 db lint --local --level error --fail-on error` passed. `npm.cmd run lint`, `npm.cmd run type-check`, `npm.cmd run test:unit` (19 tests), and `npm.cmd run build` passed. `npm.cmd run test:e2e` passed 15 Chromium tests against the final local implementation, including existing regressions and synthetic quotation privacy, pagination, expiry and concurrency checks. The first browser run exposed an ambiguous amount locator, corrected before the final run. A security review identified and fixed an uninvited-provider request-revision error oracle with a separate migration and test. Synthetic local fixtures remain. No remote change, reset, deployment or commit. REST quotation endpoints remain deferred; outstanding security and accessibility findings are unchanged. Milestone 09 has not started.


## Milestone 09 evidence (2026-12-13)

Atomic acceptance creates a pending booking with immutable price and address snapshots, closes competing quotations and records history, audit and idempotency in one transaction. Provider address access remains withheld pending confirmation; booking lifecycle transitions and REST booking endpoints remain deferred. Three version-controlled migrations were applied locally without a reset. A first database test exposed an ambiguous SQL variable; a follow-up migration corrected it before the final checks.

Final validation: `npm.cmd run lint`, `npm.cmd run type-check`, `npm.cmd run test:unit` (21 tests), `npm.cmd run build`, `npx.cmd --yes supabase@3.5.0 test db --local` (210 checks in seven files), `npx.cmd --yes supabase@3.5.0 db lint --local --level error --fail-on error`, and `npm.cmd run test:e2e` (16 Chromium tests) passed. `python tests/integration/booking_concurrency.py` passed eight two-session race scenarios using isolated local database connection metadata. Existing security and accessibility findings remain open. Synthetic local fixtures remain; no remote changes, reset, deployment or commit. Milestone 10 has not started.


## Milestone 10 evidence (2026-12-13)

Participant lifecycle transitions, customer dispute initiation, status-filtered lists, action confirmations and chronological history are implemented. Booking terms remain immutable; cancelled and declined bookings do not reopen the request or quotation. Two version-controlled migrations were applied to the isolated local stack without reset. The matrix and suspension and address-disclosure rules are in DATABASE.md; support resolution and REST endpoints remain deferred.

Final validation: `npm.cmd run lint`, `npm.cmd run type-check`, `npm.cmd run test:unit` (23 tests), `npm.cmd run build`, `npx.cmd --yes supabase@3.5.0 test db --local` (244 checks in eight files), `npx.cmd --yes supabase@3.5.0 db lint --local --level error --fail-on error`, and `npm.cmd run test:e2e` (16 Chromium tests) passed. `python tests/integration/booking_concurrency.py` passed the eight existing acceptance races and `python tests/integration/booking_lifecycle_concurrency.py` passed six lifecycle races using separate PostgreSQL sessions. Synthetic local records remain. No local reset, remote change, deployment or commit. Existing security, privacy, accessibility and seven-day idempotency-cleanup findings remain open. Milestone 11 has not started.


## Owner-requested UI refresh

A role-focused visual refresh follows Milestone 10 without starting Milestone 11. It adds home-page service and locality search and distinct customer, professional and administrator workspace navigation. The existing administrator provider review queue remains the extent of implemented administrative data access; a customer directory requires a separately authorized design. See UI_UX.md for the direction and outstanding accessibility work.

Validation for the UI refresh: `npm.cmd run lint`, `npm.cmd run type-check`, `npm.cmd run test:unit` (23 tests), `npm.cmd run build`, and `npm.cmd run test:e2e` (17 Chromium tests) passed. Signed-in role navigation was checked at 360, 768 and 1440px; the home search, keyboard navigation, theme control, existing booking and authorization journeys were exercised. The first browser run exposed mobile overflow, which was fixed before the final run. A desktop home screenshot was visually inspected. Full screen-reader and accessibility audits remain open.


## Owner-requested request and multi-city discovery improvement

The customer request form no longer requests an estimated budget and only offers professional matches after a service and address PIN are chosen; changed selections clear previous matches. City search and professional city entry were added, with legacy unknown cities left unset and the approved-profile editing limitation documented in UI_UX.md. Administrators can see the declared city in provider review. Local migrations `20261213000300_discovery_cities.sql` and `20261213000400_admin_area_city.sql` were applied without a reset. No remote changes.

Validation: `npm.cmd run lint`, `npm.cmd run type-check`, `npm.cmd run test:unit` (23 tests), `npm.cmd run build`, `npx.cmd --yes supabase@3.5.0 test db --local` (248 checks) and database lint passed. The full `npm.cmd run test:e2e` suite passed 17 tests before the final admin city-display addition; `npm.cmd run test:e2e -- tests/e2e/provider-review.spec.ts` passed against the final build. A prior browser run timed out on the unfiltered synthetic-heavy admin queue; the final test used the existing name filter. Existing approved areas need a reviewed city update workflow before they can appear in city-specific results.


## Owner-requested usability improvements

Implemented reviewed city corrections for already-approved professionals, a session-aware account menu, rupee-based provider starting-price entry, request-step guidance and richer matching cards. City corrections leave the approved listing and bookings in place until administrator approval. Other approved profile changes and Milestone 11 remain outstanding. Local migrations `20261213000500_reviewed_city_changes.sql` and `20261213000600_city_review_fix.sql` were applied without a reset; the follow-up corrects an ambiguous SQL identifier found by the first pgTAP run. No remote changes.

Validation: `npm.cmd run lint`, `npm.cmd run type-check`, `npm.cmd run test:unit` (23 tests), `npm.cmd run build`, `npx.cmd --yes supabase@3.5.0 test db --local` (263 checks), database lint, and `npm.cmd run test:e2e` (17 Chromium tests) passed. `python tests/integration/city_change_concurrency.py` passed a conflicting two-session administrator-decision test against local Supabase. Synthetic local fixtures remain. Screen-reader audit and prior launch-security findings remain open.


## Owner-requested professional onboarding improvements

Added a professional introduction page, profile-section guidance and progress feedback, structured service-area inputs, optional working-day/time controls, section validation and clearer review states. Existing availability text remains readable and editable. Confirmation emails can be requested again through a fixed-callback, account-neutral server action; manual administrator approval remains required. The form retains values and selections after validation errors. No database migrations, remote configuration, deployment or commit.

Validation: `npm.cmd run lint`, `npm.cmd run type-check`, `npm.cmd run test:unit` (28 tests), `npm.cmd run build` and `npm.cmd run test:e2e` (19 Chromium tests) passed. The browser suite exercises a synthetic local confirmation resend through Mailpit, temporarily adjusting only that synthetic account's local resend cooldown, plus professional signup, invalid schedule correction and administrator review. Early browser runs found ambiguous locators and a form-reset bug; these were fixed before the final run. Hosted Auth delivery, callback configuration, abuse controls and full accessibility review remain open.


## Local confirmation email guidance

Added a local-only Mailpit notice to signup and confirmation-resend screens after a user reported not receiving email. The configured `.env.local` pointed to local Supabase and the local inbox responded successfully; no mailbox contents or credentials were inspected. `npm.cmd run lint`, `npm.cmd run type-check`, and `npm.cmd run test:unit` passed (30 tests, including local-versus-hosted notice coverage). No hosted configuration was changed.


## Owner-requested three-role flow review

Reviewed the customer, professional and administrator journeys without modifying the owner's accounts. Corrected display punctuation and an outdated preview label, clarified that request search shows approved professionals, and preserved request, request-edit and quotation input after server validation errors. No business workflow or authorization feature was removed. A new synthetic browser test completes signup, administrator approval, request, quotation, booking and completion across all three roles; it leaves synthetic local records.

Validation: `npm.cmd run lint`, `npm.cmd run type-check`, `npm.cmd run test:unit` (30 tests), and `npm.cmd run build` passed. `npm.cmd run test:e2e` passed 20 Chromium tests including the complete three-role journey and invalid-input retry tests; a final copy-only search-message clarification was built afterward, and `npx.cmd playwright test tests/e2e/requests.spec.ts` passed against that final build. The first integrated journey run exposed a test timing race; waiting for the completed provider status resolved it. No database reset, remote infrastructure change, deployment or commit. Existing launch and accessibility findings remain open; Milestone 11 has not started.
