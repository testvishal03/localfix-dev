"use client";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { providers } from "@/lib/demo-data";
import { ProviderCard } from "@/components/provider-card";
import { Button } from "@/components/ui/button";
export function SearchPreview() {
 const [query,setQuery]=useState(""); const [service,setService]=useState("all");
 const results=useMemo(()=>providers.filter(p => (service === "all" || p.service === service) && `${p.name} ${p.locality} ${p.service}`.toLowerCase().includes(query.trim().toLowerCase())),[query,service]);
 return <><div className="search-panel"><div className="field"><label htmlFor="search">Search examples</label><div className="input-icon"><Search size={18} aria-hidden="true"/><input id="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Service or locality" /></div></div><div className="field"><label htmlFor="service">Service</label><select id="service" value={service} onChange={e=>setService(e.target.value)}><option value="all">All services</option><option>Electrical</option><option>Plumbing</option></select></div></div><p className="results-note" role="status">{results.length} example {results.length === 1 ? "profile" : "profiles"} shown</p>{results.length ? <div className="provider-grid">{results.map(p=><ProviderCard key={p.slug} provider={p}/>)}</div> : <div className="empty-state"><h3>No examples match</h3><p>Try a different service or search term.</p><Button variant="secondary" onClick={()=>{setQuery("");setService("all");}}>Clear filters</Button></div>}</>;
}
