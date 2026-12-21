import type { Metadata } from "next";

import { NO_INDEX_METADATA } from "@/lib/seo";
import { requireRole } from "@/lib/session";

export const metadata: Metadata = {
  ...NO_INDEX_METADATA,
  title: "Dashboard",
  description: "Manage Scout campaigns and creator applications.",
};

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  // Business-only area: creators are sent to their own home.
  await requireRole("business");
  return children;
}
