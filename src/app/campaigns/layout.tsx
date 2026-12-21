import type { Metadata } from "next";

import { BusinessArea } from "@/components/layout/business-area";
import { NO_INDEX_METADATA } from "@/lib/seo";

export const metadata: Metadata = {
  ...NO_INDEX_METADATA,
  title: "Campaigns",
  description: "Create and manage Scout campaigns.",
};

export default function CampaignsLayout({ children }: { children: React.ReactNode }) {
  return <BusinessArea>{children}</BusinessArea>;
}
