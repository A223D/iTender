/** Scout's public address. Search engines and emails must only ever see this one. */
export const PRODUCTION_URL = "https://www.getscout.now";

/**
 * The site origin from NEXT_PUBLIC_APP_URL (no trailing slash). Vercel's own
 * *.vercel.app addresses are replaced by PRODUCTION_URL, so a stale setting can
 * never tell Google the site lives there. Local addresses are kept.
 */
export function siteOrigin(raw: string | undefined): string {
  const value = raw?.trim();
  if (!value) return PRODUCTION_URL;
  const url = new URL(value.startsWith("http") ? value : `https://${value}`);
  if (url.hostname.endsWith(".vercel.app")) return PRODUCTION_URL;
  return url.origin;
}

export const APP_URL = siteOrigin(process.env.NEXT_PUBLIC_APP_URL);

/** Support inbox shown on Help and in-app help links; hidden until set. */
export const SUPPORT_EMAIL = process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || null;

export const FILE_SIZE_LIMITS = {
  logo: 5 * 1024 * 1024,   // 5 MB
  image: 5 * 1024 * 1024,  // 5 MB
  doc: 15 * 1024 * 1024,   // 15 MB
} as const;

export const UNREAD_BADGE_MAX = 9;

export const MESSAGE_PREVIEW_MAX = 120;

export const STALE_CAMPAIGN_DAYS = 7;

export const MS_PER_DAY = 1000 * 60 * 60 * 24;
