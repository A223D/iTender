import { describe, it, expect } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

import { postSignInPath, signInUser } from "@/lib/user-auth";

/**
 * In-memory stand-in for the queries signInUser makes. Records writes so
 * tests can assert nothing existing was overwritten.
 */
function fakeSupabase({ userRow, profiles = [] }: { userRow: { role: string } | null; profiles?: string[] }) {
  const writes: { table: string; op: "upsert" | "update"; row: Record<string, unknown>; options?: unknown }[] = [];

  const query = (table: string) => {
    const chain = {
      select: () => chain,
      eq: () => chain,
      single: async () => {
        if (table === "users") return { data: userRow, error: userRow ? null : { code: "PGRST116" } };
        return { data: profiles.includes(table) ? { user_id: "u1" } : null, error: null };
      },
      upsert: async (row: Record<string, unknown>, options: unknown) => {
        writes.push({ table, op: "upsert", row, options });
        return { data: null, error: null };
      },
      update: (row: Record<string, unknown>) => {
        writes.push({ table, op: "update", row });
        return { eq: async () => ({ data: null, error: null }) };
      },
    };
    return chain;
  };

  return { client: { from: query } as unknown as SupabaseClient, writes };
}

const USER = { id: "u1", email: "maya@example.com", user_metadata: { full_name: "Maya Okafor" } };

describe("signInUser", () => {
  it("creates a creator account when a new person signs up as a creator", async () => {
    const { client, writes } = fakeSupabase({ userRow: null });
    const result = await signInUser(client, USER, "creator");

    expect(result).toEqual({ kind: "ok", role: "creator", hasProfile: false, isNewUser: true });
    expect(writes).toHaveLength(1);
    expect(writes[0]).toMatchObject({ table: "users", op: "upsert", row: { id: "u1", role: "creator", name: "Maya Okafor" } });
    expect(writes[0].options).toMatchObject({ onConflict: "id", ignoreDuplicates: true });
  });

  it("creates a business account when a new person signs up as a business", async () => {
    const { client, writes } = fakeSupabase({ userRow: null });
    const result = await signInUser(client, USER, "business");
    expect(result).toMatchObject({ kind: "ok", role: "business", isNewUser: true });
    expect(writes[0].row).toMatchObject({ role: "business" });
  });

  it("upgrades a 'pending' row from the old mobile app instead of inserting", async () => {
    const { client, writes } = fakeSupabase({ userRow: { role: "pending" } });
    const result = await signInUser(client, USER, "creator");
    expect(result).toMatchObject({ kind: "ok", role: "creator", isNewUser: true });
    expect(writes).toEqual([{ table: "users", op: "update", row: { role: "creator" } }]);
  });

  it("signs an existing creator in without writing anything", async () => {
    const { client, writes } = fakeSupabase({ userRow: { role: "creator" }, profiles: ["creator_profiles"] });
    const result = await signInUser(client, USER, null);
    expect(result).toEqual({ kind: "ok", role: "creator", hasProfile: true, isNewUser: false });
    expect(writes).toEqual([]);
  });

  it("checks the profile table that matches the role", async () => {
    const { client } = fakeSupabase({ userRow: { role: "business" }, profiles: ["creator_profiles"] });
    const result = await signInUser(client, USER, null);
    expect(result).toMatchObject({ role: "business", hasProfile: false });
  });

  it("refuses the other role for an existing account, without converting it", async () => {
    const { client, writes } = fakeSupabase({ userRow: { role: "business" } });
    const result = await signInUser(client, USER, "creator");
    expect(result).toEqual({ kind: "conflict", existingRole: "business" });
    expect(writes).toEqual([]);
  });

  it("asks a brand-new person who didn't pick a role to choose one", async () => {
    const { client, writes } = fakeSupabase({ userRow: null });
    expect(await signInUser(client, USER, null)).toEqual({ kind: "choose_role" });
    expect(writes).toEqual([]);
  });

  it("falls back to the email prefix when there is no display name", async () => {
    const { client, writes } = fakeSupabase({ userRow: null });
    await signInUser(client, { id: "u1", email: "hello@shop.co", user_metadata: {} }, "business");
    expect(writes[0].row).toMatchObject({ name: "hello" });
  });
});

describe("postSignInPath", () => {
  it("routes by role and onboarding state", () => {
    expect(postSignInPath({ kind: "ok", role: "creator", hasProfile: true, isNewUser: false })).toBe("/creator");
    expect(postSignInPath({ kind: "ok", role: "creator", hasProfile: false, isNewUser: true })).toBe("/onboarding/creator");
    expect(postSignInPath({ kind: "ok", role: "business", hasProfile: true, isNewUser: false })).toBe("/dashboard");
    expect(postSignInPath({ kind: "ok", role: "business", hasProfile: false, isNewUser: false })).toBe("/onboarding/business");
    expect(postSignInPath({ kind: "choose_role" })).toBe("/welcome");
  });
});
