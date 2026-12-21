import { describe, it, expect } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

import { postAuthRedirect, signInBusinessUser } from "@/lib/user-auth";

/**
 * Minimal in-memory stand-in for the two Supabase queries signInBusinessUser
 * makes. Records every upsert so tests can assert nothing was overwritten.
 */
function fakeSupabase({ userRow, hasProfile }: { userRow: { role: string } | null; hasProfile: boolean }) {
  const upserts: { table: string; row: Record<string, unknown>; options: unknown }[] = [];

  const query = (table: string) => {
    const chain = {
      select: () => chain,
      eq: () => chain,
      single: async () => {
        if (table === "users") return { data: userRow, error: userRow ? null : { code: "PGRST116" } };
        if (table === "business_profiles") return { data: hasProfile ? { user_id: "u1" } : null, error: null };
        return { data: null, error: null };
      },
      upsert: async (row: Record<string, unknown>, options: unknown) => {
        upserts.push({ table, row, options });
        return { data: null, error: null };
      },
    };
    return chain;
  };

  return { client: { from: query } as unknown as SupabaseClient, upserts };
}

const USER = { id: "u1", email: "owner@bloom.cafe", user_metadata: { full_name: "Maya Okafor" } };

describe("signInBusinessUser", () => {
  it("creates a business row for a brand-new account and sends it to onboarding", async () => {
    const { client, upserts } = fakeSupabase({ userRow: null, hasProfile: false });

    const result = await signInBusinessUser(client, USER);

    expect(result).toEqual({ kind: "business", hasProfile: false, isNewUser: true });
    expect(upserts).toHaveLength(1);
    expect(upserts[0].table).toBe("users");
    expect(upserts[0].row).toMatchObject({ id: "u1", role: "business", name: "Maya Okafor", email: "owner@bloom.cafe" });
    // Never overwrite a row that appeared concurrently.
    expect(upserts[0].options).toMatchObject({ onConflict: "id", ignoreDuplicates: true });
  });

  it("falls back to the email prefix when there is no display name", async () => {
    const { client, upserts } = fakeSupabase({ userRow: null, hasProfile: false });
    await signInBusinessUser(client, { id: "u1", email: "hello@shop.co", user_metadata: {} });
    expect(upserts[0].row).toMatchObject({ name: "hello" });
  });

  it("does not touch an existing business row (keeps the onboarding brand name)", async () => {
    const { client, upserts } = fakeSupabase({ userRow: { role: "business" }, hasProfile: true });

    const result = await signInBusinessUser(client, USER);

    expect(result).toEqual({ kind: "business", hasProfile: true, isNewUser: false });
    expect(upserts).toEqual([]);
  });

  it("refuses creator accounts without converting them to business", async () => {
    const { client, upserts } = fakeSupabase({ userRow: { role: "creator" }, hasProfile: false });

    const result = await signInBusinessUser(client, USER);

    expect(result).toEqual({ kind: "creator" });
    expect(upserts).toEqual([]);
  });
});

describe("postAuthRedirect", () => {
  it("sends users with a profile to the dashboard and others to onboarding", () => {
    expect(postAuthRedirect(true)).toBe("/dashboard");
    expect(postAuthRedirect(false)).toBe("/onboarding/business");
  });
});
