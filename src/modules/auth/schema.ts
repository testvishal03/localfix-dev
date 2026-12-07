import { z } from "zod";
export const credentialsSchema = z.object({ email: z.string().trim().email().max(254), password: z.string().min(8).max(72) });
export const emailSchema = z.object({ email: z.string().trim().email().max(254) });
export const passwordSchema = z.object({ password: z.string().min(8).max(72) });
export const onboardingSchema = z.object({ displayName: z.string().trim().min(1).max(100), role: z.enum(["customer", "provider"]) }).strict();
export const profileUpdateSchema = z.object({ displayName: z.string().trim().min(1).max(100) }).strict();
export type AuthState = { message?: string; success?: boolean };
