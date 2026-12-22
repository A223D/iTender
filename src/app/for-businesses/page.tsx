import type { Metadata } from "next";
import Link from "next/link";

import { PublicHero, PublicPage, PublicSection } from "@/components/public/public-page";
import { buttonVariants } from "@/components/ui/button";
import { getStartedHref } from "@/lib/launch";
import { absoluteUrl, publicPageMetadata } from "@/lib/seo";

export const metadata: Metadata = publicPageMetadata({
  title: "Find local micro-influencers for your small business",
  description:
    "Post a campaign, get pitches from local micro-influencers, and choose who you work with. Scout helps Canadian small businesses run paid and in-kind creator collaborations.",
  path: "/for-businesses",
});

const STEPS = [
  ["Post a campaign", "Describe what you want (posts, short videos, stories, reviews), what you offer, how many creators you need and the deadline. Add photos or a brief."],
  ["Get pitches", "Local creators who like your campaign apply with a short pitch. You see their platforms, follower counts, niche, bio and past work."],
  ["Pick your creators", "Sort and filter applicants, open full profiles, and accept the ones that fit. Each accepted creator gets a chat with you."],
  ["Run the collab", "Agree details in chat. The creator marks the content delivered, and you both leave a rating."],
] as const;

export default function ForBusinessesPage() {
  const howTo = {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: "How to find local influencers for your business on Scout",
    step: STEPS.map(([name, text], i) => ({ "@type": "HowToStep", position: i + 1, name, text })),
    url: absoluteUrl("/for-businesses"),
  };

  return (
    <PublicPage structuredData={[howTo]}>
      <PublicHero
        eyebrow="For businesses"
        title="Local creators, without the agency"
        actions={
          <>
            <Link href={getStartedHref("business")} className={buttonVariants({ size: "lg" })}>Start a campaign</Link>
            <Link href="/discover-campaigns" className={buttonVariants({ size: "lg", variant: "secondary" })}>See live campaigns</Link>
          </>
        }
      >
        <p>
          Scout helps cafés, restaurants, salons, boutiques, gyms and other small businesses work with micro-influencers in their
          city. Post what you need, get pitches, and choose who you collaborate with: paid, in exchange for your product or
          service, or both.
        </p>
      </PublicHero>

      <PublicSection title="How it works">
        <ol className="grid gap-3 sm:grid-cols-2">
          {STEPS.map(([title, text], i) => (
            <li key={title} className="surface rounded-card p-5">
              <p className="eyebrow">Step {i + 1}</p>
              <h3 className="mt-2 text-lg font-semibold text-fg">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-fg-muted">{text}</p>
            </li>
          ))}
        </ol>
      </PublicSection>

      <PublicSection title="Why micro-influencers">
        <div className="grid gap-4 text-[15px] leading-relaxed text-fg-muted sm:grid-cols-2">
          <p>Smaller creators tend to have close, local audiences who trust their recommendations, which is exactly who walks into a neighbourhood business.</p>
          <p>They&apos;re also more open to in-kind collaborations, so you can start with a free experience or product instead of a large fee.</p>
        </div>
      </PublicSection>

      <PublicSection title="Pricing">
        <p className="text-[15px] leading-relaxed text-fg-muted">
          Scout is in early access. Creating an account and browsing creators is free; publishing a campaign currently needs an
          invite code. See <Link href="/help" className="font-semibold text-fg underline underline-offset-2">Help</Link> for details.
        </p>
      </PublicSection>
    </PublicPage>
  );
}
