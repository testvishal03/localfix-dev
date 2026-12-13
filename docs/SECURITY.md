# Security and privacy

## Threat model and controls
| Threat | Control / verification |
|---|---|
| IDOR / cross-user exposure | Server ownership and RLS; test two users each role and guessed IDs |
| Role escalation | Controlled role assignment; reject client admin claims; admin MFA before launch |
| Quote/price tampering | Server totals, immutable snapshot, transaction, unique constraints |
| Concurrent acceptance | Row locks, state checks, idempotency, race tests |
| Credential leakage | .gitignore, placeholders, server-only secrets, secret scan, rotation process |
| XSS/injection | Escaped rendering, parameterized queries, validate text, CSP baseline, no arbitrary HTML |
| CSRF/session abuse | Supported SSR cookie settings, origin checks for mutations, session validation, logout |
| Spam/abuse | Rate limits by actor/IP as appropriate, request caps, report/moderation process |
| PII leakage | Minimize fields, private address, redacted logs, access control, retention review |
| Supply chain | Lockfile, dependency review/audit, CI, least privilege tokens |
| Fraud/impersonation | Human provider review, suspension, audit trail, no misleading trust claims |

## Privacy and operations
Collect only necessary contact, locality, address and service information. Do not collect identity documents in MVP. Provide clear purpose notice and support for access/correction/deletion requests. Define retention per data class before pilot; proposed baseline: close inactive drafts after 90 days, operational logs 30 days, retain booking/dispute records only as needed for applicable obligations; obtain legal review before adopting policy. Deletion/anonymization preserves required financial/audit records under restricted access. No advertising trackers by default. Use synthetic data in dev/staging. Review applicable Indian privacy, consumer, tax and marketplace obligations with qualified counsel; this is not a compliance certification.

## Incident response
Owner triages severity, restricts access/rotates keys, preserves redacted evidence, assesses affected data, patches and tests, restores if needed, documents timeline and communications. Escalate to appropriate legal/security owner for notification obligations. Never hide incidents. Admin actions require reason and immutable audit metadata. Test backup restore, permission matrix and secret scanning before pilot. No unresolved critical/high security findings at release without formal remediation (critical/high block launch).

## Future payments
Provider-hosted checkout; no card data; server amount from booking snapshot; verify signatures on raw webhook body, deduplicate event IDs, reconcile amount/currency/order and status; distinguish paid/refunded/failed; sandbox only until merchant/legal/support readiness approved.
# Milestone 04 authentication notes

Identity is verified with Supabase Auth on the server, then an active profile and exact role are checked. Signup metadata cannot assign roles; the database limits self-provisioning to customer or provider and denies role changes, while admin promotion requires a trusted operator. The profile update endpoint accepts only a display name, checks Origin, bounds the request and uses a scoped database function. Direct client table writes remain denied. Browser tests exercise unauthenticated, cross-role, suspended, forged-role and forged-cookie cases; this does not replace a full security assessment.

SSR session cookies use SameSite=Lax and Secure on HTTPS. Supabase's browser SSR integration needs browser-readable auth cookies, so they are not HttpOnly; XSS prevention and a reviewed Content Security Policy are launch requirements. Authenticated password changes currently rely on the active confirmed session and do not require the old password or prove a recovery-specific session; review and configure Supabase's secure password-change/reauthentication controls before production. Confirm email confirmation, redirect allowlists, email delivery and abuse/rate controls in each hosted environment; local settings do not prove hosted settings. Admin MFA, audited operator provisioning and incident procedures remain launch prerequisites.

Milestone 05 uses confirmed active roles and actor-scoped database functions for provider review. Administrator decisions use a row lock and expected state and write an audit record in the same transaction; public projections exclude review reasons. Administrator bootstrap is restricted to the trusted database operator procedure in the deployment guide. Admin MFA, uniquely attributable operator access, and all Milestone 04 findings above still require verification before hosted use. No document collection or storage access is implemented.

Discovery uses only a publishable key and database projections that re-check approved/active/provider-account status. Results exclude private verification metadata and internal account fields. Public biography, availability and service areas are provider-supplied text; reviewers must avoid approving personal contact details or exact addresses in public fields. Rate limiting and operational abuse controls remain launch requirements. Fresh-request and already-delivered browser-data limits are documented in the API contract.

Request operations require a confirmed active customer and derive the actor from `auth.uid()`. Database functions check address ownership, service/category and invitation eligibility, row-lock transitions and enforce an actor-scoped submission key and a 20-per-hour creation cap. Direct client writes remain denied. Provider invitation results exclude structured addresses, PIN codes, customer identities and contact data and are limited to eligible, active invited providers. Descriptions are provider-visible free text and can still contain personal information despite the warning; operational review and privacy safeguards remain necessary. The creation cap is not a substitute for IP-level rate limits or abuse monitoring. Milestone 04–06 launch findings remain open.

Quotation submission and withdrawal revalidate confirmed active provider status, request status, invitation and service/PIN eligibility under database locks. Quotes and line items remain isolated to the request customer and owning provider; suspended providers are denied direct RLS reads and RPC access. Database calculations use integer paise and bounded inputs, and client total/currency values are not accepted. The request row lock and revision check serialize quotation changes with request edits and cancellation. Rate limiting for quotation abuse, free-text privacy, administrator MFA, recovery authorization, CSP, hosted Auth configuration and prior launch findings remain open.

Acceptance verifies the active owner and selected provider and rechecks request, quote, expiry, invitation, PIN/service and trusted totals inside one locked transaction. Direct client booking writes remain denied; a database trigger prevents later changes to agreed terms and private address snapshots. The selected provider sees no structured address while confirmation is pending, and an unselected provider cannot read the booking. Existing free-text, recovery authorization, CSP, MFA, rate limiting and hosted-configuration risks remain open.


Lifecycle changes enforce verified actor role and eligibility, request ownership and provider assignment in the database. Fresh address reads are withheld after decline, cancellation or provider suspension. Status, history, audit and idempotency commit or roll back together. Free-text reasons may contain personal data; minimize entry and assess retention and access controls before pilot.


City search uses the same approved-provider public projection and does not broaden table grants. City is provider-declared and not verified geographic data; request eligibility continues to be checked using service and address PIN inside the database. Existing privacy, free-text and launch concerns remain open.


City corrections use scoped security-definer functions and a table with RLS enabled and no client table grants. Provider ownership and active approval are checked on submission; administrator status and provider eligibility are checked during a locked decision. Conflicting decisions and stale area values fail. City changes do not alter PIN, locality or service eligibility.


Confirmation resend uses the Supabase Auth signup resend API, a fixed application callback and an account-neutral response for success and ordinary client errors, including rate limits. It does not alter account role or provider approval. Hosted email delivery, redirect configuration, rate limits and other previously recorded launch controls remain unverified.
