import { cookies } from "next/headers";

import { listPublicCampaigns, publicCampaignPath } from "@/lib/public-campaigns";
import { absoluteUrl, SITE_DESCRIPTION } from "@/lib/seo";
import { createClient } from "@/utils/supabase/server";

/**
 * /llms.txt: a plain-text summary of Scout for AI assistants and answer engines
 * (the llmstxt.org convention), with links to the public pages and open campaigns.
 */
export async function GET() {
  const campaigns = await listPublicCampaigns(createClient(await cookies()));
  const lines = [
    "# Scout",
    "",
    `> ${SITE_DESCRIPTION} Scout focuses on local collaborations in Canadian cities. It is free for creators; businesses publish campaigns (currently with an early-access invite code).`,
    "",
    "## How it works",
    "- Businesses post campaigns: content wanted (posts, short videos, stories, articles), compensation (paid, product or service, both, affiliate, or negotiable), number of creators and a deadline.",
    "- Creators build a profile (platforms, follower counts, bio, categories, portfolio) and apply with a short pitch.",
    "- Businesses accept creators; each accepted creator gets a chat with the business, delivers the content, and both sides rate each other.",
    "",
    "## Pages",
    `- [For creators](${absoluteUrl("/for-creators")}): how creators find paid and in-kind collaborations`,
    `- [For businesses](${absoluteUrl("/for-businesses")}): how small businesses find local micro-influencers`,
    `- [Discover campaigns](${absoluteUrl("/discover-campaigns")}): all open campaigns`,
    `- [Help and FAQ](${absoluteUrl("/help")})`,
    "",
    "## Open campaigns",
    ...(campaigns.length
      ? campaigns.map((c) => `- [${c.title} by ${c.brandName}${c.city ? `, ${c.city}` : ""}](${absoluteUrl(publicCampaignPath(c.id))})`)
      : ["- None open right now."]),
    "",
  ];
  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
