"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getIdentity } from "@/modules/auth/session";
import { localDateTimeToIso } from "@/modules/requests/schema";
import { parseItems,quoteSchema } from "./schema";
type State={message?:string;formVersion?:number};
async function submitQuoteImpl(data:FormData):Promise<State>{
 const identity=await getIdentity();if(identity?.profile?.role!=="provider"||identity.profile.account_status!=="active")return {message:"Access unavailable."};
 const duration=String(data.get("duration")??"");const revision=String(data.get("requestRevision")??"");
 const value={key:data.get("key"),request:data.get("request"),requestRevision:/^\d{1,9}$/.test(revision)?Number(revision):NaN,previous:data.get("previous")||null,items:parseItems(String(data.get("items")??"")),scope:data.get("scope"),duration:/^\d{1,6}$/.test(duration)?Number(duration):NaN,exclusions:data.get("exclusions")??"",start:localDateTimeToIso(data.get("start")),end:localDateTimeToIso(data.get("end")),expires:localDateTimeToIso(data.get("expires"))};
 const parsed=quoteSchema.safeParse(value);if(!parsed.success)return {message:"Check the scope, item lines, amounts, duration and dates."};const q=parsed.data;
 const {error}=await identity.supabase.rpc("submit_provider_quote",{p_key:q.key,p_request:q.request,p_request_revision:q.requestRevision,p_previous:q.previous,p_items:q.items,p_scope:q.scope,p_duration:q.duration,p_exclusions:q.exclusions,p_start:q.start,p_end:q.end,p_expires:q.expires});
 if(error)return {message:"Quotation could not be submitted. Check dates and eligibility, then refresh if the request or quote has changed."};
 revalidatePath("/provider/quotes");revalidatePath(`/provider/requests/${q.request}`);redirect("/provider/quotes?notice=submitted");
}
export async function submitQuote(previous:State,data:FormData):Promise<State>{const result=await submitQuoteImpl(data);return {...result,formVersion:(previous.formVersion??0)+1};}
export async function withdrawQuote(_state:State,data:FormData):Promise<State>{
 const identity=await getIdentity();if(identity?.profile?.role!=="provider"||identity.profile.account_status!=="active")return {message:"Access unavailable."};
 const id=z.uuid().safeParse(data.get("id"));const version=String(data.get("version")??"");if(!id.success||!/^\d{1,9}$/.test(version))return {message:"Invalid quotation."};
 const {error}=await identity.supabase.rpc("withdraw_provider_quote",{p_quote:id.data,p_version:Number(version)});if(error)return {message:"Quotation could not be withdrawn. Refresh to check its status."};
 revalidatePath("/provider/quotes");redirect("/provider/quotes?notice=withdrawn");
}
