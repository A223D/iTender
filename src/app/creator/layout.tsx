import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AppShell } from "@/components/layout/app-shell";
import { NotificationListener } from "@/components/notifications/notification-listener";
import { realName } from "@/lib/person-name";
import { NO_INDEX_METADATA } from "@/lib/seo";
import { requireRole } from "@/lib/session";

export const metadata: Metadata = {
  ...NO_INDEX_METADATA,
  title: "Scout for creators",
  description: "Find paid collabs with local businesses.",
};

export default async function CreatorLayout({ children }: { children: React.ReactNode }) {
  // Creator-only area: businesses are sent to their own home.
  const { supabase, user } = await requireRole("creator");

  const [{ data: profile }, { data: userRow }, { data: unread }] = await Promise.all([
    supabase.from("creator_profiles").select("user_id, profile_photo_url").eq("user_id", user.id).single(),
    supabase.from("users").select("name, email").eq("id", user.id).single(),
    supabase.rpc("get_unread_counts", { p_user_id: user.id }),
  ]);

  if (!profile) redirect("/onboarding/creator");

  const unreadCount = ((unread ?? []) as { unread_count: number }[]).reduce((sum, r) => sum + Number(r.unread_count), 0);

  return (
    <>
      <NotificationListener userId={user.id} role="creator" />
      <AppShell
        role="creator"
        identity={{ name: realName(userRow?.name, userRow?.email, "Your profile"), photoUrl: profile.profile_photo_url ?? null }}
        unreadCount={unreadCount}
      >
        {children}
      </AppShell>
    </>
  );
}
