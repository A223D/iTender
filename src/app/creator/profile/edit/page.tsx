import { CreatorPageHeader } from "@/components/creator/creator-shell";
import { CreatorProfileForm } from "@/components/creator/profile-form";
import { toInitialProfile } from "@/lib/creator-profile";
import { requireRole } from "@/lib/session";

export default async function EditCreatorProfilePage() {
  const { supabase, user } = await requireRole("creator");

  const [{ data: userRow }, { data: profile }] = await Promise.all([
    supabase.from("users").select("name, city").eq("id", user.id).single(),
    supabase.from("creator_profiles").select("*").eq("user_id", user.id).single(),
  ]);

  return (
    <>
      <CreatorPageHeader title="Edit profile" backHref="/creator/profile" />
      <CreatorProfileForm mode="edit" userId={user.id} initial={toInitialProfile(userRow, profile as Record<string, unknown> | null)} />
    </>
  );
}
