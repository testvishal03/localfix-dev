# Codex prompt 01 — Initialize repository

Act as a senior engineer working on the greenfield LocalFix repository. Read AGENTS.md, LOCALFIX_MASTER_PLAN.md, docs/ROADMAP.md and all relevant specifications. Inspect current files, git status and dependencies. Confirm prerequisite milestone(s): 00. If prerequisites are incomplete, report the blocker and stop rather than silently implementing unrelated milestones.

## Objective and scope
Create Next.js App Router project in existing root without overwriting docs; choose supported Node and compatible stable versions from official docs; npm lockfile, strict TS, Tailwind, ESLint, Prettier, shadcn/ui, alias, Vitest, Playwright, health route, README, .env.example, .gitignore, scripts; no DB yet.

## Implementation method
Identify affected modules, contracts and tests before edits. Keep changes scoped, preserve user changes and update relevant docs. Apply server validation, authorization, RLS and transaction invariants where applicable. Use synthetic data. Do not expose secrets, provision paid resources, push, commit, deploy or make destructive changes without separate approval. Verify official documentation for version-sensitive setup. If a tool/credential is absent, document exact manual setup and mark dependent verification unrun; do not fake results.

## Acceptance criteria
App boots; health 200; lint/types/unit/build pass; document Playwright setup.

Run relevant existing lint, type-check, unit, integration, e2e and build scripts as applicable; for documentation-only tasks check links and consistency instead. Include negative and edge-case tests appropriate to this scope. Do not weaken tests or bypass security to make checks pass.

## Completion report
Report changed files, implementation decisions, exact commands and observed results, security checks, manual steps, blockers and recommended next prompt. Update docs/ROADMAP.md with evidence and accurate status. Stop after milestone 01; do not start another milestone automatically.
