import type { Metadata } from "next";

import { NO_INDEX_METADATA } from "@/lib/seo";
import { requireRole } from "@/lib/session";

export const metadata: Metadata = {
  ...NO_INDEX_METADATA,
  title: "Settings",
  description: "Manage Scout account settings.",
};

export default async function SettingsLayout({ children }: { children: React.ReactNode }) {
  // Business-only area: creators are sent to their own home.
  await requireRole("business");
  return children;
}
