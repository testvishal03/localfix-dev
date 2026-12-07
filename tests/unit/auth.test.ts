import { afterEach, describe, expect, it, vi } from "vitest";
import { getAppBaseUrl, getSupabaseConfig } from "../../src/lib/supabase/config";
import { credentialsSchema, onboardingSchema, profileUpdateSchema } from "../../src/modules/auth/schema";
describe("authentication input validation", () => {
  it("accepts a valid customer and provider", () => {
    expect(onboardingSchema.safeParse({ displayName: " Customer ", role: "customer" }).success).toBe(true);
    expect(onboardingSchema.safeParse({ displayName: "Provider", role: "provider" }).success).toBe(true);
  });
  it("rejects admin roles, invalid names and extra profile fields", () => {
    expect(onboardingSchema.safeParse({ displayName: "A", role: "admin" }).success).toBe(false);
    expect(onboardingSchema.safeParse({ displayName: "  ", role: "customer" }).success).toBe(false);
    expect(profileUpdateSchema.safeParse({ displayName: "A", role: "admin" }).success).toBe(false);
  });
  it("rejects invalid credentials", () => {
    expect(credentialsSchema.safeParse({ email: "bad", password: "short" }).success).toBe(false);
    expect(credentialsSchema.safeParse({ email: "user@example.com", password: "valid-password" }).success).toBe(true);
  });
});


describe("public environment validation", () => {
  afterEach(() => vi.unstubAllEnvs());
  it("accepts an explicitly public test key and local origin", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_synthetic");
    vi.stubEnv("APP_BASE_URL", "http://127.0.0.1:3000");
    expect(getSupabaseConfig().url).toBe("http://127.0.0.1:54321");
    expect(getAppBaseUrl()).toBe("http://127.0.0.1:3000");
  });
  it("rejects privileged keys and unsafe origins", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_secret_synthetic");
    vi.stubEnv("APP_BASE_URL", "http://example.com");
    expect(() => getSupabaseConfig()).toThrow();
    expect(() => getAppBaseUrl()).toThrow();
  });
});
