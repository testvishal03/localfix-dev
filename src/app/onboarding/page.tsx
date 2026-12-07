import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { getIdentity } from "@/modules/auth/session";
export default async function Onboarding() { const identity=await getIdentity(); if (!identity) redirect("/sign-in"); if (identity.profile) { if (identity.profile.account_status !== "active") redirect("/access-denied"); const role=identity.profile.role; if (role === "customer" || role === "provider" || role === "admin") redirect(`/${role}`); redirect("/access-denied"); } return <AuthForm mode="onboarding"/>; }
