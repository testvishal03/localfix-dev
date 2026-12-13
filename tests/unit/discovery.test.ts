import { describe,expect,it } from "vitest";
import { filtersUrl,nextCursor,parseFilters } from "@/modules/discovery/schema";
const provider={id:"00000000-0000-4000-8000-000000000001",name:"Synthetic Professional",bio:"Test",experience:1,availability:"Weekdays",priceMinor:10000,services:[],areas:[]};
describe("discovery parameter validation",()=>{
 it("accepts bounded filters and round-trips a cursor",()=>{const cursor=nextCursor(provider,"price"); const filters=parseFilters({q:" repair ",city:" Pune ",category:"electrical",pincode:"411001",min:"10.25",max:"100",sort:"price",cursor}); expect(filters?.q).toBe("repair"); expect(filters?.city).toBe("Pune"); expect(filtersUrl(filters!,cursor)).toContain("city=Pune"); expect(filters?.min).toBe(1025); expect(filters?.cursor?.id).toBe(provider.id); expect(filtersUrl(filters!,cursor)).toContain("min=10.25");});
 it("rejects malformed filters, conflicting ranges, unknown keys and invalid cursors",()=>{for(const input of [{city:"x".repeat(101)},{pincode:"123"},{min:"100",max:"10"},{sort:"dangerous"},{q:["one","two"]},{extra:"value"},{cursor:"not-json"},{sort:"price",cursor:nextCursor(provider,"name")}]) expect(parseFilters(input)).toBeNull();});
});
