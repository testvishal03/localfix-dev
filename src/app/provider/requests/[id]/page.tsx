import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireRole } from "@/modules/auth/session";
import { QuoteForm } from "@/components/quote-forms";
import type { QuoteContext } from "@/modules/quotes/schema";
export default async function Page({params}:{params:Promise<{id:string}>}){const identity=await requireRole("provider");const {id}=await params;if(!z.uuid().safeParse(id).success)notFound();const {data,error}=await identity.supabase.rpc("provider_quote_context",{p_request:id});if(error)throw new Error("Request unavailable");if(!data)notFound();const context=data as QuoteContext;return <main id="main" className="dashboard"><div className="container narrow"><Link href="/provider/requests" className="text-link">← Invited requests</Link><section className="profile-card"><h1>{context.currentQuote?"Revise quotation":"Prepare quotation"}</h1><p>Service: {context.service} · Locality: {context.locality}</p><p>{context.description}</p><p>Request revision {context.revision}. Address and contact details are private.</p><QuoteForm context={context} keyValue={crypto.randomUUID()}/></section></div></main>}
