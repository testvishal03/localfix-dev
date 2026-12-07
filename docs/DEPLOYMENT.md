# Deployment and operations

## Environments
Local: Node supported LTS, npm, optional Docker/Supabase CLI; synthetic seed. Staging: separate Supabase project and Vercel environment, test credentials only. Production: separate project, domain, HTTPS, least privilege, restricted admin; never share DB or secrets with previews. Product owner approves external accounts/cost and actual deployment.

## Configuration contract
`.env.example` contains placeholders for `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and `APP_BASE_URL`; add a server-only privileged key only if a later operation explicitly justifies it; optional future maps/payment/FCM keys added at relevant gate. Validate server env on startup; never expose secret via NEXT_PUBLIC. Set auth redirect allowlist per environment; no broad wildcard in production. Document key rotation and owner. Confirm actual provider dashboard labels and versions at implementation.

## Release workflow
Feature branch → PR review → CI lint/types/unit/integration/e2e/build → staging migration and deploy → smoke/UAT → approved production DB migration → approved web deploy → smoke and monitor. Migrations backward compatible where feasible (expand/contract); backup before risky changes; dry run on isolated restored DB. No destructive changes without separate approval. Use provider-supported deployment flow; verify build outputs and actual URL before claiming release.

## Launch checklist
- Domains/HTTPS, auth redirects, verified admin MFA, environment isolation.
- RLS and negative permission tests, concurrency tests, secret scan, dependency review.
- Backup schedule and actual restore drill; proposed RPO 24h / RTO 4h subject to selected plan validation.
- Monitoring for error rate, latency, auth failures, booking conflicts; no PII in logs; alert owner assigned.
- Terms/privacy/support, provider review, cancellation/dispute process, accessibility/UAT approval.
- Costs and quotas checked in provider dashboards; set available budgets/alerts. No claim free tiers meet production needs.

## Rollback / runbook
If smoke fails or severe incident occurs, stop rollout, disable affected feature, roll back web deployment to last compatible version; do not blindly reverse migrations. Restore DB only after assessing data loss, with owner approval. Prefer forward fix for schema changes. Record incident and verify recovery. Daily pilot review: failed bookings, complaints, provider availability, error logs. Weekly: backups, dependency updates, costs and funnel metrics. No real accounts or infrastructure created by this package.

## Supabase development setup

The owner reports creating `localfix-dev`; its settings and connectivity have not been inspected. After milestone 00 approval and when foundation requires configuration:

1. In the development project's Connect dialog, obtain its Project URL and publishable key. Copy `.env.example` to `.env.local` locally and replace only its placeholders. Do not paste values into chat, logs or repository files. `.env.local` is ignored by the existing `.gitignore`. A publishable key is intended for client use, not an authorization boundary; enforce grants, RLS and server authorization. Do not use secret or service-role keys for ordinary client access. [Supabase Next.js quickstart](https://supabase.com/docs/guides/getting-started/quickstarts/nextjs), [API key guidance](https://supabase.com/docs/guides/api/api-keys).
2. In each project's Auth URL configuration, set the correct environment-specific Site URL and allowlist the exact `<origin>/auth/callback` and `<origin>/auth/callback?next=recovery` redirect URLs; align email templates with the PKCE callback and enable email confirmation. The local config includes localhost and 127.0.0.1 variants. Verify redirects and real email delivery in that environment; no hosted setting has been verified or changed. Avoid broad production wildcards. [Redirect URL guidance](https://supabase.com/docs/guides/auth/redirect-urls).
3. The implementation follows [Next.js SSR client guidance](https://supabase.com/docs/guides/auth/server-side/creating-a-client?framework=nextjs&package-manager=npm), with browser/server clients and a Next.js proxy. Set `APP_BASE_URL` to the exact application origin, use HTTPS outside loopback, and configure only the public URL and publishable key in browser-visible variables. Email confirmation must remain enabled; auto-confirm is not an equivalent production configuration.
4. Reviewed SQL migrations live under `supabase/migrations`. Apply and test locally with synthetic data first. Every application table has RLS and direct client writes remain denied except narrowly controlled functions. Admin assignment uses the trusted-operator procedure below; hosted controls remain unverified. Never use signup metadata or public profile writes to grant admin. Do not apply migrations to `localfix-dev` without authorization. [Database migrations](https://supabase.com/docs/guides/deployment/database-migrations), [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security).

Staging and production must remain separate; creation of `localfix-dev` does not verify either environment or authorize deployment.

## Foundation tooling evidence - 2026-12-06

Node 26.13.0 LTS and npm 12.0.2 were used locally. Direct versions are pinned in `package.json` and the npm lockfile. The Next.js 16.5.0 ESLint plugin tree requires ESLint 9 peers; 9.39.5 is reported unsupported by npm, so replace it when a compatible supported configuration is available. Playwright requires a separately started local server on this Windows host. Authentication validates the public Supabase settings and application origin; see the testing guide for the local-only browser suite.

## Milestone 03 local database procedure

Install Docker Desktop and start its engine. From this repository use `npx --yes supabase@3.5.0 db start` to start the isolated local database and apply local migrations/seed, and `npx --yes supabase@3.5.0 test db` for the pgTAP tests. Local CLI output may contain development credentials; do not paste it into tickets or logs. Before any reset, verify the target is the isolated local project and obtain the separate approval required by repository instructions: `npx --yes supabase@3.5.0 db reset --local` destroys that local database and reapplies migrations and seed. Never use `--linked`, `--remote` or a production DB URL for this procedure. Check Docker resources and the actual project PostgreSQL major version before using a remote environment; local config currently specifies 17. Do not apply anything to `localfix-dev` without separate authorization. See [Supabase CLI reset documentation](https://supabase.com/docs/reference/cli/supabase-db-reset) and [database testing guidance](https://supabase.com/docs/guides/local-development/cli/testing-and-linting).

The owner approved one isolated local reset for Milestone 03. The local target was confirmed as `supabase_db_LocalFix` and `127.0.0.1:54322`; reset, seed, 21 pgTAP checks and database lint succeeded. This approval does not cover remote resets or future destructive operations.

## Administrator provisioning procedure

Public registration cannot create administrators. For a separately approved environment, a trusted database operator first verifies the intended person's confirmed, active customer account and obtains its UUID through an authorized private channel. Using a uniquely identifiable, least-privilege operator database identity and an approved change record, the operator executes `select public.operator_provision_admin('<account-uuid>', '<change-reference>');` on the intended database. The function validates the target, promotes it once and atomically records the target, reason and database session user in the audit table. Never use shared database identities for accountable production provisioning; the target is the audit actor only because the bootstrap operator need not be an application user. Verify the audit entry using restricted operator access. Protect this procedure with independent approval, MFA, access review and an incident/revocation process before any hosted use. The function is not executable by anonymous or authenticated API roles. No hosted administrator has been provisioned or tested.
