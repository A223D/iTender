/**
 * Creator campaign feed: query shape, normalisation and ordering.
 * Ordering matches the retired mobile app: campaigns from businesses in the
 * creator's preferred categories first, each group newest first; campaigns
 * the creator already acted on are hidden.
 */

/** Columns + join for one feed card / campaign page. Business info comes via the owner. */
export const FEED_CAMPAIGN_SELECT = `
  id, business_id, title, description, content_types, compensation_type,
  compensation_details, creators_needed, deadline, photo_urls,
  reference_doc_url, reference_doc_name, status, interested_count, created_at,
  owner:users!campaigns_business_id_fkey(
    name, city,
    business_profiles(brand_name, logo_url, industry)
  )
`;

export type FeedCampaign = {
  id: string;
  businessId: string;
  title: string;
  description: string;
  contentTypes: string[];
  compensationType: string;
  compensationDetails: string | null;
  creatorsNeeded: number;
  deadline: string;
  photoUrls: string[];
  referenceDocUrl: string | null;
  referenceDocName: string | null;
  status: string;
  interestedCount: number;
  createdAt: string;
  brandName: string;
  logoUrl: string | null;
  industry: string | null;
  city: string | null;
};

const one = <T,>(value: T | T[] | null | undefined): T | null =>
  Array.isArray(value) ? (value[0] ?? null) : (value ?? null);

/** Normalises a campaigns row joined with FEED_CAMPAIGN_SELECT (joins may be objects or arrays). */
export function toFeedCampaign(row: Record<string, unknown>): FeedCampaign {
  const owner = one(row.owner as Record<string, unknown> | Record<string, unknown>[] | null);
  const bp = one(owner?.business_profiles as Record<string, unknown> | Record<string, unknown>[] | null);
  const str = (v: unknown) => (typeof v === "string" ? v : null);
  const arr = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);

  return {
    id: String(row.id),
    businessId: String(row.business_id),
    title: str(row.title)?.trim() || "Untitled campaign",
    description: str(row.description) ?? "",
    contentTypes: arr(row.content_types),
    compensationType: str(row.compensation_type) ?? "",
    compensationDetails: str(row.compensation_details),
    creatorsNeeded: typeof row.creators_needed === "number" ? row.creators_needed : 1,
    deadline: str(row.deadline) ?? "",
    photoUrls: arr(row.photo_urls),
    referenceDocUrl: str(row.reference_doc_url),
    referenceDocName: str(row.reference_doc_name),
    status: str(row.status) ?? "live",
    interestedCount: typeof row.interested_count === "number" ? row.interested_count : 0,
    createdAt: str(row.created_at) ?? "",
    brandName: str(bp?.brand_name)?.trim() || str(owner?.name)?.trim() || "A local business",
    logoUrl: str(bp?.logo_url),
    industry: str(bp?.industry),
    city: str(owner?.city),
  };
}

/**
 * Preferred-category campaigns first, then the rest; each newest first.
 * Campaigns in `excludeIds` (already applied/passed/matched) are removed.
 */
export function rankFeed(
  campaigns: FeedCampaign[],
  { preferredCategories = [], excludeIds = new Set<string>() }: { preferredCategories?: string[]; excludeIds?: Set<string> } = {},
): FeedCampaign[] {
  const preferred = new Set(preferredCategories);
  const newestFirst = (a: FeedCampaign, b: FeedCampaign) => b.createdAt.localeCompare(a.createdAt);
  const visible = campaigns.filter((c) => !excludeIds.has(c.id));
  const matched = visible.filter((c) => c.industry && preferred.has(c.industry)).sort(newestFirst);
  const rest = visible.filter((c) => !(c.industry && preferred.has(c.industry))).sort(newestFirst);
  return [...matched, ...rest];
}

/** Whether a campaign matches the creator's categories (shown as a "For you" tag). */
export function isForYou(campaign: FeedCampaign, preferredCategories: string[]): boolean {
  return !!campaign.industry && preferredCategories.includes(campaign.industry);
}

/** Category filter; null shows everything. */
export function filterByCategory(campaigns: FeedCampaign[], category: string | null): FeedCampaign[] {
  return category ? campaigns.filter((c) => c.industry === category) : campaigns;
}

/** Categories that actually have campaigns, in the order they first appear. */
export function availableCategories(campaigns: FeedCampaign[]): string[] {
  return [...new Set(campaigns.map((c) => c.industry).filter((i): i is string => !!i))];
}

/** Today's date as YYYY-MM-DD, for `deadline >= today`. */
export function todayISODate(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

/** Pay line shown on cards, matching the mobile app (details win for paid types). */
export function compensationText(type: string, details: string | null): string {
  const d = details?.trim() || null;
  switch (type) {
    case "paid":
      return d ?? "Paid";
    case "paid_product":
    case "both": // legacy value from older rows
      return d ?? "Paid + Product";
    case "product":
    case "free_meal": // legacy value from older rows
      return "Product or Service";
    case "affiliate":
      return "Affiliate";
    case "negotiable":
      return "Negotiable";
    default:
      return type || "See details";
  }
}

/** "Ends today", "1 day left", "12 days left". */
export function deadlineText(daysLeft: number): string {
  if (daysLeft <= 0) return "Ends today";
  return daysLeft === 1 ? "1 day left" : `${daysLeft} days left`;
}
