import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireRole } from "@/modules/auth/session";
import { BookingCard } from "@/components/booking-view";
import type { Booking } from "@/modules/bookings/schema";
export default async function Page({params}:{params:Promise<{id:string}>}){const identity=await requireRole("provider");const {id}=await params;if(!z.uuid().safeParse(id).success)notFound();const {data,error}=await identity.supabase.rpc("read_own_bookings",{p_id:id,p_before:null,p_before_id:null,p_limit:1});if(error)throw new Error("Booking unavailable");const booking=((data??[]) as Booking[])[0];if(!booking)notFound();return <main id="main" className="dashboard"><div className="container narrow"><Link href="/provider/bookings" className="text-link">← Your bookings</Link><h1>Booking details</h1><BookingCard booking={booking} role="provider" detail/></div></main>}
