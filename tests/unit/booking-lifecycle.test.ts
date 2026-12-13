import { describe, expect, it } from "vitest";
import { availableActions, transitionSchema } from "@/modules/bookings/lifecycle";
describe("booking lifecycle",()=>{
 it("limits actions by role and state",()=>{expect(availableActions("customer","pending_confirmation")).toEqual(["cancel"]);expect(availableActions("provider","confirmed")).toEqual(["start","cancel"]);expect(availableActions("customer","work_done")).toEqual(["complete","dispute"]);expect(availableActions("provider","completed")).toEqual([])});
 it("requires bounded reasons for cancellations",()=>{const v={key:"10000000-0000-4000-8000-000000000001",bookingId:"10000000-0000-4000-8000-000000000002",revision:0,action:"cancel",reason:""};expect(transitionSchema.safeParse(v).success).toBe(false);expect(transitionSchema.safeParse({...v,reason:"Schedule changed"}).success).toBe(true);expect(transitionSchema.safeParse({...v,action:"confirm",reason:"unexpected"}).success).toBe(false)});
});
