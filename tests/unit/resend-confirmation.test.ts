import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks=vi.hoisted(()=>({resend:vi.fn()}));
vi.mock("@/lib/supabase/server",()=>({createClient:vi.fn(async()=>({auth:{resend:mocks.resend}}))}));
vi.mock("@/lib/supabase/config",()=>({getAppBaseUrl:()=>"http://127.0.0.1:3001"}));
import { resendConfirmation } from "@/modules/auth/actions";
describe("confirmation resend",()=>{
 beforeEach(()=>mocks.resend.mockReset());
 it("uses a fixed callback and returns a generic response",async()=>{mocks.resend.mockResolvedValue({error:null});const form=new FormData();form.set("email","synthetic@example.test");const result=await resendConfirmation({},form);expect(mocks.resend).toHaveBeenCalledWith({type:"signup",email:"synthetic@example.test",options:{emailRedirectTo:"http://127.0.0.1:3001/auth/callback"}});expect(result.message).toContain("If this address needs confirmation")});
 it("does not disclose account state or rate limiting",async()=>{mocks.resend.mockResolvedValue({error:{status:429}});const form=new FormData();form.set("email","unknown@example.test");expect((await resendConfirmation({},form)).message).toContain("If this address needs confirmation")});
 it("rejects invalid email before calling Auth",async()=>{const form=new FormData();form.set("email","invalid");expect((await resendConfirmation({},form)).success).not.toBe(true);expect(mocks.resend).not.toHaveBeenCalled()});
});
