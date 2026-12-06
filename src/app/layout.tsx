import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import "./globals.css";
export const metadata: Metadata = { title: "LocalFix | Find local experts", description: "A more considered way to find local help for your home." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en" suppressHydrationWarning><body><a className="skip-link" href="#main">Skip to content</a><SiteHeader/>{children}<SiteFooter/></body></html>; }
