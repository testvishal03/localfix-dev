"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getAppBaseUrl } from "@/lib/supabase/config";
import { credentialsSchema, emailSchema, onboardingSchema, passwordSchema, type AuthState } from "./schema";
import { getIdentity } from "./session";

export async function signUp(_state: AuthState, form: FormData): Promise<AuthState> {
  const parsed = credentialsSchema.safeParse({ email: form.get("email"), password: form.get("password") });
  if (!parsed.success) return { message: "Enter a valid email and a password of 8 to 72 characters." };
  const supabase = await createClient();
  const { error, data } = await supabase.auth.signUp({ email: parsed.data.email, password: parsed.data.password, options: { emailRedirectTo: `${getAppBaseUrl()}/auth/callback` } });
  if (error && (!error.status || error.status >= 500)) return { message: "Account service is temporarily unavailable. Please try again." };
  if (data?.session) await supabase.auth.signOut({ scope: "local" });
  return { success: true, message: "If this address can be registered, check your email for a confirmation link." };
}
export async function resendConfirmation(_state: AuthState, form: FormData): Promise<AuthState> {
  const parsed=emailSchema.safeParse({email:form.get("email")}); if(!parsed.success)return {message:"Enter a valid email address."};
  const supabase=await createClient(); const {error}=await supabase.auth.resend({type:"signup",email:parsed.data.email,options:{emailRedirectTo:`${getAppBaseUrl()}/auth/callback`}});
  if(error&&(!error.status||error.status>=500))return {message:"Account service is temporarily unavailable. Please try again."};
  return {success:true,message:"If this address needs confirmation, check your email for a new link. Use the same browser to open it."};
}
export async function signIn(_state: AuthState, form: FormData): Promise<AuthState> {
  const parsed = credentialsSchema.safeParse({ email: form.get("email"), password: form.get("password") });
  if (!parsed.success) return { message: "Enter a valid email and password." };
  const supabase = await createClient(); const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error && (!error.status || error.status >= 500)) return { message: "The account service is temporarily unavailable. Please try again." };
  if (error) return { message: "Unable to sign in. Check your details and confirm your email." };
  redirect("/onboarding");
}
export async function requestRecovery(_state: AuthState, form: FormData): Promise<AuthState> {
  const parsed = emailSchema.safeParse({ email: form.get("email") }); if (!parsed.success) return { message: "Enter a valid email address." };
  const supabase = await createClient(); const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, { redirectTo: `${getAppBaseUrl()}/auth/callback?next=recovery` });
  if (error && (!error.status || error.status >= 500)) return { message: "Account service is temporarily unavailable. Please try again." };
  return { success: true, message: "If an account exists for this address, check your email for a recovery link." };
}
export async function updatePassword(_state: AuthState, form: FormData): Promise<AuthState> {
  const parsed = passwordSchema.safeParse({ password: form.get("password") }); if (!parsed.success) return { message: "Use a password of 8 to 72 characters." };
  const supabase = await createClient(); const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user || !user.email_confirmed_at) return { message: "The recovery session is invalid or expired. Request a new link." };
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password }); if (error) return { message: "Could not update your password. Request a new recovery link." };
  const result = await supabase.auth.signOut({ scope: "local" }); if (result.error) return { message: "Password updated. Please sign out and sign in again." };
  redirect("/sign-in?notice=password-updated");
}
export async function onboard(_state: AuthState, form: FormData): Promise<AuthState> {
  const parsed = onboardingSchema.safeParse({ displayName: form.get("displayName"), role: form.get("role") }); if (!parsed.success) return { message: "Enter a name and choose customer or provider." };
  const identity = await getIdentity(); if (!identity) return { message: "Your session has expired. Please sign in." };
  if (identity.profile && identity.profile.account_status !== "active") return { message: "Your account cannot access this service." };
  const { error } = await identity.supabase.rpc("provision_own_profile", { requested_role: parsed.data.role, requested_name: parsed.data.displayName });
  if (error) return { message: "Could not create your profile. If you already have one, sign in again." };
  redirect(`/${parsed.data.role}`);
}
export async function signOut() { const supabase = await createClient(); const { error } = await supabase.auth.signOut({ scope: "local" }); if (error) redirect("/sign-in?notice=signout-failed"); redirect("/sign-in"); }
