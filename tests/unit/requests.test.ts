import { describe,expect,it } from "vitest";
import { addressSchema,budgetFromForm,createRequestSchema,localDateTimeToIso } from "@/modules/requests/schema";
describe("request inputs",()=>{
 it("validates addresses and India-time dates",()=>{expect(addressSchema.safeParse({line:"Synthetic line",locality:"Test",pincode:"411001"}).success).toBe(true);expect(addressSchema.safeParse({line:"",locality:"Test",pincode:"bad"}).success).toBe(false);expect(localDateTimeToIso("2030-01-01T10:00")).toBe("2030-01-01T04:30:00.000Z");expect(localDateTimeToIso("2030-02-31T10:00")).toBe("");});
 it("converts budgets exactly and rejects invalid requests",()=>{expect(budgetFromForm("100.25")).toBe(10025);expect(Number.isNaN(budgetFromForm("1.234"))).toBe(true);expect(createRequestSchema.safeParse({}).success).toBe(false);});
});
