# LocalFix — master plan
Version 1.0 | Greenfield planning baseline | December 2026

## Mission
Help households discover trustworthy local professionals, compare itemized quotes, book work and provide accountable feedback. Start with electricians and plumbers in a proposed Pune pilot; validate demand before adding categories or cities. LocalFix is an independent marketplace, not an emergency dispatch service.

## Product boundaries
MVP: responsive web app; customer, independent provider and administrator roles; verified provider directory; locality/category search; service requests; invited providers' quotes; atomic quote acceptance; booking lifecycle; completion confirmation; reviews; reporting and support. Payment initially recorded as offline/customer-to-provider, not collected by LocalFix. Business/team accounts, live chat, push, online payments, AI, native apps and multi-city expansion are later gates, not launch promises.

## Success and validation
Pilot with a proposed 10 providers and 30 households; manually recruit and validate willingness to quote and book. Track search-to-request, request-to-quote, quote-to-booking, completion, cancellations, complaints, time to first quote and repeat bookings. Proposed pilot targets: 70% of valid requests receive a quote within 24 hours, 80% of confirmed bookings complete, zero unresolved critical security findings. These are targets, not evidence. Review weekly with provider interviews; do not scale before supply and trust are adequate.

## Architecture baseline
Next.js App Router + strict TypeScript, Tailwind, shadcn/ui; modular monolith; Supabase PostgreSQL/Auth/private Storage; Zod; Vitest/Playwright; GitHub Actions; Vercel. Start with locality/pincode search rather than paid geocoding. Optional Google Maps, Razorpay and FCM only after their gates. Exact versions selected and verified during foundation; no secrets or paid provisioning without approval.

## Delivery policy
Use [AGENTS.md](AGENTS.md) for repository instructions and [roadmap](docs/ROADMAP.md) for order. Run one prompt at a time; review diffs and executed test results before committing. Documentation baseline precedes code. Every milestone must preserve existing functionality, document assumptions, and update roadmap with evidence. Do not mark future work complete. If an external dependency is absent, use a documented local adapter where appropriate; never claim an integration is verified.

## Planning index
- [Product requirements](docs/PRD.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Database](docs/DATABASE.md)
- [API](docs/API.md)
- [UI/UX](docs/UI_UX.md)
- [Security](docs/SECURITY.md)
- [Testing](docs/TESTING.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Roadmap](docs/ROADMAP.md)
- [Decision records](docs/DECISIONS.md)

## Operational gates
Before pilot: provider verification workflow with human review, terms/privacy notices reviewed for applicable Indian requirements, complaint response owner, safe cancellation process, tested backups and rollback, monitoring and rate limits. Before payments: provider onboarding, merchant eligibility, fees/refunds, signed webhook reconciliation, compliance review and sandbox evidence. Never store card details. Before public growth: check unit economics, support capacity, fraud, accessibility and provider supply.

## Risk register
Cold start: onboard supply manually and limit service areas. Trust: verification states and report/review moderation, no unsupported guarantees. Price disputes: itemized quote and acceptance snapshot; changes require explicit consent. Location privacy: expose locality until booking and restrict exact address. Operational spend: budget alerts, usage caps and staged integrations. Technical drift: lockfile, ADRs and CI gates. Legal uncertainty: obtain qualified review before real-world launch.
