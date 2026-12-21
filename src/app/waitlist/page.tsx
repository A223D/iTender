import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { isAudience, type Audience } from "@/lib/audience";
import { BUSINESS_SIGN_IN_PATH, launchConfig } from "@/lib/launch";
import { publicPageMetadata } from "@/lib/seo";
import { WaitlistPageContent } from "@/components/home/waitlist-page-content";

export const metadata: Metadata = publicPageMetadata({
  title: "Join the Scout Waitlist",
  description: "Be among the first to try Scout, the link between creators and local businesses.",
  path: "/waitlist",
  image: "/og/scout-og-waitlist.png",
});

export default async function WaitlistPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>;
}) {
  const { role } = await searchParams;
  const initialAudience: Audience | undefined = isAudience(role) ? role : undefined;

  // Businesses don't need the waitlist once the app is open.
  if (launchConfig.appOpen && initialAudience === "business") {
    redirect(BUSINESS_SIGN_IN_PATH);
  }

  return <WaitlistPageContent initialAudience={initialAudience} />;
}
