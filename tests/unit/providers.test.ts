import { describe, expect, it } from "vitest";
import { decisionSchema, providerDraftSchema } from "@/modules/providers/schema";
const providerId="00000000-0000-4000-8000-000000000011";
describe("provider validation", () => {
  it("requires a complete profile with valid service and area", () => {
    const draft={ bio:"Synthetic work",experience:4,availability:"Weekdays",services:[{serviceId:providerId,priceMinor:50000}],areas:[{pincode:"411001",locality:"Test",city:"Pune"}] };
    expect(providerDraftSchema.safeParse(draft).success).toBe(true);
    expect(providerDraftSchema.safeParse({...draft,areas:[{pincode:"invalid",locality:"Test"}]}).success).toBe(false);
    expect(providerDraftSchema.safeParse({...draft,services:[]}).success).toBe(false);
    expect(providerDraftSchema.safeParse({...draft,areas:[{pincode:"411001",locality:"Test",city:""}]}).success).toBe(false);
  });
  it("rejects invalid transitions and injected fields", () => {
    const decision={providerId,expectedStatus:"submitted",decision:"approved",reason:"Reviewed"};
    expect(decisionSchema.safeParse(decision).success).toBe(true);
    expect(decisionSchema.safeParse({...decision,decision:"suspended"}).success).toBe(false);
    expect(decisionSchema.safeParse({...decision,role:"admin"}).success).toBe(false);
  });
});
