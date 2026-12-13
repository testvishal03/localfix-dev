import { z } from "zod";
export const addressSchema=z.object({line:z.string().trim().min(1).max(250),locality:z.string().trim().min(1).max(100),pincode:z.string().regex(/^\d{6}$/)}).strict();
const scheduleFields={description:z.string().trim().min(10).max(2000),start:z.string().datetime({offset:true}),end:z.string().datetime({offset:true}),budget:z.number().int().min(0).max(100000000).nullable()};
export const scheduleSchema=z.object(scheduleFields).strict().refine(v=>Date.parse(v.end)>Date.parse(v.start));
export const createRequestSchema=z.object({...scheduleFields,key:z.uuid(),category:z.uuid(),service:z.uuid(),address:z.uuid(),providers:z.array(z.uuid()).min(1).max(5).refine(ids=>new Set(ids).size===ids.length)}).strict().refine(v=>Date.parse(v.end)>Date.parse(v.start));
export function localDateTimeToIso(value:FormDataEntryValue|null){if(typeof value!=="string" || !/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(value))return "";const date=new Date(`${value}:00+05:30`);if(!Number.isFinite(date.valueOf()))return "";const reconstructed=new Date(date.valueOf()+330*60000).toISOString().slice(0,16);return reconstructed===value?date.toISOString():"";}
export function budgetFromForm(value:FormDataEntryValue|null){if(value===null||value==="")return null;if(typeof value!=="string"||!/^\d{1,7}(?:\.\d{1,2})?$/.test(value))return NaN;const [r,p=""]=value.split(".");return Number(r)*100+Number(p.padEnd(2,"0"));}
export type ActionState={message?:string;formVersion?:number};
