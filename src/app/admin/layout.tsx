import { requireRole } from "@/modules/auth/session";
import { WorkspaceShell } from "@/components/workspace-shell";
export default async function Layout({ children }: { children: React.ReactNode }) { await requireRole("admin"); return <WorkspaceShell role="admin">{children}</WorkspaceShell>; }
