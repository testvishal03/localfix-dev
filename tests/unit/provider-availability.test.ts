import { describe,it,expect } from "vitest";
import { parseAvailability } from "@/modules/providers/availability";
describe("professional availability",()=>{
 it("restores a structured schedule and notes",()=>{expect(parseAvailability("Monday, Friday: 09:00-17:00 (India time). By appointment")).toEqual({days:["Monday","Friday"],start:"09:00",end:"17:00",notes:"By appointment"})});
 it("preserves older free-text schedules",()=>{expect(parseAvailability("Weekdays, call ahead").notes).toBe("Weekdays, call ahead")});
});
