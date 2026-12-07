import { NextResponse, type NextRequest } from "next/server";
import { getIdentity } from "@/modules/auth/session";
import { profileUpdateSchema } from "@/modules/auth/schema";
import { getAppBaseUrl } from "@/lib/supabase/config";
const noStore = { "Cache-Control": "no-store" };
function fail(requestId: string, status: number, code: string, message: string) { return NextResponse.json({ error: { code, message, requestId } }, { status, headers: noStore }); }
export async function GET() {
  const requestId = crypto.randomUUID(); const identity = await getIdentity();
  if (!identity || !identity.profile || identity.profile.account_status !== "active") return fail(requestId, 401, "UNAUTHORIZED", "Access unavailable.");
  return NextResponse.json({ data: { displayName: identity.profile.display_name, role: identity.profile.role }, meta: { requestId } }, { headers: noStore });
}
export async function PATCH(request: NextRequest) {
  const requestId = crypto.randomUUID();
  if (request.headers.get("origin") !== getAppBaseUrl()) return fail(requestId, 403, "FORBIDDEN", "Request not allowed.");
  const identity = await getIdentity(); if (!identity || !identity.profile || identity.profile.account_status !== "active") return fail(requestId, 401, "UNAUTHORIZED", "Access unavailable.");
  const length = Number(request.headers.get("content-length"));
  if (!Number.isInteger(length) || length < 1 || length > 4096 || !request.body) return fail(requestId, 413, "PAYLOAD_TOO_LARGE", "Request body is missing or too large.");
  const reader = request.body.getReader(); const parts: Uint8Array[] = []; let size = 0;
  try { while (true) { const { done, value } = await reader.read(); if (done) break; size += value.byteLength; if (size > 4096) { await reader.cancel(); return fail(requestId, 413, "PAYLOAD_TOO_LARGE", "Request body is too large."); } parts.push(value); } } catch { return fail(requestId, 400, "BAD_REQUEST", "Invalid request."); }
  let input: unknown; try { const joined = new Uint8Array(size); let offset=0; for (const part of parts) { joined.set(part, offset); offset += part.byteLength; } input = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(joined)); } catch { return fail(requestId, 400, "BAD_REQUEST", "Invalid request."); }
  const parsed = profileUpdateSchema.safeParse(input); if (!parsed.success) return fail(requestId, 422, "INVALID_INPUT", "Invalid display name.");
  const result = await identity.supabase.rpc("update_own_display_name", { requested_name: parsed.data.displayName }); if (result.error) return fail(requestId, 400, "UPDATE_FAILED", "Could not update profile.");
  return NextResponse.json({ data: { displayName: result.data }, meta: { requestId } }, { headers: noStore });
}
