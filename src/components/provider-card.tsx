import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import type { providers } from "@/lib/demo-data";
type Provider = (typeof providers)[number];
export function ProviderCard({ provider }: { provider: Provider }) { return <article className="provider-card"><div className="provider-top"><span className="avatar" aria-hidden="true">{provider.initials}</span><span className="demo-tag">Example profile</span></div><h3>{provider.name}</h3><p>{provider.service} services</p><div className="provider-bottom"><span><MapPin size={15} aria-hidden="true"/> {provider.locality}</span><Link href={`/providers/${provider.slug}`} aria-label={`View ${provider.name} example profile`}>View profile <ArrowUpRight size={16} aria-hidden="true"/></Link></div></article>; }
