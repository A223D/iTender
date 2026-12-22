import type { SupabaseClient } from "@supabase/supabase-js";

import { publicCampaignPath } from "@/components/public/public-links";
import { CANADIAN_CITIES } from "@/lib/creator-profile";
import { COMP_LABELS } from "@/lib/campaign-constants";
import { todayISODate, toFeedCampaign, type FeedCampaign } from "@/lib/feed";
import { absoluteUrl } from "@/lib/seo";

/** What anyone may see of a live campaign (no personal names). */
const PUBLIC_CAMPAIGN_SELECT = `
  id, business_id, title, description, content_types, compensation_type,
  compensation_details, creators_needed, deadline, photo_urls, status,
  interested_count, created_at,
  owner:users!campaigns_business_id_fkey(city, business_profiles(brand_name, logo_url, industry))
`;

/** Live campaigns whose deadline hasn't passed, newest first. */
export async function listPublicCampaigns(supabase: SupabaseClient): Promise<FeedCampaign[]> {
  const { data, error } = await supabase
    .from("campaigns")
    .select(PUBLIC_CAMPAIGN_SELECT)
    .eq("status", "live")
    .gte("deadline", todayISODate())
    .order("created_at", { ascending: false });
  if (error) console.error("[public-campaigns] list failed:", error.code, error.message);
  return ((data ?? []) as Record<string, unknown>[]).map(toFeedCampaign);
}

/** One campaign, only while it is open to applications. */
export async function getPublicCampaign(supabase: SupabaseClient, id: string): Promise<FeedCampaign | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data } = await supabase.from("campaigns").select(PUBLIC_CAMPAIGN_SELECT).eq("id", id).maybeSingle();
  if (!data) return null;
  const campaign = toFeedCampaign(data as Record<string, unknown>);
  return campaign.status === "live" && campaign.deadline >= todayISODate() ? campaign : null;
}

/** "Saint John's" → "saint-johns". */
export function citySlug(city: string): string {
  return city
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

const KNOWN_CITIES = new Map(CANADIAN_CITIES.map((city) => [citySlug(city), city]));

/**
 * Cities that currently have live campaigns, with their campaigns. Only cities
 * on Scout's list get a page (businesses type their city freely, and a typo
 * must not become a page on Google).
 */
export function campaignsByCity(campaigns: FeedCampaign[]): Map<string, { city: string; campaigns: FeedCampaign[] }> {
  const byCity = new Map<string, { city: string; campaigns: FeedCampaign[] }>();
  for (const c of campaigns) {
    const slug = c.city ? citySlug(c.city) : "";
    const city = KNOWN_CITIES.get(slug);
    if (!city) continue;
    const entry = byCity.get(slug) ?? { city, campaigns: [] };
    entry.campaigns.push(c);
    byCity.set(slug, entry);
  }
  return byCity;
}

export function cityPath(city: string): string {
  return `/influencer-marketing/${citySlug(city)}`;
}

export function compensationLabel(c: Pick<FeedCampaign, "compensationType" | "compensationDetails">): string {
  const label = COMP_LABELS[c.compensationType] ?? "Collaboration";
  return c.compensationDetails ? `${label}: ${c.compensationDetails}` : label;
}

/**
 * schema.org JobPosting, so open campaigns can appear in Google's job results.
 * Creators work as independent contractors; location is the business's city.
 */
export function jobPostingJsonLd(c: FeedCampaign) {
  const description = [c.description, `Content: ${c.contentTypes.join(", ") || "to be agreed"}.`, `Compensation: ${compensationLabel(c)}.`]
    .filter(Boolean)
    .join("\n\n");
  return {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: `${c.title}: content creator collaboration`,
    description: description.replace(/[&<>]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[ch]!).replace(/\n/g, "<br>"),
    identifier: { "@type": "PropertyValue", name: "Scout", value: c.id },
    datePosted: c.createdAt || undefined,
    validThrough: `${c.deadline}T23:59:59`,
    employmentType: "CONTRACTOR",
    directApply: false,
    url: absoluteUrl(publicCampaignPath(c.id)),
    hiringOrganization: { "@type": "Organization", name: c.brandName, ...(c.logoUrl ? { logo: c.logoUrl } : {}) },
    ...(c.city
      ? { jobLocation: { "@type": "Place", address: { "@type": "PostalAddress", addressLocality: c.city, addressCountry: "CA" } } }
      : { jobLocationType: "TELECOMMUTE", applicantLocationRequirements: { "@type": "Country", name: "Canada" } }),
  };
}

export { publicCampaignPath };
