import { expect, test } from "@playwright/test";

for (const width of [360, 768, 1440]) {
  test(`routes render without overflow or console errors at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
    for (const route of ["/", "/services", "/customer", "/provider", "/admin", "/sign-in", "/sign-up"] ) {
      const response = await page.goto(route);
      expect(response?.status(), route).toBe(200);
      await expect(page.locator('main[aria-busy="true"]')).toHaveCount(0);
      await expect(page.locator("main")).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), route).toBe(true);
    }
    expect(errors).toEqual([]);
    const missing = await page.goto("/missing-page");
    expect(missing?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: /back on track/i })).toBeVisible();
  });
}

test("filters public profiles and clears empty state", async ({ page }) => {
  await page.goto("/services");
  await page.getByLabel("Keyword").fill("no-such-synthetic-discovery-zzzz");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByRole("heading", { name: "No professionals match" })).toBeVisible();
  await page.getByRole("link", { name: "Clear filters" }).click();
  await expect(page.getByLabel("Keyword")).toHaveValue("");
  await page.getByLabel("Service", { exact: true }).selectOption({ label: "Plumbing repair" });
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page).toHaveURL(/service=plumbing-repair/);
});

test("keyboard navigation, mobile menu and theme control work", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByText("Skip to content")).toBeFocused();
  await page.getByLabel("Open navigation").focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("navigation", { name: "Mobile navigation" }).getByRole("link", { name: "Explore services" })).toBeVisible();
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: "Switch to light theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});


test("home search carries the customer?s service and locality to discovery", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("What do you need help with?").fill("repair");
  await page.getByLabel("Your locality").fill("Kothrud");
  await page.getByRole("button", { name: "Find professionals" }).click();
  await expect(page).toHaveURL(/q=repair/);
  await expect(page.getByLabel("Locality")).toHaveValue("Kothrud");
});
