import type { Metadata } from "next";
import Link from "next/link";

import { PublicHero, PublicPage, PublicSection } from "@/components/public/public-page";
import { buttonVariants } from "@/components/ui/button";
import { getStartedHref } from "@/lib/launch";
import { absoluteUrl, publicPageMetadata } from "@/lib/seo";

export const metadata: Metadata = publicPageMetadata({
  title: "Paid collabs for micro-influencers in Canada",
  description:
    "Find paid and in-kind collaborations with local businesses. Scout is free for creators: build a profile, pitch campaigns you like, and chat directly with brands.",
  path: "/for-creators",
});

const STEPS = [
  ["Build your profile", "Add a photo, your city, the platforms you post on (Instagram, TikTok, YouTube) with follower counts, a short bio, the brand categories you love and a few examples of your work."],
  ["Discover campaigns", "Browse open campaigns from local businesses, with campaigns in your categories shown first. Each one says what content is needed, what's offered and the deadline."],
  ["Pitch in a few lines", "Tap “I'm interested” and write a short pitch (up to 300 characters) explaining why you're a good fit."],
  ["Chat, create, get rated", "When a business accepts you, a chat opens. Agree the details, create the content, mark it delivered, and rate each other."],
] as const;

export default function ForCreatorsPage() {
  const howTo = {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: "How to get brand collaborations on Scout",
    step: STEPS.map(([name, text], i) => ({ "@type": "HowToStep", position: i + 1, name, text })),
    url: absoluteUrl("/for-creators"),
  };

  return (
    <PublicPage structuredData={[howTo]}>
      <PublicHero
        eyebrow="For creators"
        title="Get paid to create for local brands you actually like"
        actions={
          <>
            <Link href={getStartedHref("creator")} className={buttonVariants({ size: "lg" })}>Join free as a creator</Link>
            <Link href="/discover-campaigns" className={buttonVariants({ size: "lg", variant: "secondary" })}>See open campaigns</Link>
          </>
        }
      >
        <p>
          Scout is a marketplace for micro-influencers. Local cafés, restaurants, salons, shops and studios post campaigns; you pick the
          ones that fit you and pitch. No follower minimum, no agency, and it&apos;s free for creators.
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

      <PublicSection title="What businesses offer">
        <ul className="grid gap-3 text-sm text-fg-muted sm:grid-cols-2">
          <li className="surface rounded-2xl p-4"><strong className="text-fg">Paid</strong>: a cash fee for the content.</li>
          <li className="surface rounded-2xl p-4"><strong className="text-fg">Product or service</strong>: a free meal, treatment, product or experience.</li>
          <li className="surface rounded-2xl p-4"><strong className="text-fg">Paid + product</strong>: both.</li>
          <li className="surface rounded-2xl p-4"><strong className="text-fg">Affiliate or negotiable</strong>: a share of sales you drive, or details agreed in chat.</li>
        </ul>
        <p className="mt-4 text-sm leading-relaxed text-fg-subtle">
          You and the business agree payment directly; Scout doesn&apos;t take a cut from creators.
        </p>
      </PublicSection>

      <PublicSection title="Questions">
        <p className="text-[15px] text-fg-muted">
          See the <Link href="/help" className="font-semibold text-fg underline underline-offset-2">Help page</Link> for how applying, chats, delivery and ratings work.
        </p>
      </PublicSection>
    </PublicPage>
  );
}
