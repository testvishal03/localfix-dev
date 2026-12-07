import { AuthForm } from "@/components/auth-form";
export default async function SignIn({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const { notice } = await searchParams;
  const messages: Record<string, string> = { "invalid-link": "This link is invalid or expired. Please request a new one.", "password-updated": "Your password has been updated. Please sign in.", "signout-failed": "Sign-out could not be completed. Please try again." };
  return <AuthForm mode="sign-in" notice={notice && Object.hasOwn(messages, notice) ? messages[notice] : undefined}/>;
}
