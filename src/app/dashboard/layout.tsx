import type { Metadata } from "next";

import { NotificationListener } from "@/components/notifications/notification-listener";
import { NO_INDEX_METADATA } from "@/lib/seo";
import { requireRole } from "@/lib/session";

export const metadata: Metadata = {
  ...NO_INDEX_METADATA,
  title: "Dashboard",
  description: "Manage Scout campaigns and creator applications.",
};

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  // Business-only area: creators are sent to their own home.
  const { user } = await requireRole("business");
  return (
    <>
      <NotificationListener userId={user.id} role="business" />
      {children}
    </>
  );
}
