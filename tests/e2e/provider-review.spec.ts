import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { createClient } from "@supabase/supabase-js";
import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
const url=process.env.NEXT_PUBLIC_SUPABASE_URL; const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const password="Synthetic-provider-Password-735";
async function register(page: Page, request: APIRequestContext, role: "customer"|"provider", name: string) {
  const email=`localfix-${randomUUID()}@example.com`;
  await page.goto("/sign-up"); await page.getByLabel("Email address").fill(email); await page.getByLabel("Password").fill(password); await page.getByRole("button",{name:"Create account"}).click(); await expect(page.getByRole("status")).toContainText("check your email");
  let id=""; await expect.poll(async()=>{const response=await request.get(`http://127.0.0.1:54324/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`); const data=await response.json(); id=data.messages?.[0]?.ID ?? ""; return !!id;},{timeout:30000}).toBe(true);
  const message=await (await request.get(`http://127.0.0.1:54324/api/v1/message/${encodeURIComponent(id)}`)).json(); const match=String(message.HTML).match(/href=["']([^"']+)["']/i); if (!match) throw new Error("Missing local confirmation link");
  const link=new URL(match[1].replaceAll("&amp;","&")); if (link.protocol!=="http:" || link.hostname!=="127.0.0.1" || link.port!=="54321") throw new Error("Unsafe email link");
  await page.evaluate(href=>{const a=document.createElement("a"); a.href=href; document.body.appendChild(a); a.click();},link.toString()); await expect(page).toHaveURL(/\/onboarding$/, {timeout:30000});
  await page.getByLabel("Display name").fill(name); await page.getByLabel("Account type").selectOption(role); await page.getByRole("button",{name:"Continue"}).click(); await expect(page).toHaveURL(new RegExp(`/${role}$`)); return email;
}
test("provider review correction, conflicting decisions, suspension and role isolation",async({browser,request})=>{
  test.setTimeout(120000);
  if (url!=="http://127.0.0.1:54321" || !key || !["http://127.0.0.1:3000","http://127.0.0.1:3001"].includes(process.env.APP_BASE_URL ?? "")) throw new Error("Requires isolated local stack");
  const providerContext=await browser.newContext(); const adminContext=await browser.newContext(); const provider=await providerContext.newPage(); const admin=await adminContext.newPage();
  const suffix=randomUUID().slice(0,8); const name=`Synthetic Professional ${suffix}`;
  await register(provider,request,"provider",name);
  await provider.getByLabel("Professional introduction").fill("Synthetic electrical services"); await provider.getByLabel("Years of experience").fill("4"); await provider.getByLabel("Typical availability").fill("Weekdays"); await provider.getByLabel("Electrical repair").check(); await provider.getByLabel("Service areas, one per line: pincode, locality").fill("411001, Synthetic area"); await provider.getByRole("button",{name:"Save profile"}).click(); await expect(provider.getByRole("status")).toContainText("Profile saved");
  await provider.getByRole("button",{name:"Submit for review"}).click(); await expect(provider.getByText("Review status:")).toContainText("submitted");
  expect((await provider.request.get("/api/v1/admin/providers")).status()).toBe(403);
  const adminEmail=await register(admin,request,"customer",`Synthetic Admin ${suffix}`);
  const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}}); const login=await client.auth.signInWithPassword({email:adminEmail,password}); if (login.error || !login.data.user || !/^[0-9a-f-]{36}$/.test(login.data.user.id)) throw new Error("Synthetic admin setup failed");
  execFileSync("docker",["exec","supabase_db_LocalFix","psql","-U","postgres","-d","postgres","-v","ON_ERROR_STOP=1","-c",`select public.operator_provision_admin('${login.data.user.id}','Synthetic test provisioning')`],{stdio:"ignore"});
  await admin.goto("/admin"); const card=admin.locator("section.profile-card").filter({hasText:name}); await expect(card).toBeVisible();
  await card.getByLabel("Review reason").fill("Please clarify availability"); await card.getByLabel("Decision").selectOption("needs_correction"); await card.getByRole("button",{name:"Record decision"}).click(); await expect(card.getByText("needs correction")).toBeVisible();
  await provider.reload(); await expect(provider.getByText("Review feedback:")).toContainText("Please clarify"); await provider.getByLabel("Typical availability").fill("Monday to Friday"); await provider.getByRole("button",{name:"Save profile"}).click(); await expect(provider.getByRole("status")).toContainText("Profile saved"); await provider.getByRole("button",{name:"Submit for review"}).click(); await expect(provider.getByText("Review status:")).toContainText("submitted");
  const queue=await admin.request.get("/api/v1/admin/providers"); expect(queue.status()).toBe(200); const item=(await queue.json()).data.find((p:{name:string})=>p.name===name); expect(item).toBeTruthy();
  const origin={Origin:process.env.APP_BASE_URL!}; const calls=await Promise.all(["approved","rejected"].map(decision=>admin.request.post("/api/v1/admin/providers",{headers:origin,data:{providerId:item.id,expectedStatus:"submitted",decision,reason:"Synthetic concurrent review"}}))); expect(calls.map(r=>r.status()).sort()).toEqual([200,409]);
  const current=(await (await admin.request.get("/api/v1/admin/providers")).json()).data.find((p:{id:string})=>p.id===item.id);
  if (current.status==="rejected") { await provider.reload(); await provider.getByRole("button",{name:"Submit for review"}).click(); await expect(provider.getByText("Review status:")).toContainText("submitted"); expect((await admin.request.post("/api/v1/admin/providers",{headers:origin,data:{providerId:item.id,expectedStatus:"submitted",decision:"approved",reason:"Approved after correction"}})).status()).toBe(200); }
  const publicPage=await browser.newPage(); await publicPage.goto(`/providers/${item.id}`); await expect(publicPage.getByRole("heading",{name,exact:true})).toBeVisible(); await publicPage.goto(`/services?q=${encodeURIComponent(name)}`); await expect(publicPage.getByRole("heading",{name,exact:true})).toBeVisible();
  expect((await admin.request.post("/api/v1/admin/providers",{headers:origin,data:{providerId:item.id,expectedStatus:"approved",decision:"suspended",reason:"Synthetic suspension"}})).status()).toBe(200);
  await publicPage.goto(`/providers/${item.id}`); await expect(publicPage.getByRole("heading",{name:/back on track/i})).toBeVisible(); await expect(publicPage.locator("body")).not.toContainText(name); expect((await publicPage.request.get(`/api/v1/providers/${item.id}`)).status()).toBe(404); await publicPage.goto(`/services?q=${encodeURIComponent(name)}`); await expect(publicPage.getByRole("heading",{name:"No professionals match"})).toBeVisible(); await publicPage.close();
  await provider.goto("/provider"); await expect(provider).toHaveURL(/\/access-denied$/); await providerContext.close(); await adminContext.close(); await client.auth.signOut({scope:"local"});
});
