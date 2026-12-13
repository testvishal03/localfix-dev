import { requireRole } from "@/modules/auth/session";
import { WorkspaceShell } from "@/components/workspace-shell";
export default async function Layout({ children }: { children: React.ReactNode }) { await requireRole("provider"); return <WorkspaceShell role="provider">{children}</WorkspaceShell>; }
