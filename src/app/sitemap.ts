import type { MetadataRoute } from "next";
import { cookies } from "next/headers";

import { campaignsByCity, cityPath, listPublicCampaigns, publicCampaignPath } from "@/lib/public-campaigns";
import { absoluteUrl } from "@/lib/seo";
import { createClient } from "@/utils/supabase/server";

/** Public pages, every open campaign, and every city with open campaigns. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const campaigns = await listPublicCampaigns(createClient(await cookies()));
  const newest = campaigns[0]?.createdAt ? new Date(campaigns[0].createdAt) : new Date();

  return [
    { url: absoluteUrl("/"), changeFrequency: "weekly", priority: 1 },
    { url: absoluteUrl("/discover-campaigns"), lastModified: newest, changeFrequency: "daily", priority: 0.9 },
    { url: absoluteUrl("/for-creators"), changeFrequency: "monthly", priority: 0.8 },
    { url: absoluteUrl("/for-businesses"), changeFrequency: "monthly", priority: 0.8 },
    { url: absoluteUrl("/help"), changeFrequency: "monthly", priority: 0.5 },
    ...[...campaignsByCity(campaigns).values()].map(({ city, campaigns: inCity }) => ({
      url: absoluteUrl(cityPath(city)),
      lastModified: new Date(inCity[0].createdAt || Date.now()),
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
    ...campaigns.map((c) => ({
      url: absoluteUrl(publicCampaignPath(c.id)),
      lastModified: c.createdAt ? new Date(c.createdAt) : undefined,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];
}
