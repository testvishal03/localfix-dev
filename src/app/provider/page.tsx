import Link from "next/link";
import { ProviderForm } from "@/components/provider-forms";
import { signOut } from "@/modules/auth/actions";
import { requireRole } from "@/modules/auth/session";
import type { ProviderDetails } from "@/modules/providers/schema";
export default async function Page() {
  const identity = await requireRole("provider");
  const [profile, services, categories] = await Promise.all([identity.supabase.rpc("own_provider_details"), identity.supabase.from("services").select("id,name,category_id").order("name"), identity.supabase.from("service_categories").select("id,name").order("name")]);
  return <main id="main" className="dashboard"><div className="container narrow"><span className="eyebrow">Provider workspace</span><div className="dash-heading"><div><h1>Professional profile</h1><p>Manage your profile and request a manual review.</p></div></div><form action={signOut}><button className="button button-secondary">Sign out</button></form><p><Link href="/provider/requests" className="text-link">View invited requests</Link></p><p><Link href="/provider/quotes" className="text-link">Quotation history</Link></p><p><Link href="/provider/bookings" className="text-link">View bookings</Link></p><section className="profile-card"><h2>Profile and verification</h2>{profile.error || services.error || categories.error ? <p role="alert">Profile information is unavailable. Please try again later.</p> : <ProviderForm details={profile.data as ProviderDetails | null} services={services.data ?? []} categories={categories.data ?? []}/>}</section></div></main>;
}
