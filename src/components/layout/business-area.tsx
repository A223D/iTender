import Link from "next/link";
import { redirect } from "next/navigation";

import { AppShell } from "@/components/layout/app-shell";
import { NotificationListener } from "@/components/notifications/notification-listener";
import { isProfileIncomplete, profileNudgeText } from "@/lib/profile-utils";
import { requireRole } from "@/lib/session";

/**
 * Wraps every business section (dashboard, campaigns, creators, chats,
 * profile): checks the role, runs live notifications and draws the shell.
 */
export async function BusinessArea({ children }: { children: React.ReactNode }) {
  // Business-only area: creators are sent to their own home.
  const { supabase, user } = await requireRole("business");

  const [{ data: profile }, { data: unread }] = await Promise.all([
    supabase.from("business_profiles").select("brand_name, logo_url, website_url").eq("user_id", user.id).single(),
    supabase.rpc("get_unread_counts", { p_user_id: user.id }),
  ]);

  if (!profile) redirect("/onboarding/business");

  const unreadCount = ((unread ?? []) as { unread_count: number }[]).reduce((sum, r) => sum + Number(r.unread_count), 0);

  return (
    <>
      <NotificationListener userId={user.id} role="business" />
      <AppShell
        role="business"
        identity={{ name: profile.brand_name, photoUrl: profile.logo_url }}
        unreadCount={unreadCount}
        notice={
          isProfileIncomplete(profile) ? (
            <Link href="/onboarding/business" className="block rounded-xl border border-danger/30 px-3 py-3 transition-colors hover:bg-tile">
              <p className="text-xs font-semibold text-danger">Complete your profile</p>
              <p className="mt-0.5 text-xs text-fg-muted">{profileNudgeText(profile)}</p>
            </Link>
          ) : null
        }
      >
        {children}
      </AppShell>
    </>
  );
}
