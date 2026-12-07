import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getAppBaseUrl, getSupabaseConfig } from "./config";
export async function createClient() {
  const store = await cookies(); const { url, key } = getSupabaseConfig();
  return createServerClient(url, key, { cookieOptions: { sameSite: "lax", secure: getAppBaseUrl().startsWith("https://") }, cookies: { getAll() { return store.getAll(); }, setAll(values) { try { values.forEach(({ name, value, options }) => store.set(name, value, options)); } catch { /* Server Components rely on proxy refresh. */ } } } });
}
