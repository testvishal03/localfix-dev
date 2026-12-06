"use client";
import Link from "next/link";
import { Menu, Moon, Sun, Wrench } from "lucide-react";
import { useEffect, useSyncExternalStore } from "react";

function subscribe(callback: () => void) { window.addEventListener("storage", callback); window.addEventListener("localfix-theme", callback); return () => { window.removeEventListener("storage", callback); window.removeEventListener("localfix-theme", callback); }; }
function getTheme() { const saved = localStorage.getItem("localfix-theme"); return saved ? saved === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches; }
export function SiteHeader() {
  const dark = useSyncExternalStore(subscribe, getTheme, () => false);
  useEffect(() => { document.documentElement.dataset.theme = dark ? "dark" : "light"; }, [dark]);
  function toggleTheme() { localStorage.setItem("localfix-theme", dark ? "light" : "dark"); window.dispatchEvent(new Event("localfix-theme")); }
  const links = <><Link href="/services">Explore services</Link><Link href="/#how-it-works">How it works</Link><Link href="/provider">For professionals</Link></>;
  return <header className="site-header"><div className="container header-inner"><Link className="brand" href="/" aria-label="LocalFix home"><span className="brand-mark"><Wrench size={19} aria-hidden="true" /></span>LocalFix<span className="brand-dot">.</span></Link><nav className="desktop-nav" aria-label="Main navigation">{links}</nav><div className="header-actions"><button className="icon-button" onClick={toggleTheme} aria-label={dark ? "Switch to light theme" : "Switch to dark theme"} title={dark ? "Switch to light theme" : "Switch to dark theme"}>{dark ? <Sun size={19}/> : <Moon size={19}/>}</button><Link href="/sign-in" className="desktop-signin">Sign in</Link><Link className="button button-primary header-cta" href="/services">Find a professional <span aria-hidden="true">&rarr;</span></Link><details className="mobile-menu"><summary aria-label="Open navigation"><Menu size={22}/></summary><nav aria-label="Mobile navigation">{links}<Link href="/sign-in">Sign in</Link><Link href="/sign-up">Create account</Link></nav></details></div></div></header>;
}
