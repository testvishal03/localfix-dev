import { defineConfig, devices } from "@playwright/test";

const appOrigin = process.env.APP_BASE_URL ?? "http://127.0.0.1:3000";
if (!["http://127.0.0.1:3000", "http://127.0.0.1:3001"].includes(appOrigin)) throw new Error("Browser tests require a local app origin");

export default defineConfig({
  testDir: "./tests/e2e",
  use: { baseURL: appOrigin },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
