import type { Metadata } from "next";

import { BusinessArea } from "@/components/layout/business-area";
import { NO_INDEX_METADATA } from "@/lib/seo";

export const metadata: Metadata = {
  ...NO_INDEX_METADATA,
  title: "Profile",
  description: "Manage Scout account settings.",
};

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return <BusinessArea>{children}</BusinessArea>;
}
