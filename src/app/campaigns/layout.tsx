import type { Metadata } from "next";

import { NO_INDEX_METADATA } from "@/lib/seo";
import { requireRole } from "@/lib/session";

export const metadata: Metadata = {
  ...NO_INDEX_METADATA,
  title: "Campaigns",
  description: "Create and manage Scout campaigns.",
};

export default async function CampaignsLayout({ children }: { children: React.ReactNode }) {
  // Business-only area: creators are sent to their own home.
  await requireRole("business");
  return children;
}
