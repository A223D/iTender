import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { createClient } from "@/utils/supabase/server";
import { CHOOSE_ROLE_PATH, homeFor, isRole, type Role } from "@/lib/roles";

/**
 * For server components/layouts in a role's area. Returns the Supabase client,
 * user and role, or redirects:
 *   - signed out            → /login
 *   - no role yet           → /welcome (choose a role)
 *   - the other role's area → that role's home
 */
export const requireRole = cache(async function requireRole(role: Role) {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: row } = await supabase.from("users").select("role").eq("id", user.id).single();
  const actual = (row as { role?: string } | null)?.role;

  if (!isRole(actual)) redirect(CHOOSE_ROLE_PATH);
  if (actual !== role) redirect(homeFor(actual));

  return { supabase, user, role: actual };
});
