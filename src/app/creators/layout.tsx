import type { Metadata } from "next";

import { NO_INDEX_METADATA } from "@/lib/seo";
import { requireRole } from "@/lib/session";

export const metadata: Metadata = {
  ...NO_INDEX_METADATA,
  title: "Creators",
  description: "Review Scout creator profiles.",
};

export default async function CreatorsLayout({ children }: { children: React.ReactNode }) {
  // Business-only area: creators are sent to their own home.
  await requireRole("business");
  return children;
}
