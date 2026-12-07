import { z } from "zod";

function isPublishableKey(value: string) {
  if (value.startsWith("sb_publishable_")) return true;
  try { const segments = value.split("."); if (segments.length !== 3) return false; const payload = JSON.parse(atob(segments[1].replaceAll("-", "+").replaceAll("_", "/"))); return payload.role === "anon"; } catch { return false; }
}
const publicConfig = z.object({ url: z.url().refine((value) => { const url = new URL(value); return url.protocol === "https:" || (url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname)); }), key: z.string().refine(isPublishableKey) });
export function getSupabaseConfig() {
  const parsed = publicConfig.safeParse({ url: process.env.NEXT_PUBLIC_SUPABASE_URL, key: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY });
  if (!parsed.success) throw new Error("Supabase public configuration is missing or invalid");
  return parsed.data;
}
export function getAppBaseUrl() {
  const value = process.env.APP_BASE_URL;
  const parsed = z.url().safeParse(value);
  if (!parsed.success) throw new Error("APP_BASE_URL is missing or invalid");
  const url = new URL(parsed.data);
  if ((url.protocol !== "https:" && !(url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname))) || url.username || url.password || url.pathname !== "/" || url.search || url.hash) throw new Error("APP_BASE_URL must be an allowed origin");
  return url.origin;
}
