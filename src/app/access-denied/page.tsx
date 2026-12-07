import Link from "next/link";
export default function AccessDenied() { return <main id="main" className="page-section"><div className="container empty-state"><h1>Access unavailable</h1><p>Your account cannot access this page.</p><Link className="button button-secondary" href="/">Return home</Link></div></main>; }
