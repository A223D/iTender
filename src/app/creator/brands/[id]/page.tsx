import { notFound } from "next/navigation";

import { BrandAvatar } from "@/components/creator/brand-avatar";
import { CreatorCampaignCard } from "@/components/creator/campaign-card";
import { CreatorPageHeader } from "@/components/creator/creator-shell";
import { Badge } from "@/components/ui/badge";
import { FEED_CAMPAIGN_SELECT, toFeedCampaign, todayISODate } from "@/lib/feed";
import { requireRole } from "@/lib/session";

/** Public business profile, as seen by a creator. */
export default async function CreatorBrandPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireRole("creator");

  const [{ data: userRow }, { data: bp }, { data: rows }] = await Promise.all([
    supabase.from("users").select("name, city, role").eq("id", id).single(),
    supabase.from("business_profiles").select("brand_name, logo_url, industry, website_url, brand_values").eq("user_id", id).maybeSingle(),
    supabase
      .from("campaigns")
      .select(FEED_CAMPAIGN_SELECT)
      .eq("business_id", id)
      .eq("status", "live")
      .gte("deadline", todayISODate())
      .order("created_at", { ascending: false }),
  ]);

  const u = userRow as { name?: string; city?: string | null; role?: string } | null;
  if (!u || u.role !== "business") notFound();
  const profile = bp as { brand_name?: string; logo_url?: string | null; industry?: string | null; website_url?: string | null; brand_values?: string | null } | null;

  const name = profile?.brand_name?.trim() || u.name || "Business";
  const campaigns = ((rows ?? []) as Record<string, unknown>[]).map(toFeedCampaign);
  const website = profile?.website_url ? (/^https?:\/\//i.test(profile.website_url) ? profile.website_url : `https://${profile.website_url}`) : null;

  return (
    <>
      <CreatorPageHeader title={name} backHref="/creator" />
      <div className="mx-auto w-full max-w-3xl px-4 pb-10 pt-6">
        <div className="flex items-center gap-4">
          <BrandAvatar name={name} logoUrl={profile?.logo_url ?? null} size={72} className="rounded-2xl" />
          <div className="min-w-0">
            <h2 className="text-2xl font-bold tracking-tight text-fg">{name}</h2>
            <p className="mt-1 text-sm text-fg-muted">{[profile?.industry, u.city].filter(Boolean).join(" · ")}</p>
          </div>
        </div>

        {website ? (
          <a href={website} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold text-accent underline underline-offset-4">
            {website.replace(/^https?:\/\//i, "").replace(/\/$/, "")}
          </a>
        ) : null}

        {profile?.brand_values ? (
          <section className="mt-6">
            <h3 className="eyebrow mb-2">About</h3>
            <p className="whitespace-pre-line text-[15px] leading-relaxed text-fg-muted">{profile.brand_values}</p>
          </section>
        ) : null}

        <section className="mt-8">
          <h3 className="eyebrow mb-3">
            Live campaigns <Badge size="sm" className="ml-1 align-middle">{campaigns.length}</Badge>
          </h3>
          {campaigns.length ? (
            <ul className="grid gap-4 sm:grid-cols-2">
              {campaigns.map((c) => (
                <li key={c.id}>
                  <CreatorCampaignCard campaign={c} forYou={false} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-fg-muted">No live campaigns right now.</p>
          )}
        </section>
      </div>
    </>
  );
}
