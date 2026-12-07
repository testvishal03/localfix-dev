# LocalFix

Foundation for a local-services marketplace. See [master plan](LOCALFIX_MASTER_PLAN.md) and [roadmap](docs/ROADMAP.md) for scope and milestone order.

Use Node.js 26 LTS and npm. Run `npm ci`, then `npm run dev` and open http://localhost:3000. The minimal health endpoint is `/api/health`. On Windows PowerShell where script execution blocks npm.ps1, use `npm.cmd` in place of `npm`.

Run `npm run lint`, `npm run type-check`, `npm run test:unit`, and `npm run build`. Local database and browser authentication tests require the isolated Supabase stack and local-only configuration; see the [testing guide](docs/TESTING.md#milestone-04-local-authentication-tests). Browser installation requires network access.

`.env.example` contains placeholders; copy it to `.env.local` for local configuration. Do not commit local environment values. Supabase SSR authentication and version-controlled database migrations are implemented locally; hosted setup is not verified. See [environment setup](docs/DEPLOYMENT.md#supabase-development-setup).
