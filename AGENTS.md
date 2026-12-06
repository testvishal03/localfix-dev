# LocalFix repository instructions

Read LOCALFIX_MASTER_PLAN.md and relevant docs before changes. ROADMAP.md controls sequence; DECISIONS.md records architecture changes. If documents conflict, report the conflict and resolve explicitly before implementation. Do not infer approval for scope expansion.

## Workflow
1. Inspect repository, git status, existing scripts, lockfile and relevant docs; do not overwrite unrelated user changes.
2. State milestone scope, dependencies, risks and concise plan. Implement only that milestone.
3. Follow existing conventions; use strict TypeScript, domain modules, validated inputs and server authorization. Keep UI separate from business rules. Use migrations, never ad-hoc production SQL. Do not weaken RLS or tests to pass builds.
4. Add positive, negative, permission and concurrency tests where applicable. Run relevant scripts; record exact command, result and any unrun tests with reasons. Never invent output.
5. Update docs and roadmap with evidence. Report files, decisions, manual steps, blockers and next milestone. Stop. Do not commit, push, deploy, provision paid services or perform destructive operations unless separately approved.

## Security and data
Never read, print or commit real secrets unnecessarily. Use .env.example placeholders; keep privileged keys server-only. Deny by default; do not trust client role, price, ownership or status. Validate on server and enforce database constraints/RLS. Use transactions for multi-row changes. Avoid logging PII. Use synthetic test data, separate environments and least privilege. Do not collect identity documents in MVP; verification via manual review metadata only. External integrations behind adapters, no live payment calls in tests.

## Quality
Accessible mobile-first UI, keyboard navigation, loading/empty/error states, no fake trust badges, no unlicensed assets. Pin compatible dependencies with one package manager and commit lockfile when user approves. Prefer simple solutions. Keep generated artifacts and local env files out of git. Document changes to API/database/architecture alongside code.

## Completion format
Milestone | summary | changed files | test commands/results | security checks | manual verification | blockers | next prompt. A blocked milestone stays blocked. Never report deployment or integration success without evidence.
