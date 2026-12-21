import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { createClient } from "@/utils/supabase/server";
import { CHOOSE_ROLE_PATH, homeFor, isRole, onboardingFor, profileTableFor } from "@/lib/roles";

/** Sends a signed-in user to the right place for their role. */
export async function GET(request: Request) {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  const to = (path: string) => NextResponse.redirect(new URL(path, request.url));

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return to("/login");

  const { data: row } = await supabase.from("users").select("role").eq("id", user.id).single();
  const role = (row as { role?: string } | null)?.role;
  if (!isRole(role)) return to(CHOOSE_ROLE_PATH);

  const { data: profile } = await supabase.from(profileTableFor(role)).select("user_id").eq("user_id", user.id).single();
  return to(profile ? homeFor(role) : onboardingFor(role));
}
