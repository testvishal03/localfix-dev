# Implementation roadmap

Milestones begin **Not started**. Update status to In progress, Blocked or Done with dated evidence, test results and commit reference (if available). Do not mark deployment complete without actual deployment. 00–16 are pilot path; 17 learning; 18–20 optional only after approval.

| ID | Milestone | Depends on | Status | Exit gate |
|---|---|---|---|---|
| 00 | [Review and approve scope](../prompts/00_PROJECT_PLANNING.md) | none | In progress ? owner review pending | Documented scope, unresolved decisions and milestone order; no application code. |
| 01 | [Initialize repository](../prompts/01_PROJECT_FOUNDATION.md) | 00 | Not started | App boots; health 200; lint/types/unit/build pass; document Playwright setup. |
| 02 | [Design system and public shell](../prompts/02_UI_DESIGN.md) | 01 | Not started | 360px and desktop views; keyboard navigation; component tests; fixtures isolated. |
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
