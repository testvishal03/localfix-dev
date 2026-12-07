"use server";
import { revalidatePath } from "next/cache";
import { getIdentity } from "@/modules/auth/session";
import { decisionSchema, providerDraftSchema } from "./schema";
type State = { message?: string; success?: boolean };
export async function saveDraft(_state: State, data: FormData): Promise<State> {
  const identity = await getIdentity(); if (!identity?.profile || identity.profile.role !== "provider" || identity.profile.account_status !== "active") return { message: "Access unavailable." };
  const services = data.getAll("service").map(id => ({ serviceId: String(id), priceMinor: Number(data.get(`price-${id}`)) }));
  const areas = String(data.get("areas") ?? "").split("\n").map(line => line.trim()).filter(Boolean).map(line => { const [pincode, ...locality] = line.split(","); return { pincode: pincode.trim(), locality: locality.join(",").trim() }; });
  const parsed = providerDraftSchema.safeParse({ bio: data.get("bio"), experience: data.get("experience"), availability: data.get("availability"), services, areas });
  if (!parsed.success) return { message: "Check all fields. Select services with prices in paise and enter each area as pincode, locality." };
  const value = parsed.data; const { error } = await identity.supabase.rpc("save_provider_draft", { p_bio: value.bio, p_experience: value.experience, p_availability: value.availability, p_services: value.services, p_areas: value.areas });
  if (error) return { message: "Could not save this profile. Check your selections and current review status." };
  revalidatePath("/provider"); return { success: true, message: "Profile saved. Submit it when ready for review." };
}
export async function submitReview(_state: State): Promise<State> {
  void _state;
  const identity = await getIdentity(); if (!identity?.profile || identity.profile.role !== "provider" || identity.profile.account_status !== "active") return { message: "Access unavailable." };
  const { error } = await identity.supabase.rpc("submit_provider_review"); if (error) return { message: "Could not submit. Save a complete profile and check its current status." };
  revalidatePath("/provider"); return { success: true, message: "Submitted for manual review." };
}
export async function reviewProvider(_state: State, data: FormData): Promise<State> {
  const identity = await getIdentity(); if (!identity?.profile || identity.profile.role !== "admin" || identity.profile.account_status !== "active") return { message: "Access unavailable." };
  const parsed = decisionSchema.safeParse({ providerId: data.get("providerId"), expectedStatus: data.get("expectedStatus"), decision: data.get("decision"), reason: data.get("reason") }); if (!parsed.success) return { message: "Choose a valid decision and provide a reason." };
  const value = parsed.data; const { error } = await identity.supabase.rpc("review_provider", { p_provider_id: value.providerId, p_expected_status: value.expectedStatus, p_decision: value.decision, p_reason: value.reason });
  if (error) return { message: "Decision was not recorded. The application may have changed; refresh and try again." };
  revalidatePath("/admin"); return { success: true, message: "Decision recorded." };
}
