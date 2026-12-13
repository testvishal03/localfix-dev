import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

const mocks = vi.hoisted(() => ({ catalog: vi.fn(), signIn: vi.fn() }));
vi.mock("@/modules/discovery/data", () => ({ catalog: mocks.catalog }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ auth: { signInWithPassword: mocks.signIn } }) }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
import Home from "@/app/page";
import { signIn } from "@/modules/auth/actions";

describe("service outage handling", () => {
  beforeEach(() => vi.resetAllMocks());
  it("keeps the home page available when the catalog fails", async () => {
    mocks.catalog.mockRejectedValue(new Error("internal catalog details"));
    const html = renderToStaticMarkup(await Home());
    expect(html).toContain("Find the right help");
    expect(html).toContain("Find professionals");
    expect(html).toContain("Services are temporarily unavailable");
    expect(html).not.toContain("internal catalog details");
  });
  it("distinguishes service outages from invalid sign-in details", async () => {
    const data = new FormData(); data.set("email", "synthetic@example.test"); data.set("password", "synthetic-password");
    mocks.signIn.mockResolvedValueOnce({ error: { status: 503 } });
    expect((await signIn({}, data)).message).toContain("service is temporarily unavailable");
    mocks.signIn.mockResolvedValueOnce({ error: { status: 400 } });
    expect((await signIn({}, data)).message).toContain("Check your details");
  });
});
