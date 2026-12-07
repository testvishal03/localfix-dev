import { NextResponse,type NextRequest } from "next/server";
import { search } from "@/modules/discovery/data";
import { nextCursor,parseFilters } from "@/modules/discovery/schema";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store, max-age=0"};
export async function GET(request:NextRequest){
 const requestId=crypto.randomUUID(); const raw:Record<string,string|string[]>={}; for(const [key,value] of request.nextUrl.searchParams){if(key in raw){const previous=raw[key];raw[key]=Array.isArray(previous)?[...previous,value]:[previous,value];}else raw[key]=value;}
 for(const key of ["min","max"] as const){const value=raw[key];if(value!==undefined){if(typeof value!=="string" || !/^\d{1,9}$/.test(value) || Number(value)>100000000)return NextResponse.json({error:{code:"INVALID_INPUT",message:"Invalid search filters.",requestId}},{status:400,headers});raw[key]=(Number(value)/100).toFixed(2);}}
 const filters=parseFilters(raw); if(!filters)return NextResponse.json({error:{code:"INVALID_INPUT",message:"Invalid search filters.",requestId}},{status:400,headers});
 try {const rows=await search(filters);const data=rows.slice(0,12);return NextResponse.json({data,meta:{requestId,nextCursor:rows.length>12?nextCursor(data[data.length-1],filters.sort):null}},{headers});}catch{return NextResponse.json({error:{code:"UNAVAILABLE",message:"Search is unavailable.",requestId}},{status:503,headers});}
}
