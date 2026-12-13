"use server";
import { revalidatePath } from "next/cache";
import { getIdentity } from "@/modules/auth/session";
import { budgetFromForm } from "@/modules/requests/schema";
import { DAYS } from "./availability";
import { decisionSchema, providerDraftSchema } from "./schema";
type State = { message?: string; success?: boolean; fieldErrors?: Record<string,string>; revision?:number };
async function saveDraftImpl(data: FormData): Promise<State> {
  const identity = await getIdentity(); if (!identity?.profile || identity.profile.role !== "provider" || identity.profile.account_status !== "active") return { message: "Access unavailable." };
  const services = data.getAll("service").map(id => ({ serviceId: String(id), priceMinor: budgetFromForm(data.get(`price-${id}`)) ?? NaN }));
  const pincodes=data.getAll("area_pincode"),localities=data.getAll("area_locality"),cities=data.getAll("area_city");
  if(pincodes.length!==localities.length||pincodes.length!==cities.length)return {message:"Check each service area."};
  const areas=pincodes.map((pincode,i)=>({pincode:String(pincode).trim(),locality:String(localities[i]).trim(),city:String(cities[i]).trim()}));
  const allowedDays:readonly string[]=DAYS;const days=data.getAll("day").map(String);const start=String(data.get("available_start")??""),end=String(data.get("available_end")??"");const notes=String(data.get("availability")??"").trim();
  if(days.some(day=>!allowedDays.includes(day))||new Set(days).size!==days.length||(days.length>0&&(!/^([01]\d|2[0-3]):[0-5]\d$/.test(start)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(end)||start>=end))||(!days.length&&(start||end)))return {message:"Check your availability.",fieldErrors:{availability:"Choose working days and an end time after the start time, or leave the schedule blank."}};
  const availability=[days.length?`${days.join(", ")}: ${start}-${end} (India time)`:"",notes].filter(Boolean).join(". ");
  const parsed = providerDraftSchema.safeParse({ bio: data.get("bio"), experience: data.get("experience"), availability, services, areas });
  if (!parsed.success) { const labels:Record<string,string>={bio:"Enter an introduction between 1 and 2,000 characters.",experience:"Enter experience between 0 and 80 years.",availability:"Add your availability or select working days and hours.",services:"Select at least one service and enter a valid starting price.",areas:"Enter a valid six-digit PIN, locality and city for each area."}; const fieldErrors:Record<string,string>={}; for(const issue of parsed.error.issues){const key=String(issue.path[0]??"");if(labels[key])fieldErrors[key]=labels[key];} return {message:"Check the highlighted profile sections.",fieldErrors}; }
  const value = parsed.data; const { error } = await identity.supabase.rpc("save_provider_draft", { p_bio: value.bio, p_experience: value.experience, p_availability: value.availability, p_services: value.services, p_areas: value.areas });
  if (error) return { message: "Could not save this profile. Check your selections and current review status." };
  revalidatePath("/provider"); return { success: true, message: "Profile saved. Submit it when ready for review." };
}
export async function saveDraft(previous:State,data:FormData):Promise<State>{
  const result=await saveDraftImpl(data);return {...result,revision:(previous.revision??0)+1};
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
