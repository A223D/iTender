/**
 * Account roles. Every account is either a creator or a business, never both.
 * The role is chosen once at sign-up and stored in `users.role`. To switch,
 * a person deletes their account and signs up again.
 */

export const ROLES = ["creator", "business"] as const;
export type Role = (typeof ROLES)[number];

export function isRole(value: unknown): value is Role {
  return value === "creator" || value === "business";
}

export const ROLE_LABEL: Record<Role, string> = {
  creator: "Creator",
  business: "Business",
};

/** Where a signed-in, onboarded user of this role lands. */
export function homeFor(role: Role): string {
  return role === "creator" ? "/creator" : "/dashboard";
}

/** Where a signed-in user of this role goes before they have a profile. */
export function onboardingFor(role: Role): string {
  return role === "creator" ? "/onboarding/creator" : "/onboarding/business";
}

/** Profile table that marks a role as "onboarded". */
export function profileTableFor(role: Role): "creator_profiles" | "business_profiles" {
  return role === "creator" ? "creator_profiles" : "business_profiles";
}

/** Page where a signed-in user without a role picks one. */
export const CHOOSE_ROLE_PATH = "/welcome";

/**
 * Which role owns a path, for route guards. Shared/public paths return null.
 * `/creators/[id]` (no trailing "s" match issue) is the business view of a
 * creator profile, so it belongs to the business area.
 */
export function roleForPath(pathname: string): Role | null {
  const startsWith = (prefix: string) => pathname === prefix || pathname.startsWith(prefix + "/");
  if (startsWith("/creator") || startsWith("/onboarding/creator")) return "creator";
  if (
    startsWith("/dashboard") ||
    startsWith("/campaigns") ||
    startsWith("/matches") ||
    startsWith("/creators") ||
    startsWith("/settings") ||
    startsWith("/onboarding/business")
  ) {
    return "business";
  }
  return null;
}

/**
 * Decides what happens after authentication, given what the database says
 * and which role (if any) the person picked on the sign-in page.
 *
 * - Existing role + no pick, or a matching pick → continue as that role.
 * - Existing role + a different pick → conflict (one role per email).
 * - No role yet + a pick → create the account with the picked role.
 * - No role yet + no pick → ask them to choose.
 *
 * `existingRole` of `"pending"` (written by the retired mobile app mid sign-up)
 * or any unknown value is treated as "no role yet".
 */
export type SignInDecision =
  | { kind: "continue"; role: Role }
  | { kind: "create"; role: Role }
  | { kind: "conflict"; existingRole: Role; requestedRole: Role }
  | { kind: "choose_role" };

export function decideSignIn(existingRole: unknown, requestedRole: Role | null): SignInDecision {
  if (isRole(existingRole)) {
    if (requestedRole && requestedRole !== existingRole) {
      return { kind: "conflict", existingRole, requestedRole };
    }
    return { kind: "continue", role: existingRole };
  }
  if (requestedRole) return { kind: "create", role: requestedRole };
  return { kind: "choose_role" };
}

/** Query value for /login?error=… when the email belongs to the other role. */
export const ROLE_CONFLICT_ERROR = "role_conflict";

export function roleConflictMessage(existingRole: Role): string {
  const label = ROLE_LABEL[existingRole].toLowerCase();
  return `This email is already registered as a ${label} account. Sign in as a ${label}, or delete that account in Settings to start over with a different role.`;
}
