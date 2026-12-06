# Deployment and operations

## Environments
Local: Node supported LTS, npm, optional Docker/Supabase CLI; synthetic seed. Staging: separate Supabase project and Vercel environment, test credentials only. Production: separate project, domain, HTTPS, least privilege, restricted admin; never share DB or secrets with previews. Product owner approves external accounts/cost and actual deployment.

## Configuration contract
`.env.example` placeholders for `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or documented compatible anon key), `SUPABASE_SERVICE_ROLE_KEY` only if justified server operation, `APP_BASE_URL`; optional future maps/payment/FCM keys added at relevant gate. Validate server env on startup; never expose secret via NEXT_PUBLIC. Set auth redirect allowlist per environment; no broad wildcard in production. Document key rotation and owner. Confirm actual provider dashboard labels and versions at implementation.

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
