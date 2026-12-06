# UI and UX specification

Brand: LocalFix — Find local experts. Get problems fixed. Proposed visual direction: light neutral surfaces, deep teal primary, amber warning, red destructive; verify contrast rather than assume palette accessible. Use system font or properly licensed font, 8px spacing rhythm, visible focus, semantic controls, minimum 44px touch targets where practical. Mobile-first, desktop dashboard navigation, no horizontal overflow at 360px.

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
