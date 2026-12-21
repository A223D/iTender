import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";

import { CampaignCard } from "@/components/dashboard/campaign-card";
import { BusinessSidebar } from "@/components/layout/business-sidebar";
import { MobileHeader } from "@/components/layout/mobile-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { createClient } from "@/utils/supabase/server";
import { logoInitial } from "@/lib/formatters";
import { buttonVariants } from "@/components/ui/button";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams?: Promise<{ status?: string }>;
}) {
  const [cookieStore, resolvedParams] = await Promise.all([cookies(), searchParams]);
  const statusFilter = resolvedParams?.status ?? "all";
  const supabase = createClient(cookieStore);

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [
    { data: profile },
    { data: campaignRows, error: campaignsError },
    { data: unreadData },
    { data: applications },
  ] = await Promise.all([
    supabase.from("business_profiles").select("brand_name, logo_url, website_url").eq("user_id", user.id).single(),
    supabase
      .from("campaigns")
      .select("id, title, status, deadline, interested_count, content_types, description, photo_urls, created_at, compensation_type, creators_needed")
      .eq("business_id", user.id)
      .order("created_at", { ascending: false }),
    supabase.rpc("get_unread_counts", { p_user_id: user.id }),
    supabase
      .from("swipes")
      .select("campaign_id, campaigns!inner(business_id)")
      .eq("direction", "right")
      .eq("campaigns.business_id", user.id),
  ]);

  // Count real applications: the stored `interested_count` never goes down
  // (e.g. when a creator deletes their account).
  const interestedBy = new Map<string, number>();
  for (const a of applications ?? []) interestedBy.set(a.campaign_id, (interestedBy.get(a.campaign_id) ?? 0) + 1);
  const campaigns = (campaignRows ?? []).map((c) => ({ ...c, interested_count: interestedBy.get(c.id) ?? 0 }));

  const totalUnread = ((unreadData ?? []) as { unread_count: number }[])
    .reduce((sum, r) => sum + Number(r.unread_count), 0);

  if (!profile) redirect("/onboarding/business");
  if (campaignsError) {
    console.error("[dashboard] campaigns query error:", campaignsError.code, campaignsError.message);
  }

  const active = campaigns.filter((c) => c.status === "live");
  const past = campaigns.filter((c) => c.status !== "live");
  const totalInterested = campaigns.reduce((sum, c) => sum + (c.interested_count ?? 0), 0);
  const showActive = statusFilter === "all" || statusFilter === "active";
  const showPast = statusFilter === "all" || statusFilter === "past";

  const brandInitial = logoInitial(profile.brand_name);

  return (
    <div className="relative flex h-screen">

      <BusinessSidebar activePath="/dashboard" totalUnread={totalUnread} profile={profile} />

      <div className="flex min-h-0 flex-1 flex-col">

        <MobileHeader
          brandName={profile.brand_name}
          logoUrl={profile.logo_url}
          brandInitial={brandInitial}
          totalUnread={totalUnread}
          activePath="/dashboard"
        />

        <main className="flex-1 overflow-y-auto">

          {/* Sticky header */}
          <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line surface px-6 py-4 rounded-none border-t-0 border-l-0 border-r-0">
            <h1 className="text-xl font-bold text-fg">Campaigns</h1>
            <Link
              href="/campaigns/new"
              className={buttonVariants({ size: "sm" })}
            >
              + New Campaign
            </Link>
          </div>

          <div className="mx-auto max-w-7xl px-6 pb-16 pt-6">

            {/* Stats strip */}
            <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
              <div className="surface rounded-2xl px-5 py-4">
                <p className="text-3xl font-bold tabular-nums text-fg">{active.length}</p>
                <p className="mt-1 text-xs font-semibold text-fg-muted">Active Campaigns</p>
              </div>
              <div className="surface rounded-2xl px-5 py-4">
                <p className="text-3xl font-bold tabular-nums text-accent">{totalInterested}</p>
                <p className="mt-1 text-xs font-semibold text-fg-muted">Interested Creators</p>
              </div>
              <div className="surface rounded-2xl px-5 py-4">
                <p className="text-3xl font-bold tabular-nums text-fg">{totalUnread}</p>
                <p className="mt-1 text-xs font-semibold text-fg-muted">Unread Messages</p>
              </div>
              <div className="surface rounded-2xl px-5 py-4">
                <p className="text-3xl font-bold tabular-nums text-fg">{campaigns?.length ?? 0}</p>
                <p className="mt-1 text-xs font-semibold text-fg-muted">Total Campaigns</p>
              </div>
            </div>

            {/* Filter tabs */}
            {(campaigns?.length ?? 0) > 0 ? (
              <div className="mb-6 flex items-center gap-1 rounded-full surface p-1 w-fit">
                {[
                  { label: "All", value: "all", count: campaigns?.length ?? 0 },
                  { label: "Active", value: "active", count: active.length },
                  { label: "Past", value: "past", count: past.length },
                ].map((tab) => {
                  const isActive = statusFilter === tab.value;
                  return (
                    <Link
                      key={tab.value}
                      href={tab.value === "all" ? "/dashboard" : `/dashboard?status=${tab.value}`}
                      className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                        isActive
                          ? "bg-fg text-on-fg"
                          : "text-fg-muted hover:text-fg"
                      }`}
                    >
                      {tab.label}
                      <span className={`rounded-full px-1.5 py-0.5 text-xs font-bold ${
                        isActive ? "bg-on-fg/10 text-on-fg" : "bg-tile text-fg-subtle"
                      }`}>
                        {tab.count}
                      </span>
                    </Link>
                  );
                })}
              </div>
            ) : null}

            {/* Empty state */}
            {!campaigns?.length ? (
              <div className="flex flex-col items-center justify-center surface rounded-3xl px-6 py-20 text-center">
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl surface text-2xl">
                  📣
                </div>
                <h2 className="mb-1 text-lg font-semibold text-fg">No campaigns yet</h2>
                <p className="mb-6 text-sm text-fg-muted">Create your first campaign to start finding creators.</p>
                <Link
                  href="/campaigns/new"
                  className={buttonVariants({ size: "lg" })}
                >
                  Create Campaign
                </Link>
              </div>
            ) : null}

            {/* Active campaigns */}
            {showActive && active.length > 0 ? (
              <div className="mb-10">
                <div className="mb-4 flex items-center gap-3">
                  <h2 className="text-base font-semibold text-fg">Active</h2>
                  <span className="rounded-full surface px-2.5 py-0.5 text-xs font-semibold text-fg-muted">
                    {active.length}
                  </span>
                </div>
                <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))" }}>
                  {active.map((c) => (
                    <CampaignCard key={c.id} campaign={c} />
                  ))}
                </div>
              </div>
            ) : showActive && campaigns?.length ? (
              <div className="mb-10 surface rounded-2xl px-5 py-6 text-center text-sm text-fg-muted">
                No active campaigns ·{" "}
                <Link href="/campaigns/new" className="font-semibold text-fg hover:underline">
                  Create one
                </Link>
              </div>
            ) : null}

            {/* Past campaigns */}
            {showPast && past.length > 0 ? (
              <div>
                <div className="mb-4 flex items-center gap-3">
                  <h2 className="text-base font-semibold text-fg-muted">Past</h2>
                  <span className="rounded-full surface px-2.5 py-0.5 text-xs font-semibold text-fg-subtle">
                    {past.length}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                  {past.map((c) => (
                    <Link
                      key={c.id}
                      href={`/campaigns/${c.id}`}
                      className="flex items-center justify-between surface rounded-[14px] px-4 py-3.5 transition hover:opacity-80"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-fg">{c.title ?? "Untitled Campaign"}</p>
                        {c.description ? (
                          <p className="mt-0.5 truncate text-xs text-fg-muted">{c.description}</p>
                        ) : null}
                      </div>
                      <div className="ml-3 shrink-0">
                        <StatusBadge status={c.status} />
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            ) : null}

          </div>
        </main>
      </div>

    </div>
  );
}
