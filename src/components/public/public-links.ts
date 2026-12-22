/** Links shared by the public header and footers. */
export const PUBLIC_NAV = [
  { href: "/discover-campaigns", label: "Discover campaigns" },
  { href: "/for-creators", label: "For creators" },
  { href: "/for-businesses", label: "For businesses" },
  { href: "/help", label: "Help" },
] as const;

/** Public, indexable page for one campaign. */
export function publicCampaignPath(id: string): string {
  return `/discover-campaigns/${id}`;
}
