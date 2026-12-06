# LocalFix

Foundation for a local-services marketplace. See [master plan](LOCALFIX_MASTER_PLAN.md) and [roadmap](docs/ROADMAP.md) for scope and milestone order.

Use Node.js 26 LTS and npm. Run `npm ci`, then `npm run dev` and open http://localhost:3000. The minimal health endpoint is `/api/health`. On Windows PowerShell where script execution blocks npm.ps1, use `npm.cmd` in place of `npm`.

Run `npm run lint`, `npm run type-check`, `npm run test:unit`, and `npm run build`. To set up browser tests, run `npx playwright install chromium`, start `npm run dev -- --hostname 127.0.0.1` in a separate terminal, then run `npm run test:e2e`. Stop the server after the test. Browser installation requires network access. Integration tests and database setup belong to milestone 03 and are not present yet.

`.env.example` contains placeholders; copy it to `.env.local` only when needed. Do not commit local environment values. No Supabase connection, database or authentication is implemented in this milestone. See [environment setup](docs/DEPLOYMENT.md#supabase-development-setup-planning-only).
