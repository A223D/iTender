import type { Metadata } from "next";
import Link from "next/link";

import { PublicHero, PublicPage, PublicSection } from "@/components/public/public-page";
import { SUPPORT_EMAIL } from "@/lib/app-config";
import { ACCOUNT_FAQ, BUSINESS_FAQ, CREATOR_FAQ, type Faq } from "@/lib/help-faq";
import { publicPageMetadata } from "@/lib/seo";

export const metadata: Metadata = publicPageMetadata({
  title: "Help and FAQ",
  description: "How Scout works for creators and businesses: applying, pitches, chats, delivery, ratings, pricing and accounts.",
  path: "/help",
});

function Questions({ items }: { items: Faq[] }) {
  return (
    <div className="divide-y divide-line overflow-hidden rounded-card border border-line">
      {items.map(({ q, a }) => (
        <details key={q} className="group bg-surface">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-3 text-[15px] font-semibold text-fg">
            {q}
            <span aria-hidden className="text-fg-subtle transition-transform group-open:rotate-45">+</span>
          </summary>
          <p className="px-5 pb-5 text-sm leading-relaxed text-fg-muted">{a}</p>
        </details>
      ))}
    </div>
  );
}

export default function HelpPage() {
  const faq = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [...CREATOR_FAQ, ...BUSINESS_FAQ, ...ACCOUNT_FAQ].map(({ q, a }) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  };

  return (
    <PublicPage structuredData={[faq]}>
      <PublicHero eyebrow="Help" title="How Scout works">
        <p>
          Answers for <Link href="/for-creators" className="font-semibold text-fg underline underline-offset-2">creators</Link> and{" "}
          <Link href="/for-businesses" className="font-semibold text-fg underline underline-offset-2">businesses</Link>.
          {SUPPORT_EMAIL ? (
            <>
              {" "}Can&apos;t find it? Email <a href={`mailto:${SUPPORT_EMAIL}`} className="font-semibold text-fg underline underline-offset-2">{SUPPORT_EMAIL}</a>.
            </>
          ) : null}
        </p>
      </PublicHero>
      <PublicSection title="For creators"><Questions items={CREATOR_FAQ} /></PublicSection>
      <PublicSection title="For businesses"><Questions items={BUSINESS_FAQ} /></PublicSection>
      <PublicSection title="Your account"><Questions items={ACCOUNT_FAQ} /></PublicSection>
    </PublicPage>
  );
}
