"use server";
import { redirect } from "next/navigation";
import { getIdentity } from "@/modules/auth/session";
import { transitionSchema } from "./lifecycle";
type State={message?:string};
export async function transitionBooking(_state:State,data:FormData):Promise<State>{
 const identity=await getIdentity();const role=identity?.profile?.role;if(!identity||!identity.profile||identity.profile.account_status!=="active"||(role!=="customer"&&role!=="provider"))return {message:"Access unavailable. Please sign in again."};
 const revision=String(data.get("revision")??"");const parsed=transitionSchema.safeParse({key:data.get("key"),bookingId:data.get("bookingId"),revision:/^\d{1,9}$/.test(revision)?Number(revision):NaN,action:data.get("action"),reason:String(data.get("reason")??"")});if(!parsed.success)return {message:"Check the action and reason, then try again."};
 const v=parsed.data;const {error}=await identity.supabase.rpc("transition_booking",{p_key:v.key,p_booking:v.bookingId,p_revision:v.revision,p_action:v.action,p_reason:v.reason||null});if(error)return {message:"The booking could not be updated. Its status or account eligibility may have changed; refresh and try again."};
 redirect(`/${role}/bookings/${v.bookingId}?updated=1`);
}
