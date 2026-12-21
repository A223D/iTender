import type { SupabaseClient, User } from "@supabase/supabase-js";

import { decideSignIn, homeFor, onboardingFor, profileTableFor, type Role, CHOOSE_ROLE_PATH } from "@/lib/roles";

export type SignInResult =
  | { kind: "ok"; role: Role; hasProfile: boolean; isNewUser: boolean }
  /** The email already belongs to an account with the other role. */
  | { kind: "conflict"; existingRole: Role }
  /** Authenticated but no role yet, and none was picked: ask on /welcome. */
  | { kind: "choose_role" };

type AuthUser = Pick<User, "id" | "email" | "user_metadata">;

function displayName(user: AuthUser) {
  return (
    (user.user_metadata?.full_name as string | undefined) ??
    (user.user_metadata?.display_name as string | undefined) ??
    user.email?.split("@")[0] ??
    ""
  );
}

/**
 * Gives a user without a role the given role. Never changes an existing
 * creator/business role (one role per email). Returns whether a row was
 * created or updated.
 */
export async function assignRole(supabase: SupabaseClient, user: AuthUser, role: Role, existingRow: unknown) {
  if (existingRow) {
    // Row exists without a real role (e.g. "pending" from the retired mobile app).
    await supabase.from("users").update({ role }).eq("id", user.id);
  } else {
    // ignoreDuplicates: never overwrite a row created concurrently (e.g. a double callback).
    await supabase
      .from("users")
      .upsert(
        { id: user.id, role, name: displayName(user), email: user.email ?? "" },
        { onConflict: "id", ignoreDuplicates: true },
      );
  }
}

/**
 * Runs after every successful sign-in (OAuth callback and email OTP).
 *
 * `requestedRole` is the role picked on the sign-in page, or null when the
 * person just signed in without picking. Existing rows are never overwritten,
 * so names saved during onboarding survive later sign-ins.
 */
export async function signInUser(
  supabase: SupabaseClient,
  user: AuthUser,
  requestedRole: Role | null,
): Promise<SignInResult> {
  const { data: existing } = await supabase.from("users").select("role").eq("id", user.id).single();
  const decision = decideSignIn((existing as { role?: string } | null)?.role, requestedRole);

  if (decision.kind === "conflict") return { kind: "conflict", existingRole: decision.existingRole };
  if (decision.kind === "choose_role") return { kind: "choose_role" };

  const isNewUser = decision.kind === "create";
  if (isNewUser) await assignRole(supabase, user, decision.role, existing);

  const { data: profile } = await supabase
    .from(profileTableFor(decision.role))
    .select("user_id")
    .eq("user_id", user.id)
    .single();

  return { kind: "ok", role: decision.role, hasProfile: !!profile, isNewUser };
}

/** Where to send someone after sign-in. Conflicts are handled by the caller. */
export function postSignInPath(result: Exclude<SignInResult, { kind: "conflict" }>): string {
  if (result.kind === "choose_role") return CHOOSE_ROLE_PATH;
  return result.hasProfile ? homeFor(result.role) : onboardingFor(result.role);
}
