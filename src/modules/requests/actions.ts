"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getIdentity } from "@/modules/auth/session";
import { addressSchema,budgetFromForm,createRequestSchema,localDateTimeToIso,scheduleSchema,type ActionState } from "./schema";
async function customer(){const identity=await getIdentity();return identity?.profile?.role==="customer" && identity.profile.account_status==="active"?identity:null;}
export async function addressAction(data:FormData){
 const identity=await customer();if(!identity)redirect("/access-denied");const action=data.get("action");const id=data.get("id");
 if(action!=="create"&&action!=="update"&&action!=="delete")redirect("/customer/addresses?notice=invalid");
 const parsed=action==="delete"?null:addressSchema.safeParse({line:data.get("line"),locality:data.get("locality"),pincode:data.get("pincode")});
 if((parsed && !parsed.success)||(action!=="create"&&!z.uuid().safeParse(id).success))redirect("/customer/addresses?notice=invalid");
 const value=parsed?.success?parsed.data:null;const {error}=await identity.supabase.rpc("manage_own_address",{p_action:action,p_id:action==="create"?null:id,p_line:value?.line??null,p_locality:value?.locality??null,p_pincode:value?.pincode??null});
 revalidatePath("/customer/addresses");redirect(`/customer/addresses?notice=${error?"unavailable":"saved"}`);
}
async function createRequestImpl(data:FormData):Promise<ActionState>{
 const identity=await customer();if(!identity)return {message:"Access unavailable. Please sign in again."};
 const value={key:data.get("key"),category:data.get("category"),service:data.get("service"),address:data.get("address"),description:data.get("description"),start:localDateTimeToIso(data.get("start")),end:localDateTimeToIso(data.get("end")),budget:null,providers:data.getAll("provider")};
 const parsed=createRequestSchema.safeParse(value);if(!parsed.success)return {message:"Check the service, address, description, time and professional selection."};
 const p=parsed.data;const {data:id,error}=await identity.supabase.rpc("create_customer_request",{p_key:p.key,p_category:p.category,p_service:p.service,p_address:p.address,p_description:p.description,p_start:p.start,p_end:p.end,p_budget:p.budget,p_providers:p.providers});
 if(error||!id)return {message:"Request could not be submitted. Check provider eligibility, time, and your recent request limit."};
 revalidatePath("/customer");redirect(`/customer/requests/${id}?submitted=1`);
}
async function changeRequestImpl(data:FormData):Promise<ActionState>{
 const identity=await customer();if(!identity)return {message:"Access unavailable."};const id=z.uuid().safeParse(data.get("id"));const revision=z.coerce.number().int().min(0).safeParse(data.get("revision"));const action=data.get("action");
 if(!id.success||!revision.success||(action!=="edit"&&action!=="cancel"))return {message:"Invalid request."};
 const parsed=action==="edit"?scheduleSchema.safeParse({description:data.get("description"),start:localDateTimeToIso(data.get("start")),end:localDateTimeToIso(data.get("end")),budget:budgetFromForm(data.get("budget"))}):null;
 if(parsed&&!parsed.success)return {message:"Check the description, preferred times and budget."};const value=parsed?.success?parsed.data:null;
 const {error}=await identity.supabase.rpc("update_customer_request",{p_id:id.data,p_revision:revision.data,p_action:action,p_description:value?.description??null,p_start:value?.start??null,p_end:value?.end??null,p_budget:value?.budget??null});
 if(error)return {message:"The request could not be changed. Refresh to check its current state."};revalidatePath(`/customer/requests/${id.data}`);redirect(`/customer/requests/${id.data}?${action}=1`);
}

export async function createRequest(previous:ActionState,data:FormData):Promise<ActionState>{const result=await createRequestImpl(data);return {...result,formVersion:(previous.formVersion??0)+1};}
export async function changeRequest(previous:ActionState,data:FormData):Promise<ActionState>{const result=await changeRequestImpl(data);return {...result,formVersion:(previous.formVersion??0)+1};}
