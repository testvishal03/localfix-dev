# Implementation roadmap

Milestones begin **Not started**. Update status to In progress, Blocked or Done with dated evidence, test results and commit reference (if available). Do not mark deployment complete without actual deployment. 00–16 are pilot path; 17 learning; 18–20 optional only after approval.

| ID | Milestone | Depends on | Status | Exit gate |
|---|---|---|---|---|
| 00 | [Review and approve scope](../prompts/00_PROJECT_PLANNING.md) | none | Done - owner approved | Documented scope, unresolved decisions and milestone order; no application code. |
| 01 | [Initialize repository](../prompts/01_PROJECT_FOUNDATION.md) | 00 | Done | App boots; health 200; lint/types/unit/build pass; document Playwright setup. |
| 02 | [Design system and public shell](../prompts/02_UI_DESIGN.md) | 01 | Done | 360px and desktop views; keyboard navigation; component tests; fixtures isolated. |
| 03 | [Database schema and RLS](../prompts/03_DATABASE.md) | 02 | Not started | Clean migration/reset on isolated local DB; deny-by-default tests; no public private fields. |
| 04 | [Authentication and authorization](../prompts/04_AUTH.md) | 03 | Not started | Cross-role and unauthenticated access denied; role escalation test; auth journey passes. |
| 05 | [Provider onboarding and verification](../prompts/05_PROVIDER_ADMIN.md) | 04 | Not started | Only approved active profiles visible; audit records; suspended provider blocked. |
| 06 | [Catalog and provider discovery](../prompts/06_DISCOVERY.md) | 05 | Not started | Search filters correct; no private fields; pagination and empty/error tests. |
| 07 | [Customer service requests](../prompts/07_REQUESTS.md) | 06 | Not started | Cross-owner address rejected; eligible invitations only; provider cannot see exact address. |
| 08 | [Quotation and comparison](../prompts/08_QUOTES.md) | 07 | Not started | Server totals; invalid and expired cases; quote isolation; exclusions shown. |
| 09 | [Atomic quote acceptance](../prompts/09_BOOKING_ACCEPTANCE.md) | 08 | Not started | Concurrent acceptance creates one booking; retry same key returns same booking; rollback on failure. |
| 10 | [Booking workflow](../prompts/10_BOOKING_LIFECYCLE.md) | 09 | Not started | Invalid transition/actor denied; history atomic; address visibility changes tested. |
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
