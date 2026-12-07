"use client";
import { createBrowserClient } from "@supabase/ssr";
import { getSupabaseConfig } from "./config";
export function createClient() { const { url, key } = getSupabaseConfig(); return createBrowserClient(url, key, { cookieOptions: { sameSite: "lax", secure: typeof window !== "undefined" && window.location.protocol === "https:" } }); }
