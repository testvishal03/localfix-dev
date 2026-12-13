# UI and UX specification

Brand: LocalFix — Find local experts. Get problems fixed. Proposed visual direction: light neutral surfaces, emerald green primary, amber warning, red destructive; verify contrast rather than assume palette accessible. Use system font or properly licensed font, 8px spacing rhythm, visible focus, semantic controls, minimum 44px touch targets where practical. Mobile-first, desktop dashboard navigation, no horizontal overflow at 360px.

## Routes and screens
| Route | Screen / behavior |
|---|---|
| / | Hero with service + locality search, category cards, how it works, trust explanation |
| /services | Filtered directory, cards with service, locality, verified status, review count |
| /providers/[id] | Public profile, offered services, published reviews, request CTA |
| /sign-in, /sign-up, /recover | Accessible forms, clear validation, role onboarding |
| /customer | Requests, bookings, notifications, support |
| /customer/requests/new | Category, locality, description, preferred time, address, invite selection, review |
| /customer/requests/[id] | Quote comparison with item totals, exclusions, expiry, proposed time, acceptance confirmation |
| /customer/bookings/[id] | Timeline, agreed price, support/cancel/complete/review actions per state |
| /provider | Verification state, invites, quotes, bookings |
| /provider/profile | Draft, submit, review feedback, service areas |
| /provider/requests/[id] | Redacted request, quote editor, subtotal/total and expiry |
| /provider/bookings/[id] | Valid actions, private address only when eligible |
| /admin | Review queue, tickets, moderation, audit summary |

## Interaction requirements
Every data screen supports loading, empty, error, retry and unauthorized states. Disable duplicate submissions while pending; reconcile server state after mutation. Use explicit confirmations for quote acceptance/cancellation, show nonrefundable or exclusion terms only if actually applicable. Do not invent provider photos, testimonials, ratings, response time or safety guarantees. Show verification meaning and limits. Show ₹ formatting, timezone and date clearly. Price changes require new quote before acceptance; no hidden fees. Mask exact address in public and invited views. Provide support links and clarify emergency issues should use appropriate emergency services.

## Accessibility / usability checks
Keyboard-only navigation; form labels and error associations; focus restoration after dialog; semantic heading hierarchy; status not color-only; 200% zoom; reduced motion; screen-reader smoke test; mobile 360/390, tablet 768 and desktop 1440. Pilot usability: customer can find provider and request quote; provider can submit quote; customer can compare and accept without explanation. Record task failures and revise before launch.

## Milestone 02 implementation - 2026-12-06

The owner-selected emerald primary refines the earlier proposed teal direction. System fonts, neutral surfaces, a CSS illustration, restrained borders and reusable shadcn-style button variants form the current visual foundation; light and dark modes follow the system initially and allow a saved manual choice. No external images or new dependencies were added.

The catalog and sample profiles use isolated fictional data in `src/lib/demo-data.ts`; directory filtering is local and is not live search. Milestone 04 replaces disabled account previews with accessible sign-in, sign-up, recovery, reset and post-confirmation onboarding forms. Customer, provider and admin preview dashboards require a confirmed, active profile of the corresponding role; they still display demonstration content rather than live marketplace data. Access-denied and invalid-link states are provided. Provider verification and marketplace features remain later work.

The navigation supports a keyboard-operable mobile menu and skip link; the UI includes visible focus, labels, reduced-motion support, empty state and theme toggle. Chromium checks covered 360, 768 and 1440px, route status, overflow, browser errors on valid routes, search and keyboard/theme interactions. Screenshots at 360 and 1440px were visually inspected. Representative foreground/background contrast ratios were calculated above 4.5:1 in both themes; this is not an exhaustive WCAG audit. Screen-reader testing, 200% zoom review, other browsers and full contrast/accessibility audit remain open for hardening.

Milestone 05 replaces the provider and administrator dashboard previews with real profile and review data. Providers can save and submit their professional profile and see private review feedback. Administrators can search and filter applications, record decisions, and suspend approved providers. The public catalog and example provider pages remain clearly marked fixtures until the discovery milestone.

Milestone 06 replaces those directory examples with database-backed category browsing, search and public detail pages. Search fields and cursor are reflected in the URL; prices are indicative. No ratings or safety claims are shown. Chromium covered directory and detail overflow at 360, 768 and 1440 pixels, and the existing keyboard navigation checks passed. Screen-reader and full accessibility audits remain open.

Milestone 07 adds customer address management, request preview and submission, history, detail, open-request editing/cancellation, and provider invitation views. The form warns that descriptions are visible to invited providers and must not include contact details. Inputs use India time for scheduling. Review and submission do not implement quotes or bookings.

Milestone 08 added provider quotation entry, revision, withdrawal and paginated history, plus customer comparison with expandable scope, itemized prices and exclusions. The database calculates totals and the UI labels validity and request status. Milestone 09 adds a separate customer review and confirmation step, then participant booking lists and details. A new booking is pending provider confirmation, and the address remains hidden from the provider at that stage. Scheduling uses India time. Screen-reader and full accessibility audits remain open.


Booking details show chronological history and role-specific actions with confirmations, reasons where required, pending feedback and stale-state errors. Lists support status filtering and bounded pagination. Cancellation requires a new service request to rebook; disputes do not automatically resolve. Screen-reader and full accessibility audits remain open.
