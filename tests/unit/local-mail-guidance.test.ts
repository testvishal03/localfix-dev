import { afterEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
vi.mock("@/modules/auth/actions",()=>({signIn:vi.fn(),signUp:vi.fn(),requestRecovery:vi.fn(),updatePassword:vi.fn(),onboard:vi.fn(),resendConfirmation:vi.fn()}));
import { AuthForm } from "@/components/auth-form";
afterEach(()=>vi.unstubAllEnvs());
describe("local confirmation guidance",()=>{
 it("shows the local test inbox for local signup and resend",()=>{vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL","http://127.0.0.1:54321");for(const mode of ["sign-up","resend"] as const){const html=renderToStaticMarkup(createElement(AuthForm,{mode}));expect(html).toContain("http://127.0.0.1:54324/");expect(html).toContain("not sent to your regular inbox")}});
 it("does not show local inbox guidance for hosted projects",()=>{vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL","https://example.supabase.co");expect(renderToStaticMarkup(createElement(AuthForm,{mode:"sign-up"}))).not.toContain("127.0.0.1:54324")});
});
