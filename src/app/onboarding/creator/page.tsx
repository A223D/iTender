import { redirect } from "next/navigation";

import { CreatorProfileForm } from "@/components/creator/profile-form";
import { toInitialProfile } from "@/lib/creator-profile";
import { realName } from "@/lib/person-name";
import { requireRole } from "@/lib/session";

export default async function CreatorOnboardingPage() {
  const { supabase, user } = await requireRole("creator");

  const [{ data: userRow }, { data: profile }] = await Promise.all([
    supabase.from("users").select("name, city").eq("id", user.id).single(),
    supabase.from("creator_profiles").select("*").eq("user_id", user.id).maybeSingle(),
  ]);

  // Already onboarded (e.g. from the old mobile app): go straight to the feed.
  if (profile) redirect("/creator");

  const fallbackName = (user.user_metadata?.full_name as string | undefined) ?? "";

  return (
    <main className="min-h-screen">
      <CreatorProfileForm mode="onboarding" userId={user.id} initial={toInitialProfile(userRow && { ...userRow, name: realName(userRow.name, user.email) }, null, fallbackName)} />
    </main>
  );
}
