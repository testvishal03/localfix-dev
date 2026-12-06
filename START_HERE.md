# Start here — LocalFix greenfield package

This ZIP contains planning files and prompts only, not executable application code. Extract the contents into your new LocalFix folder (the ZIP contains files at its root). Do not merge into an old project.

Windows PowerShell example, after downloading the ZIP:

```powershell
New-Item -ItemType Directory -Path LocalFix
Expand-Archive -Path "$HOME\Downloads\LocalFix_Planning_Package.zip" -DestinationPath LocalFix
Set-Location LocalFix
git init
code .
```

Adjust the ZIP path if needed. Install Git, VS Code, supported Node LTS and Codex extension/app as needed; Docker is needed for local Supabase later. Open the folder in Codex and sign in. Read LOCALFIX_MASTER_PLAN.md, then send: `Read AGENTS.md and execute prompts/00_PROJECT_PLANNING.md only. Report decisions and blockers; do not write application code.` Review the result and approve scope explicitly. Then send `Execute prompts/01_PROJECT_FOUNDATION.md only, following AGENTS.md.` Repeat in ROADMAP order. Review actual test evidence and diffs, then commit manually if satisfied. Never paste live secrets into prompts. Optional milestones require separate approval. No external accounts created, code generated, or deployment performed by this package.
