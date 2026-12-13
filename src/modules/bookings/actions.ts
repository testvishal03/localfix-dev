"use server";
import { redirect } from "next/navigation";
import { getIdentity } from "@/modules/auth/session";
import { acceptanceSchema } from "./schema";
type State={message?:string};
export async function acceptQuote(_state:State,data:FormData):Promise<State>{
 const identity=await getIdentity();if(identity?.profile?.role!=="customer"||identity.profile.account_status!=="active")return {message:"Access unavailable. Please sign in again."};
 const version=String(data.get("quoteVersion")??"");const revision=String(data.get("requestRevision")??"");const value={key:data.get("key"),quoteId:data.get("quoteId"),quoteVersion:/^\d{1,9}$/.test(version)?Number(version):NaN,requestRevision:/^\d{1,9}$/.test(revision)?Number(revision):NaN};const parsed=acceptanceSchema.safeParse(value);if(!parsed.success||data.get("confirm")!=="yes")return {message:"Review and confirm the quotation before continuing."};
 const v=parsed.data;const {data:booking,error}=await identity.supabase.rpc("accept_customer_quote",{p_key:v.key,p_quote:v.quoteId,p_quote_version:v.quoteVersion,p_request_revision:v.requestRevision});if(error||!booking)return {message:"The quotation could not be accepted. It may have expired or changed; refresh and review it again."};
 redirect(`/customer/bookings/${booking}?created=1`);
}
