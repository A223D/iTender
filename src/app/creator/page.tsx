import { CreatorPageHeader } from "@/components/creator/creator-shell";
import { FeedView } from "@/components/creator/feed-view";
import { FEED_CAMPAIGN_SELECT, rankFeed, toFeedCampaign, todayISODate } from "@/lib/feed";
import { requireRole } from "@/lib/session";

export default async function CreatorFeedPage() {
  const { supabase, user } = await requireRole("creator");

  const [{ data: profile }, { data: swipes }, { data: matches }, { data: rows, error }] = await Promise.all([
    supabase.from("creator_profiles").select("brand_categories").eq("user_id", user.id).single(),
    supabase.from("swipes").select("campaign_id").eq("creator_id", user.id),
    supabase.from("matches").select("campaign_id").eq("creator_id", user.id),
    supabase
      .from("campaigns")
      .select(FEED_CAMPAIGN_SELECT)
      .eq("status", "live")
      .gte("deadline", todayISODate())
      .order("created_at", { ascending: false })
      .limit(200),
  ]);

  if (error) console.error("[creator/feed] campaigns query:", error.code, error.message);

  const excludeIds = new Set<string>([
    ...((swipes ?? []) as { campaign_id: string }[]).map((s) => s.campaign_id),
    ...((matches ?? []) as { campaign_id: string }[]).map((m) => m.campaign_id),
  ]);
  const preferredCategories = ((profile as { brand_categories?: string[] } | null)?.brand_categories ?? []).filter(Boolean);
  const campaigns = rankFeed(((rows ?? []) as Record<string, unknown>[]).map(toFeedCampaign), { preferredCategories, excludeIds });

  return (
    <>
      <CreatorPageHeader title="Discover" />
      <FeedView campaigns={campaigns} preferredCategories={preferredCategories} />
    </>
  );
}
