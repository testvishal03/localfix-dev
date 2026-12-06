# Codex prompt 18 — Optional location enhancement

Act as a senior engineer working on the greenfield LocalFix repository. Read AGENTS.md, LOCALFIX_MASTER_PLAN.md, docs/ROADMAP.md and all relevant specifications. Inspect current files, git status and dependencies. Confirm prerequisite milestone(s): 17. If prerequisites are incomplete, report the blocker and stop rather than silently implementing unrelated milestones.

## Objective and scope
After explicit scope/cost approval, evaluate maps/geocoding adapter, consent, restricted keys, quota, approximate public location and fallback; update ADR.

## Implementation method
Identify affected modules, contracts and tests before edits. Keep changes scoped, preserve user changes and update relevant docs. Apply server validation, authorization, RLS and transaction invariants where applicable. Use synthetic data. Do not expose secrets, provision paid resources, push, commit, deploy or make destructive changes without separate approval. Verify official documentation for version-sensitive setup. If a tool/credential is absent, document exact manual setup and mark dependent verification unrun; do not fake results.

## Acceptance criteria
Sandbox/mock boundary tests and actual verification if credentials available; no exact public location.

Run relevant existing lint, type-check, unit, integration, e2e and build scripts as applicable; for documentation-only tasks check links and consistency instead. Include negative and edge-case tests appropriate to this scope. Do not weaken tests or bypass security to make checks pass.

## Completion report
Report changed files, implementation decisions, exact commands and observed results, security checks, manual steps, blockers and recommended next prompt. Update docs/ROADMAP.md with evidence and accurate status. Stop after milestone 18; do not start another milestone automatically.
