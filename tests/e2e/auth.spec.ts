import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page, type APIRequestContext } from "@playwright/test";

const localUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const localKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
function assertLocal() {
  if (localUrl !== "http://127.0.0.1:54321" || !localKey || !["http://127.0.0.1:3000", "http://127.0.0.1:3001"].includes(process.env.APP_BASE_URL ?? "")) throw new Error("Auth tests require the explicitly configured isolated local Supabase stack and local app");
}
async function followMail(page: Page, request: APIRequestContext, email: string, subject: RegExp) {
  let messageId = "";
  await expect.poll(async () => {
    const response = await request.get(`http://127.0.0.1:54324/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`);
    if (!response.ok()) return false;
    const data = await response.json();
    const message = (data.messages ?? []).find((m: { Subject: string; ID: string }) => subject.test(m.Subject));
    messageId = message?.ID ?? "";
    return Boolean(messageId);
  }, { timeout: 30000, message: "A matching local test email should arrive" }).toBe(true);
  const detail = await request.get(`http://127.0.0.1:54324/api/v1/message/${encodeURIComponent(messageId)}`);
  expect(detail.ok()).toBe(true);
  const body = await detail.json();
  const match = String(body.HTML ?? "").match(/href=["']([^"']+)["']/i);
  if (!match) throw new Error("Local test email did not contain a link");
  const link = new URL(match[1].replaceAll("&amp;", "&"));
  if (link.protocol !== "http:" || link.hostname !== "127.0.0.1" || link.port !== "54321") throw new Error("Local email link target is invalid");
  await page.evaluate((href) => { const a=document.createElement("a"); a.href=href; document.body.appendChild(a); a.click(); }, link.toString());
}

test("confirmed customer journey, authorization, concurrency and recovery", async ({ page, request }) => {
  assertLocal();
  const email = `localfix-${randomUUID()}@example.com`;
  const password = "Synthetic-test-Password-847";
  await page.goto("/sign-up");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("status")).toContainText("check your email");
  await page.goto("/sign-in");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.locator("#auth-message")).toContainText("Unable to sign in");
  await followMail(page, request, email, /confirm/i);
  await expect(page).toHaveURL(/\/onboarding$/, { timeout: 30000 });
  await page.getByLabel("Display name").fill("Synthetic Customer");
  await page.getByLabel("Account type").selectOption("customer");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page).toHaveURL(/\/customer$/);
  for (const width of [360, 768, 1440]) { await page.setViewportSize({ width, height: 900 }); await expect(page.getByRole("navigation", { name: "Your home navigation" })).toBeVisible(); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true); }
  await page.setViewportSize({ width: 1280, height: 900 });
  const profile = await page.request.get("/api/v1/me");
  expect(profile.status()).toBe(200);
  expect((await profile.json()).data.role).toBe("customer");
  const updated = await page.request.patch("/api/v1/me", { headers: { Origin: process.env.APP_BASE_URL! }, data: { displayName: "Updated Customer" } });
  expect(updated.status()).toBe(200);
  expect((await updated.json()).data.displayName).toBe("Updated Customer");
  const invalid = await page.request.patch("/api/v1/me", { headers: { Origin: process.env.APP_BASE_URL! }, data: { displayName: "X", role: "admin" } });
  expect(invalid.status()).toBe(422);
  const tooLarge = await page.request.patch("/api/v1/me", { headers: { Origin: process.env.APP_BASE_URL! }, data: { displayName: "x".repeat(5000) } });
  expect(tooLarge.status()).toBe(413);
  const forgedOrigin = await page.request.patch("/api/v1/me", { headers: { Origin: "http://evil.invalid" }, data: { displayName: "X" } });
  expect(forgedOrigin.status()).toBe(403);
  await page.goto("/provider"); await expect(page).toHaveURL(/\/access-denied$/);
  await page.goto("/admin"); await expect(page).toHaveURL(/\/access-denied$/);
  const client = createClient(localUrl!, localKey!, { auth: { persistSession: false, autoRefreshToken: false } });
  const login = await client.auth.signInWithPassword({ email, password }); expect(login.error).toBeNull();
  const results = await Promise.all([client.rpc("provision_own_profile", { requested_role: "customer", requested_name: "One" }), client.rpc("provision_own_profile", { requested_role: "customer", requested_name: "Two" })]);
  expect(results.every(result => !result.error && result.data === "customer")).toBe(true);
  const escalation = await client.rpc("provision_own_profile", { requested_role: "admin", requested_name: "Bad" }); expect(escalation.error).not.toBeNull();
  await client.auth.signOut({ scope: "local" });
  await page.goto("/customer"); await page.getByLabel("Account menu").click(); await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/sign-in/);
  await page.goto("/customer"); await expect(page).toHaveURL(/\/sign-in/);
  expect((await page.request.get("/api/v1/me")).status()).toBe(401);
  await page.goto("/recover"); await page.getByLabel("Email address").fill(email); await page.getByRole("button", { name: "Send recovery link" }).click();
  await expect(page.getByRole("status")).toContainText("If an account exists");
  await followMail(page, request, email, /reset/i);
  await expect(page).toHaveURL(/\/reset-password$/, { timeout: 30000 });
  await page.getByLabel("Password").fill("Synthetic-test-New-Password-927");
  await page.getByRole("button", { name: "Update password" }).click();
  await expect(page).toHaveURL(/\/sign-in/);
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password").fill("Synthetic-test-New-Password-927");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/customer$/);
  await page.getByLabel("Account menu").click(); await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/sign-in/);
  await page.goto("/sign-up");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("status")).toContainText("If this address can be registered");
});


test("provider onboarding is unverified and role protected; forged session is rejected", async ({ page, request }) => {
  assertLocal();
  const email = `localfix-${randomUUID()}@example.com`;
  const password = "Synthetic-test-Password-583";
  await page.goto("/sign-up");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("status")).toContainText("check your email");
  await followMail(page, request, email, /confirm/i);
  await expect(page).toHaveURL(/\/onboarding$/, { timeout: 30000 });
  await page.getByLabel("Display name").fill("Synthetic Provider");
  await page.getByLabel("Account type").selectOption("provider");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page).toHaveURL(/\/provider$/);
  for (const width of [360, 768, 1440]) { await page.setViewportSize({ width, height: 900 }); await expect(page.getByRole("navigation", { name: "Your business navigation" })).toBeVisible(); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true); }
  await page.setViewportSize({ width: 1280, height: 900 });
  expect((await (await page.request.get("/api/v1/me")).json()).data.role).toBe("provider");
  await page.goto("/customer"); await expect(page).toHaveURL(/\/access-denied$/);
  await page.goto("/admin"); await expect(page).toHaveURL(/\/access-denied$/);
  const authCookies = (await page.context().cookies()).filter(c => /^sb-.*-auth-token(?:\.\d+)?$/.test(c.name)).sort((a,b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  expect(authCookies.length > 0).toBe(true);
  const encoded = authCookies.map(c => c.value).join("");
  if (!encoded.startsWith("base64-")) throw new Error("Unexpected local session cookie encoding");
  const session = JSON.parse(Buffer.from(encoded.slice(7), "base64url").toString("utf8"));
  const previousRefresh = session.refresh_token;
  session.expires_at = Math.floor(Date.now() / 1000) - 10;
  const expiredCookie = `base64-${Buffer.from(JSON.stringify(session)).toString("base64url")}`;
  let offset = 0;
  for (let i = 0; i < authCookies.length; i++) {
    const cookie = authCookies[i];
    const length = i === authCookies.length - 1 ? expiredCookie.length - offset : cookie.value.length;
    await page.context().addCookies([{ name: cookie.name, value: expiredCookie.slice(offset, offset + length), url: process.env.APP_BASE_URL!, sameSite: "Lax" }]);
    offset += length;
  }
  await page.goto("/provider"); await expect(page).toHaveURL(/\/provider$/);
  const refreshed = (await page.context().cookies()).filter(c => /^sb-.*-auth-token(?:\.\d+)?$/.test(c.name)).sort((a,b) => a.name.localeCompare(b.name, undefined, { numeric: true })).map(c => c.value).join("");
  if (!refreshed.startsWith("base64-")) throw new Error("Refreshed session cookie unavailable");
  const refreshedSession = JSON.parse(Buffer.from(refreshed.slice(7), "base64url").toString("utf8"));
  expect(Boolean(refreshedSession.refresh_token && refreshedSession.refresh_token !== previousRefresh)).toBe(true);
  for (const cookie of authCookies) await page.context().clearCookies({ name: cookie.name });
  await page.context().addCookies([{ name: authCookies[0].name, value: "forged", url: process.env.APP_BASE_URL! }]);
  await page.goto("/provider"); await expect(page).toHaveURL(/\/sign-in/);
});


test("operator-provisioned admin is authorized and suspended accounts are denied", async ({ page, request }) => {
  assertLocal();
  const email = `localfix-${randomUUID()}@example.com`;
  const password = "Synthetic-test-Password-664";
  await page.goto("/sign-up");
  await page.getByLabel("Email address").fill(email); await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("status")).toContainText("check your email");
  await followMail(page, request, email, /confirm/i);
  await expect(page).toHaveURL(/\/onboarding$/, { timeout: 30000 });
  await page.getByLabel("Display name").fill("Synthetic Administrator"); await page.getByLabel("Account type").selectOption("customer");
  await page.getByRole("button", { name: "Continue" }).click(); await expect(page).toHaveURL(/\/customer$/);
  const client = createClient(localUrl!, localKey!, { auth: { persistSession: false, autoRefreshToken: false } });
  const login = await client.auth.signInWithPassword({ email, password });
  if (login.error || !login.data.user || !/^[0-9a-f-]{36}$/.test(login.data.user.id)) throw new Error("Synthetic user setup failed");
  const id = login.data.user.id;
  // Trusted local database operator setup; the UUID is validated and the target is a fixed local test container.
  const sql = (statement: string) => execFileSync("docker", ["exec", "supabase_db_LocalFix", "psql", "-U", "postgres", "-d", "postgres", "-v", "ON_ERROR_STOP=1", "-c", statement], { stdio: "ignore" });
  sql(`update public.profiles set role='admin' where id='${id}'`);
  await page.goto("/admin"); await expect(page).toHaveURL(/\/admin$/);
  for (const width of [360, 768, 1440]) { await page.setViewportSize({ width, height: 900 }); await expect(page.getByRole("navigation", { name: "Administration navigation" })).toBeVisible(); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true); }
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/customer"); await expect(page).toHaveURL(/\/access-denied$/);
  sql(`update public.profiles set account_status='suspended' where id='${id}'`);
  await page.goto("/admin"); await expect(page).toHaveURL(/\/access-denied$/);
  expect((await page.request.get("/api/v1/me")).status()).toBe(401);
  await client.auth.signOut({ scope: "local" });
});


test("unauthenticated and invalid callback requests fail closed", async ({ page }) => {
  assertLocal();
  await page.goto("/admin"); await expect(page).toHaveURL(/\/sign-in$/);
  expect((await page.request.get("/api/v1/me")).status()).toBe(401);
  await page.goto("/reset-password"); await expect(page).toHaveURL(/\/recover$/);
  await page.goto("/auth/callback?code=invalid&next=https%3A%2F%2Fevil.invalid");
  await expect(page).toHaveURL(/\/sign-in\?notice=invalid-link$/);
  await expect(page.getByRole("status")).toContainText("invalid or expired");
});


test("concurrent customer and provider onboarding chooses exactly one role", async ({ page, request }) => {
  assertLocal();
  const email = `localfix-${randomUUID()}@example.com`;
  const password = "Synthetic-test-Password-384";
  await page.goto("/sign-up"); await page.getByLabel("Email address").fill(email); await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("status")).toContainText("check your email");
  await followMail(page, request, email, /confirm/i); await expect(page).toHaveURL(/\/onboarding$/, { timeout: 30000 });
  const client = createClient(localUrl!, localKey!, { auth: { persistSession: false, autoRefreshToken: false } });
  const login = await client.auth.signInWithPassword({ email, password }); expect(login.error).toBeNull();
  const outcomes = await Promise.all([
    client.rpc("provision_own_profile", { requested_role: "customer", requested_name: "Race Customer" }),
    client.rpc("provision_own_profile", { requested_role: "provider", requested_name: "Race Provider" }),
  ]);
  const successes = outcomes.filter(result => !result.error);
  const failures = outcomes.filter(result => result.error);
  expect(successes).toHaveLength(1); expect(failures).toHaveLength(1);
  const profile = await client.from("profiles").select("role").single();
  expect(profile.error).toBeNull(); expect(profile.data?.role).toBe(successes[0].data);
  expect(["customer", "provider"]).toContain(profile.data?.role);
  await client.auth.signOut({ scope: "local" });
});


test("confirmation resend gives a generic response",async({page})=>{
  assertLocal(); await page.goto("/resend-confirmation"); await page.getByLabel("Email address").fill(`missing-${randomUUID()}@example.test`); await page.getByRole("button",{name:"Send confirmation link"}).click(); await expect(page.getByRole("status")).toContainText("If this address needs confirmation");
});


test("a resent local confirmation link completes sign-up in the same browser",async({page,request})=>{
  assertLocal();const email=`localfix-${randomUUID()}@example.com`;await page.goto("/sign-up");await page.getByLabel("Email address").fill(email);await page.getByLabel("Password").fill("Synthetic-resend-Password-482");await page.getByRole("button",{name:"Create account"}).click();await expect(page.getByRole("status")).toContainText("check your email");
  await expect.poll(async()=>{const r=await request.get(`http://127.0.0.1:54324/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`);return (await r.json()).messages?.length??0},{timeout:30000}).toBeGreaterThanOrEqual(1);
  if(!/^localfix-[0-9a-f-]{36}@example\.com$/.test(email))throw new Error("Invalid synthetic email");
  execFileSync("docker",["exec","supabase_db_LocalFix","psql","-U","postgres","-d","postgres","-v","ON_ERROR_STOP=1","-c",`update auth.users set confirmation_sent_at=now()-interval '5 minutes' where email='${email}'`],{stdio:"ignore"});
  await page.goto("/resend-confirmation");await page.getByLabel("Email address").fill(email);await page.getByRole("button",{name:"Send confirmation link"}).click();await expect(page.getByRole("status")).toContainText("If this address needs confirmation");
  await expect.poll(async()=>{const r=await request.get(`http://127.0.0.1:54324/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`);return (await r.json()).messages?.length??0},{timeout:30000}).toBeGreaterThanOrEqual(2);
  await followMail(page,request,email,/confirm/i);await expect(page).toHaveURL(/\/onboarding$/,{timeout:30000});
});
