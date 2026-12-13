"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BriefcaseBusiness, CalendarDays, ClipboardList, Compass, FileText, House, MapPin, ShieldCheck, UserRound } from "lucide-react";
import type { Role } from "@/modules/auth/session";

const workspaces = {
 customer: { title: "Your home", caption: "CUSTOMER SPACE", links: [{href:"/customer",label:"My requests",icon:ClipboardList},{href:"/services",label:"Find a professional",icon:Compass},{href:"/customer/bookings",label:"My bookings",icon:CalendarDays},{href:"/customer/addresses",label:"My addresses",icon:MapPin}] },
 provider: { title: "Your business", caption: "PROFESSIONAL SPACE", links: [{href:"/provider",label:"My profile",icon:UserRound},{href:"/provider/requests",label:"Invited requests",icon:ClipboardList},{href:"/provider/quotes",label:"My quotations",icon:FileText},{href:"/provider/bookings",label:"My bookings",icon:CalendarDays}] },
 admin: { title: "Administration", caption: "ADMINISTRATOR SPACE", links: [{href:"/admin",label:"Provider review",icon:ShieldCheck}] },
} as const;
export function WorkspaceShell({role,children}:{role:Role;children:React.ReactNode}) {
 const pathname=usePathname();const workspace=workspaces[role];const Icon=role==="customer"?House:role==="provider"?BriefcaseBusiness:ShieldCheck;
 return <div className={`workspace workspace-${role}`}><aside className="workspace-sidebar"><div className="workspace-title"><span className="workspace-icon"><Icon size={20} aria-hidden="true"/></span><div><span>{workspace.caption}</span><strong>{workspace.title}</strong></div></div><nav className="workspace-nav" aria-label={`${workspace.title} navigation`}>{workspace.links.map(({href,label,icon:NavIcon})=>{const active=href===(role==="customer"?"/customer":role==="provider"?"/provider":"/admin")?pathname===href:pathname===href||pathname.startsWith(`${href}/`);return <Link key={href} href={href} aria-current={active?"page":undefined}><NavIcon size={18} aria-hidden="true"/><span>{label}</span></Link>})}</nav><p className="workspace-note">{role==="customer"?"Find help, compare quotes and keep track of your bookings.":role==="provider"?"Manage your services, requests and work in one place.":"Review professional applications and record decisions."}</p></aside><div className="workspace-content">{children}</div></div>;
}
