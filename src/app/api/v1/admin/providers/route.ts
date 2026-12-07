import { NextResponse, type NextRequest } from "next/server";
import { getAppBaseUrl } from "@/lib/supabase/config";
import { getIdentity } from "@/modules/auth/session";
import { decisionSchema } from "@/modules/providers/schema";
const headers = { "Cache-Control": "no-store" };
function fail(status: number, code: string, requestId: string) { return NextResponse.json({ error: { code, message: "Request could not be completed.", requestId } }, { status, headers }); }
export async function GET() {
  const requestId=crypto.randomUUID(); const identity=await getIdentity(); if (!identity?.profile || identity.profile.role!=="admin" || identity.profile.account_status!=="active") return fail(403,"FORBIDDEN",requestId);
  const {data,error}=await identity.supabase.rpc("admin_provider_queue"); if (error) return fail(500,"UNAVAILABLE",requestId);
  return NextResponse.json({ data, meta: { requestId } }, { headers });
}
export async function POST(request: NextRequest) {
  const requestId=crypto.randomUUID(); if (request.headers.get("origin")!==getAppBaseUrl()) return fail(403,"FORBIDDEN",requestId);
  const identity=await getIdentity(); if (!identity?.profile || identity.profile.role!=="admin" || identity.profile.account_status!=="active") return fail(403,"FORBIDDEN",requestId);
  const length=Number(request.headers.get("content-length")); if (!Number.isInteger(length) || length<1 || length>4096 || !request.body) return fail(413,"PAYLOAD_TOO_LARGE",requestId);
  const reader=request.body.getReader(); const chunks: Uint8Array[]=[]; let size=0;
  try { while (true) { const {done,value}=await reader.read(); if (done) break; size+=value.byteLength; if (size>4096) { await reader.cancel(); return fail(413,"PAYLOAD_TOO_LARGE",requestId); } chunks.push(value); } } catch { return fail(400,"BAD_REQUEST",requestId); }
  let input: unknown; try { const bytes=new Uint8Array(size); let offset=0; for (const chunk of chunks) { bytes.set(chunk,offset); offset+=chunk.byteLength; } input=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes)); } catch { return fail(400,"BAD_REQUEST",requestId); }
  const parsed=decisionSchema.safeParse(input); if (!parsed.success) return fail(422,"INVALID_INPUT",requestId);
  const d=parsed.data; const {error}=await identity.supabase.rpc("review_provider",{ p_provider_id:d.providerId,p_expected_status:d.expectedStatus,p_decision:d.decision,p_reason:d.reason }); if (error) return fail(409,"STATE_CONFLICT",requestId);
  return NextResponse.json({ data: { recorded:true }, meta: { requestId } },{headers});
}
