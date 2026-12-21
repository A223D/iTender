"use client";

import { Analytics } from "@vercel/analytics/next";

import { analyticsUrl } from "@/lib/analytics";

/** Vercel Web Analytics (cookieless), without private ids in page addresses. */
export function SiteAnalytics() {
  return <Analytics beforeSend={(event) => ({ ...event, url: analyticsUrl(event.url) })} />;
}
