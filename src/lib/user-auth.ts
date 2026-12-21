import type { SupabaseClient, User } from "@supabase/supabase-js";

export type BusinessSignInResult =
  | { kind: "business"; hasProfile: boolean; isNewUser: boolean }
  /** The account belongs to a creator (mobile app). The web app is business-only. */
  | { kind: "creator" };

/**
 * Runs after every successful web sign-in (OAuth callback and email OTP).
 *
 * - Creators are never converted: the web app is business-only, and web and
 *   mobile share one Supabase project.
 * - A `users` row is created only for brand-new accounts. Existing rows are
 *   left alone, so the brand name saved during onboarding is not overwritten
 *   by the Google display name on the next sign-in.
 */
export async function signInBusinessUser(
  supabase: SupabaseClient,
  user: Pick<User, "id" | "email" | "user_metadata">,
): Promise<BusinessSignInResult> {
  const { data: existing } = await supabase.from("users").select("role").eq("id", user.id).single();
  const existingRole = (existing as { role?: string } | null)?.role;

  if (existingRole === "creator") {
    return { kind: "creator" };
  }

  const isNewUser = !existing;
  if (isNewUser) {
    // ignoreDuplicates: never overwrite a row created concurrently (e.g. a double callback).
    await supabase.from("users").upsert(
      {
        id: user.id,
        role: "business",
        name: user.user_metadata?.full_name ?? user.email?.split("@")[0] ?? "",
        email: user.email ?? "",
      },
      { onConflict: "id", ignoreDuplicates: true },
    );
  }

  const { data: profile } = await supabase
    .from("business_profiles")
    .select("user_id")
    .eq("user_id", user.id)
    .single();

  return { kind: "business", hasProfile: !!profile, isNewUser };
}

export function postAuthRedirect(hasProfile: boolean): string {
  return hasProfile ? "/dashboard" : "/onboarding/business";
}

/** Query value for /login?error=… when a creator account tries the business web app. */
export const CREATOR_ACCOUNT_ERROR = "creator_account";
