import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
export type Role = "customer" | "provider" | "admin";
export async function getIdentity() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user || !user.email_confirmed_at) return null;
  const result = await supabase.from("profiles").select("id,role,display_name,account_status").eq("id", user.id).maybeSingle();
  if (result.error) return null;
  return { user, profile: result.data, supabase };
}
export async function requireRole(role: Role) {
  const identity = await getIdentity();
  if (!identity) redirect("/sign-in");
  if (!identity.profile) redirect("/onboarding");
  if (identity.profile.account_status !== "active" || identity.profile.role !== role) redirect("/access-denied");
  return identity;
}
