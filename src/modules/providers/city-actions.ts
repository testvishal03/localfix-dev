"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getIdentity } from "@/modules/auth/session";
type State={message?:string;success?:boolean};
export async function submitCity(_state:State,data:FormData):Promise<State>{
 const identity=await getIdentity();if(identity?.profile?.role!=="provider"||identity.profile.account_status!=="active")return {message:"Access unavailable."};
 const parsed=z.object({pincode:z.string().regex(/^\d{6}$/),locality:z.string().trim().min(1).max(100),city:z.string().trim().min(1).max(100)}).safeParse({pincode:data.get("pincode"),locality:data.get("locality"),city:data.get("city")});
 if(!parsed.success)return {message:"Enter a valid city."};const {error}=await identity.supabase.rpc("submit_city_change",{p_pincode:parsed.data.pincode,p_locality:parsed.data.locality,p_city:parsed.data.city});if(error)return {message:"Unable to submit. A request may already be pending or this area may have changed."};revalidatePath("/provider");return {success:true,message:"City update submitted for review. Your current listing stays active."};
}
export async function reviewCity(_state:State,data:FormData):Promise<State>{
 const identity=await getIdentity();if(identity?.profile?.role!=="admin"||identity.profile.account_status!=="active")return {message:"Access unavailable."};const parsed=z.object({id:z.uuid(),decision:z.enum(["approved","rejected"]),reason:z.string().trim().min(1).max(1000)}).safeParse({id:data.get("id"),decision:data.get("decision"),reason:data.get("reason")});if(!parsed.success)return {message:"Choose a decision and provide a reason."};const {error}=await identity.supabase.rpc("review_city_change",{p_id:parsed.data.id,p_decision:parsed.data.decision,p_reason:parsed.data.reason});if(error)return {message:"Decision not recorded. Refresh; the request or profile may have changed."};revalidatePath("/admin");return {success:true,message:"Decision recorded."};
}
