import { AuthForm } from "@/components/auth-form";
import { getIdentity } from "@/modules/auth/session";
import { redirect } from "next/navigation";
export default async function ResetPassword() { if (!(await getIdentity())) redirect("/recover"); return <AuthForm mode="reset"/>; }
