import { PreviewDashboard } from "@/components/preview-dashboard";
import { requireRole } from "@/modules/auth/session";
export default async function Page() { await requireRole("admin"); return <PreviewDashboard role="admin"/>; }
