# LocalFix

Foundation for a local-services marketplace. See [master plan](LOCALFIX_MASTER_PLAN.md) and [roadmap](docs/ROADMAP.md) for scope and milestone order.

Use Node.js 26 LTS and npm. On Windows PowerShell where script execution blocks npm.ps1, use `npm.cmd` in place of `npm`.

For local development, start Docker Desktop, run `npm ci` and `npx --yes supabase@3.5.0 start` from the project folder, and configure `.env.local` with the **local** Supabase URL and publishable (or anon) key from the CLI output. Set `APP_BASE_URL` to the exact address you will use, such as `http://localhost:3000`. Then run `npm run dev` and open that address. The minimal health endpoint is `/api/health`. CLI output contains local keys; keep it private. Do not reset the database without separate approval.

Local Supabase and the hosted `localfix-dev` project have separate databases and user accounts. The application migrations have been tested locally; do not assume they exist in a hosted project, or apply them there without authorization. To test signup locally, register a new account and open the confirmation email in the local inbox at http://127.0.0.1:54324. If the app was already running when `.env.local` changed, restart it so all processes use the same configuration.

Run `npm run lint`, `npm run type-check`, `npm run test:unit`, and `npm run build`. Local database and browser authentication tests require the isolated Supabase stack and local-only configuration; see the [testing guide](docs/TESTING.md#milestone-04-local-authentication-tests). Browser installation requires network access.

`.env.example` contains placeholders; copy it to `.env.local` for local configuration. Do not commit local environment values. Supabase SSR authentication and version-controlled database migrations are implemented locally; hosted setup is not verified. See [environment setup](docs/DEPLOYMENT.md#supabase-development-setup).
