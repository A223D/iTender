import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";

import { CampaignList } from "@/components/public/campaign-list";
import { PublicHero, PublicPage, PublicSection } from "@/components/public/public-page";
import { buttonVariants } from "@/components/ui/button";
import { getStartedHref } from "@/lib/launch";
import { campaignsByCity, cityPath, listPublicCampaigns } from "@/lib/public-campaigns";
import { absoluteUrl, publicPageMetadata } from "@/lib/seo";
import { createClient } from "@/utils/supabase/server";

/** A city page only exists while that city has open campaigns (no empty pages for Google). */
const load = cache(async (slug: string) => {
  const campaigns = await listPublicCampaigns(createClient(await cookies()));
  return campaignsByCity(campaigns).get(slug) ?? null;
});

export async function generateMetadata({ params }: { params: Promise<{ city: string }> }): Promise<Metadata> {
  const entry = await load((await params).city);
  if (!entry) return { title: "Influencer marketing", robots: { index: false } };
  return publicPageMetadata({
    title: `Influencer marketing in ${entry.city}: local creator collabs`,
    description: `Local businesses in ${entry.city} are looking for micro-influencers. Browse ${entry.campaigns.length} open paid and in-kind collaboration${entry.campaigns.length === 1 ? "" : "s"} on Scout, or post your own.`,
    path: cityPath(entry.city),
  });
}

export default async function CityPage({ params }: { params: Promise<{ city: string }> }) {
  const entry = await load((await params).city);
  if (!entry) notFound();
  const { city, campaigns } = entry;

  const list = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `Creator campaigns in ${city}`,
    itemListElement: campaigns.map((c, i) => ({ "@type": "ListItem", position: i + 1, url: absoluteUrl(`/discover-campaigns/${c.id}`), name: c.title })),
  };

  return (
    <PublicPage structuredData={[list]}>
      <PublicHero
        eyebrow={`${city} · Canada`}
        title={`Influencer marketing in ${city}`}
        actions={
          <>
            <Link href={getStartedHref("creator")} className={buttonVariants({ size: "lg" })}>Join as a creator</Link>
            <Link href={getStartedHref("business")} className={buttonVariants({ size: "lg", variant: "secondary" })}>Find creators in {city}</Link>
          </>
        }
      >
        <p>
          Scout connects {city} businesses with local micro-influencers for paid and in-kind collaborations: restaurant visits,
          product launches, pop-ups, events and more. Creators apply with a short pitch; businesses choose who they work with.
        </p>
      </PublicHero>

      <PublicSection title={`Open campaigns in ${city} (${campaigns.length})`}>
        <CampaignList campaigns={campaigns} />
      </PublicSection>

      <PublicSection title={`Why local creators work for ${city} businesses`}>
        <div className="grid gap-4 text-[15px] leading-relaxed text-fg-muted sm:grid-cols-2">
          <p>
            Micro-influencers usually have a few thousand to tens of thousands of followers, many of them nearby. For a café, salon,
            boutique or studio in {city}, that local reach often matters more than a big national audience.
          </p>
          <p>
            On Scout you describe what you need, what you offer (payment, product, a free experience or a commission) and a deadline.
            Interested creators from {city} and around apply, and you only work with the ones you accept.
          </p>
        </div>
      </PublicSection>
    </PublicPage>
  );
}
