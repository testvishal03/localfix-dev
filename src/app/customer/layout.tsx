import { requireRole } from "@/modules/auth/session";
export default async function Layout({ children }: { children: React.ReactNode }) { await requireRole("customer"); return children; }
