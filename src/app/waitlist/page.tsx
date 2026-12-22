import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { isAudience, type Audience } from "@/lib/audience";
import { isAudienceOpen, signUpHref } from "@/lib/launch";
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

  // Open roles sign up directly. Old links without a role were almost all for
  // creators (Instagram bio, outreach), so they go to creator sign-up.
  const audience = initialAudience ?? "creator";
  if (isAudienceOpen(audience)) redirect(signUpHref(audience));

  return <WaitlistPageContent initialAudience={initialAudience} />;
}
