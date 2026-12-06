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

## Supabase development setup (planning only)

The owner reports creating `localfix-dev`; its settings and connectivity have not been inspected. After milestone 00 approval and when foundation requires configuration:

1. In the development project's Connect dialog, obtain its Project URL and publishable key. Copy `.env.example` to `.env.local` locally and replace only its placeholders. Do not paste values into chat, logs or repository files. `.env.local` is ignored by the existing `.gitignore`. A publishable key is intended for client use, not an authorization boundary; enforce grants, RLS and server authorization. Do not use secret or service-role keys for ordinary client access. [Supabase Next.js quickstart](https://supabase.com/docs/guides/getting-started/quickstarts/nextjs), [API key guidance](https://supabase.com/docs/guides/api/api-keys).
2. Review Auth > URL Configuration in `localfix-dev`: the Site URL is the default when no redirect is supplied; for local development use the actual local origin (normally `http://localhost:3000`). Once milestone 04 defines callback and recovery routes, allowlist their exact local URLs and align `redirectTo` and email templates. Do not invent callback paths now. Use separate environment-specific URLs for staging/production and avoid broad production wildcards. No dashboard setting has been verified or changed. [Redirect URL guidance](https://supabase.com/docs/guides/auth/redirect-urls).
3. At milestone 04, follow the then-current [Next.js SSR client guidance](https://supabase.com/docs/guides/auth/server-side/creating-a-client?framework=nextjs&package-manager=npm): cookie-based browser/server clients and the version-appropriate token-refresh proxy or middleware; verify identity server-side. No auth implementation exists yet.
4. At milestone 03, create reviewed, version-controlled SQL migrations under `supabase/migrations`, initially tested against an isolated local database with synthetic data. Enable RLS and appropriate deny-by-default policies on every application table, including tables created with SQL; test anonymous, cross-user and role-escalation cases, grants and views. Never allow signup metadata or profile writes to grant admin; only a trusted, controlled operator may assign it. Secret/service-role access can bypass RLS and must remain server-only if ever justified. Do not apply migrations to `localfix-dev` without the relevant milestone and authorization. [Database migrations](https://supabase.com/docs/guides/deployment/database-migrations), [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security).

Staging and production must remain separate; creation of `localfix-dev` does not verify either environment or authorize deployment.

## Foundation tooling evidence - 2026-12-06

Node 26.13.0 LTS and npm 12.0.2 were used locally. Direct versions are pinned in `package.json` and the npm lockfile; see the [Next.js installation](https://nextjs.org/docs/app/getting-started/installation), [Node LTS release](https://nodejs.org/en/blog/release/v26.13.0/), [Tailwind Next.js guide](https://tailwindcss.com/docs/installation/framework-guides/nextjs), [shadcn Next.js setup](https://ui.shadcn.com/docs/installation/next), and [Playwright installation](https://playwright.dev/docs/intro). The Next.js 16.5.0 ESLint plugin tree requires ESLint 9 peers; 9.39.5 is reported unsupported by npm, so replace it when a compatible supported configuration is available. Playwright requires a separately started local server on this Windows host. Configuration validation and Supabase setup remain for the relevant integration milestone; foundation does not read or require Supabase configuration.
