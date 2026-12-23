import { BusinessArea } from "@/components/layout/business-area";

/**
 * Every business section shares this layout, so moving between Campaigns,
 * Chats and Profile keeps the shell on screen and shows the next page's
 * loading skeleton at once instead of waiting for a fresh shell.
 */
export default function BusinessLayout({ children }: { children: React.ReactNode }) {
  return <BusinessArea>{children}</BusinessArea>;
}
