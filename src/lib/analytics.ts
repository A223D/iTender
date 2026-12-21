const ID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;

/**
 * The page address reported to Vercel Analytics: account, campaign and chat
 * ids are masked, and only campaign-tracking (utm_*) parameters are kept.
 */
export function analyticsUrl(raw: string): string {
  const url = new URL(raw);
  const kept = [...url.searchParams].filter(([key]) => key.startsWith("utm_"));
  const query = new URLSearchParams(kept).toString();
  return `${url.origin}${url.pathname.replace(ID, "id")}${query ? `?${query}` : ""}`;
}
