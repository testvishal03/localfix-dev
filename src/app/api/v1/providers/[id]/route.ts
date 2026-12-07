import { NextResponse } from "next/server";
import { z } from "zod";
import { detail } from "@/modules/discovery/data";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store, max-age=0"};
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){
 const requestId=crypto.randomUUID(); const {id}=await params;
 if(!z.uuid().safeParse(id).success)return NextResponse.json({error:{code:"NOT_FOUND",message:"Provider not found.",requestId}},{status:404,headers});
 try {const data=await detail(id); if(!data)return NextResponse.json({error:{code:"NOT_FOUND",message:"Provider not found.",requestId}},{status:404,headers});return NextResponse.json({data,meta:{requestId}},{headers});}catch{return NextResponse.json({error:{code:"UNAVAILABLE",message:"Provider is unavailable.",requestId}},{status:503,headers});}
}
