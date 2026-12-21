import type { Metadata } from "next";

import { BusinessArea } from "@/components/layout/business-area";
import { NO_INDEX_METADATA } from "@/lib/seo";

export const metadata: Metadata = {
  ...NO_INDEX_METADATA,
  title: "Creators",
  description: "Review Scout creator profiles.",
};

export default function CreatorsLayout({ children }: { children: React.ReactNode }) {
  return <BusinessArea>{children}</BusinessArea>;
}
