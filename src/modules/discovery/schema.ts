import { z } from "zod";
const slug=z.string().max(80).regex(/^[a-z0-9-]*$/);
const money=z.string().regex(/^\d{1,7}(?:\.\d{1,2})?$/).transform(value=>{const [rupees,paise=""]=value.split(".");return Number(rupees)*100+Number(paise.padEnd(2,"0"));}).refine(n=>n<=100000000);
const cursorSchema=z.discriminatedUnion("sort",[z.object({sort:z.literal("name"),id:z.uuid(),name:z.string().min(1).max(100)}).strict(),z.object({sort:z.literal("price"),id:z.uuid(),price:z.number().int().min(0).max(100000000)}).strict()]);
const filtersSchema=z.object({q:z.string().trim().max(100).default(""),category:slug.default(""),service:slug.default(""),city:z.string().trim().max(100).default(""),locality:z.string().trim().max(100).default(""),pincode:z.string().regex(/^(?:\d{6})?$/).default(""),min:money.optional(),max:money.optional(),sort:z.enum(["name","price"]).default("name"),cursor:z.string().max(512).optional()}).strict().refine(v=>v.min===undefined||v.max===undefined||v.min<=v.max);
export function parseFilters(input: Record<string,string|string[]|undefined>) {
  const clean=Object.fromEntries(Object.entries(input).filter(([,value])=>value!=="" && value!==undefined)); const parsed=filtersSchema.safeParse(clean); if(!parsed.success) return null;
  let cursor: z.infer<typeof cursorSchema> | undefined;
  if(parsed.data.cursor) { try { const result=cursorSchema.safeParse(JSON.parse(Buffer.from(parsed.data.cursor,"base64url").toString("utf8"))); if(!result.success || result.data.sort!==parsed.data.sort) return null; cursor=result.data; } catch { return null; } }
  return {...parsed.data,cursor};
}
export type Filters=NonNullable<ReturnType<typeof parseFilters>>;
export type PublicProvider={id:string;name:string;bio:string;experience:number;availability:string;priceMinor?:number;services:{name:string;category:string;priceMinor:number|null}[];areas:{locality:string;pincode:string;city:string|null}[]};
export function nextCursor(provider:PublicProvider,sort:"name"|"price") { const value=sort==="name"?{sort,id:provider.id,name:provider.name}:{sort,id:provider.id,price:provider.priceMinor}; return Buffer.from(JSON.stringify(value)).toString("base64url"); }
export function filtersUrl(filters:Filters,cursor?:string) { const p=new URLSearchParams(); for(const key of ["q","category","service","city","locality","pincode","min","max","sort"] as const){const value=filters[key]; if(value!==undefined && value!=="" && !(key==="sort" && value==="name"))p.set(key,String((key==="min"||key==="max")?Number(value)/100:value));} if(cursor)p.set("cursor",cursor); const query=p.toString(); return `/services${query?`?${query}`:""}`; }
