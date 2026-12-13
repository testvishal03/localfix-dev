import { describe,expect,it } from "vitest";
import { acceptanceSchema } from "@/modules/bookings/schema";
import { canReviewQuotation } from "@/modules/bookings/availability";
describe("booking acceptance input",()=>{
 const valid={key:"00000000-0000-4000-8000-000000000001",quoteId:"00000000-0000-4000-8000-000000000002",quoteVersion:1,requestRevision:0};
 it("accepts only a bounded identity and revision payload",()=>{expect(acceptanceSchema.safeParse(valid).success).toBe(true);expect(acceptanceSchema.safeParse({...valid,totalMinor:1}).success).toBe(false);expect(acceptanceSchema.safeParse({...valid,requestRevision:-1}).success).toBe(false);expect(acceptanceSchema.safeParse({...valid,quoteVersion:0}).success).toBe(false);});
 it("hides acceptance for stale, expired or closed requests",()=>{const now=Date.parse("2030-01-01T00:00:00Z");const request={status:"open",revision:2};const quote={request_revision:2,status:"submitted",expires_at:"2030-01-02T00:00:00Z",proposed_start:"2030-01-03T00:00:00Z"};expect(canReviewQuotation(request,quote,now)).toBe(true);expect(canReviewQuotation({...request,revision:3},quote,now)).toBe(false);expect(canReviewQuotation(request,{...quote,expires_at:"2029-12-31T00:00:00Z"},now)).toBe(false);expect(canReviewQuotation({...request,status:"cancelled"},quote,now)).toBe(false);});
});
