# Product requirements

## Personas and scope
Customer: household needing a scheduled repair. Provider: independent electrician/plumber with declared service areas and skills. Admin: manually verifies providers and handles abuse. Business owner is a future role; not implemented in MVP. Proposed pilot: Pune, INR, English initially with localization-ready copy; no emergency response promises.

## Functional requirements
| ID | Requirement | Acceptance |
|---|---|---|
| R01 | Sign-up/sign-in and recovery | Verified email; customer/provider onboarding; admin only assigned by trusted operator |
| R02 | Provider profiles | Draft/submitted/approved/rejected/suspended; approved active profiles only in public directory |
| R03 | Catalog and search | Filter active categories, locality/pincode; paginated results, empty states; no exact home address |
| R04 | Service request | Customer selects a service within a category, locality, description, preferred window, address; invites eligible providers; private details withheld |
| R05 | Quotes | Invited provider submits itemized price, expiry, availability, exclusions; customer sees only their own quotes |
| R06 | Acceptance | Exactly one valid quote accepted; transaction creates immutable booking price snapshot; stale competing quote rejected |
| R07 | Booking | Provider confirms/declines; progress and completion recorded; customer confirms; cancellation policy visible |
| R08 | Reviews | One review per completed booking by its customer; rating 1–5; moderation and report path |
| R09 | Support | Authenticated users create tickets; admin can resolve; audit admin actions |
| R10 | Notifications | In-app event notifications scoped to recipient; no external delivery guarantee |
| R11 | Offline payment | Display agreed amount and offline settlement status; no custody, card storage or fabricated payment confirmation |
| R12 | Privacy | Exact address available to the assigned provider only after confirmation, including completed bookings; access is revoked on decline or cancellation; export/deletion request path; no public contact exposure |

## Nonfunctional requirements
Mobile-first 360px baseline; keyboard and screen-reader support; WCAG 2.2 AA target; paginated results; no critical/high unresolved security defects before launch; measured p95 search target under 800ms in staging with agreed synthetic dataset (not guarantee); backups and restore drill; structured redacted logs; INR minor units and UTC storage, display Asia/Kolkata.

## Booking rules
Customer owns request and may cancel before acceptance. Quote can be revised before acceptance by creating a new version or withdrawn; expired/withdrawn quote cannot be accepted. Accepted price is immutable. Provider may decline pending confirmation; cancellation closes booking and requires a new request for rebooking. Customer and assigned provider may cancel before work starts with reason; after start, support handles disputes. Provider marks work done; customer confirms completion or opens dispute. No automatic completion in MVP. No direct state edits by admins; audited resolution action.

## Out of scope
Live tracking, emergency dispatch, bidding auctions, subscriptions, escrow, business teams, native apps, AI recommendations and integrated payments. No claim that verification guarantees safety or quality.

## Pilot readiness
Recruit providers, confirm service areas and pricing expectations, publish cancellation/support process, perform legal/privacy review and collect consent. Measure funnel events without storing sensitive descriptions in analytics. Product owner approves launch and expansion.
