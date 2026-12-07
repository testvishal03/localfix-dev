"use client";
import Link from "next/link";
import { useActionState } from "react";
import { signIn, signUp, requestRecovery, updatePassword, onboard } from "@/modules/auth/actions";
const actions = { "sign-in": signIn, "sign-up": signUp, recovery: requestRecovery, reset: updatePassword, onboarding: onboard };
export function AuthForm({ mode, notice }: { mode: keyof typeof actions; notice?: string }) {
 const [state, action, pending] = useActionState(actions[mode], {});
 const signup=mode === "sign-up"; const signin=mode === "sign-in"; const recovery=mode === "recovery"; const reset=mode === "reset"; const onboarding=mode === "onboarding";
 const title = signup ? "Create your account" : signin ? "Sign in to LocalFix" : recovery ? "Recover your account" : reset ? "Choose a new password" : "Complete your profile";
 return <main id="main" className="auth-wrap"><div className="auth-intro"><span className="eyebrow">A better way to get things done</span><h1>{signin ? "Welcome back." : "Let's get started."}</h1><p>Thoughtful work starts with a clear conversation.</p><div className="auth-quote">Good work.<br/>A little more peace of mind.</div></div><section className="auth-card"><h2>{title}</h2>{notice && <p role="status">{notice}</p>}<p>{signup ? "Confirm your email, then choose whether you are a customer or a professional." : onboarding ? "Choose your account type once. Provider verification is a separate review." : recovery ? "We will send a recovery link if an account exists." : ""}</p>
 <form action={action}><fieldset disabled={pending}>
 {(signin || signup || recovery) && <div className="field"><label htmlFor="email">Email address</label><input id="email" name="email" type="email" autoComplete="email" required maxLength={254} aria-describedby="auth-message" /></div>}
 {(signin || signup || reset) && <div className="field"><label htmlFor="password">Password</label><input id="password" name="password" type="password" autoComplete={signin ? "current-password" : "new-password"} required minLength={8} maxLength={72} aria-describedby="auth-message" /></div>}
 {onboarding && <><div className="field"><label htmlFor="displayName">Display name</label><input id="displayName" name="displayName" required maxLength={100} aria-describedby="auth-message" /></div><div className="field"><label htmlFor="role">Account type</label><select id="role" name="role" required defaultValue=""><option value="" disabled>Select account type</option><option value="customer">Customer</option><option value="provider">Independent professional</option></select></div></>}
 <p id="auth-message" role={state.success ? "status" : "alert"} aria-live="polite">{state.message}</p><button className="button button-primary full-width" type="submit">{pending ? "Please wait..." : signup ? "Create account" : signin ? "Sign in" : recovery ? "Send recovery link" : reset ? "Update password" : "Continue"}</button></fieldset></form>
 {signin && <p className="auth-switch"><Link href="/recover">Forgot your password?</Link> ? <Link href="/sign-up">Create an account</Link></p>}{signup && <p className="auth-switch">Already have an account? <Link href="/sign-in">Sign in</Link></p>}
 </section></main>;
}
