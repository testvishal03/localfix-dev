import { describe,expect,it } from "vitest";
import { itemSchema,parseCursor,parseItems,quoteSchema } from "@/modules/quotes/schema";
describe("quotation validation",()=>{
 it("parses rupees exactly into integer paise",()=>{expect(parseItems("Labour | 2 | 250.05\nParts | 1 | 12.50")).toEqual([{label:"Labour",quantity:2,unitMinor:25005},{label:"Parts",quantity:1,unitMinor:1250}]);expect(itemSchema.safeParse(parseItems("Labour | 1 | -1")[0]).success).toBe(false);expect(itemSchema.safeParse(parseItems("Labour | 1 | 1.234")[0]).success).toBe(false);});
 it("rejects invalid items and excessive totals",()=>{const q={key:"00000000-0000-4000-8000-000000000001",request:"00000000-0000-4000-8000-000000000002",requestRevision:1,previous:null,items:[{label:"Labour",quantity:1000,unitMinor:100000000}],scope:"Repair",duration:60,exclusions:"Parts excluded",start:"2030-01-01T10:00:00.000Z",end:"2030-01-01T11:00:00.000Z",expires:"2029-12-31T10:00:00.000Z"};expect(quoteSchema.safeParse(q).success).toBe(false);expect(quoteSchema.safeParse({...q,items:[{label:"Labour",quantity:2,unitMinor:50000}]}).success).toBe(true);});
 it("validates paired pagination cursors",()=>{expect(parseCursor(undefined,undefined)).toEqual({time:null,id:null});expect(parseCursor("bad","bad")).toBeNull();expect(parseCursor("2030-01-01T10:00:00+00:00","00000000-0000-4000-8000-000000000001")).not.toBeNull();});
});
