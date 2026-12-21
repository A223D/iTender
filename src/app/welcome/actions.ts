"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { createClient } from "@/utils/supabase/server";
import { isRole, onboardingFor } from "@/lib/roles";
import { assignRole } from "@/lib/user-auth";

/** Sets the role for a signed-in user who has none yet. Never changes an existing role. */
export async function chooseRole(formData: FormData) {
  const role = formData.get("role");
  if (!isRole(role)) redirect("/welcome");

  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: existing } = await supabase.from("users").select("role").eq("id", user.id).single();
  if (isRole((existing as { role?: string } | null)?.role)) redirect("/home");

  await assignRole(supabase, user, role, existing);
  redirect(onboardingFor(role));
}
