import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { getIdentity } from "@/modules/auth/session";
import "./globals.css";
export const metadata: Metadata = { title: "LocalFix | Find local experts", description: "A more considered way to find local help for your home." };
export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { const identity=await getIdentity().catch(()=>null);const profile=identity?.profile?.account_status==="active"?identity.profile:null; return <html lang="en" suppressHydrationWarning><body suppressHydrationWarning><a className="skip-link" href="#main">Skip to content</a><SiteHeader role={profile?.role??null} displayName={profile?.display_name??null}/>{children}<SiteFooter/></body></html>; }
