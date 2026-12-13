import { expect, test } from "@playwright/test";

test("home and health are reachable", async ({ page, request }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Find the right help/ })).toBeVisible();
  const health = await request.get("/api/health");
  expect(health.status()).toBe(200);
  expect(await health.json()).toEqual({ status: "ok" });
  const unsupported = await request.post("/api/health");
  expect(unsupported.status()).toBe(405);
});
