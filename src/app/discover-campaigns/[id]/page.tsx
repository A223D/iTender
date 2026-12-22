import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";

import { BrandAvatar } from "@/components/creator/brand-avatar";
import { PublicPage } from "@/components/public/public-page";
import { buttonVariants } from "@/components/ui/button";
import { daysLeft } from "@/lib/dates";
import { deadlineText } from "@/lib/feed";
import { getStartedHref, signInHref } from "@/lib/launch";
import { cityPath, compensationLabel, getPublicCampaign, jobPostingJsonLd, publicCampaignPath } from "@/lib/public-campaigns";
import { absoluteUrl, publicPageMetadata } from "@/lib/seo";
import { createClient } from "@/utils/supabase/server";

const load = cache(async (id: string) => getPublicCampaign(createClient(await cookies()), id));

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const c = await load((await params).id);
  if (!c) return { title: "Campaign closed", robots: { index: false } };
  return publicPageMetadata({
    title: `${c.title} by ${c.brandName}${c.city ? ` in ${c.city}` : ""}`,
    description: `${c.brandName} is looking for creators: ${compensationLabel(c)}. ${c.description}`.slice(0, 158),
    path: publicCampaignPath(c.id),
    image: c.photoUrls[0],
  });
}

export default async function PublicCampaignPage({ params }: { params: Promise<{ id: string }> }) {
  const c = await load((await params).id);
  if (!c) notFound();

  const breadcrumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Discover campaigns", item: absoluteUrl("/discover-campaigns") },
      { "@type": "ListItem", position: 2, name: c.title, item: absoluteUrl(publicCampaignPath(c.id)) },
    ],
  };

  return (
    <PublicPage structuredData={[jobPostingJsonLd(c), breadcrumbs]}>
      <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <nav aria-label="Breadcrumb" className="text-sm text-fg-subtle">
          <Link href="/discover-campaigns" className="hover:text-fg">Discover campaigns</Link>
          {c.city ? (
            <>
              {" / "}
              <Link href={cityPath(c.city)} className="hover:text-fg">{c.city}</Link>
            </>
          ) : null}
        </nav>

        <header className="mt-6 flex items-center gap-4">
          <BrandAvatar name={c.brandName} logoUrl={c.logoUrl} size={56} />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-fg-muted">
              {c.brandName}
              {c.city ? ` · ${c.city}` : ""}
              {c.industry ? ` · ${c.industry}` : ""}
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-fg sm:text-4xl">{c.title}</h1>
          </div>
        </header>

        {c.photoUrls[0] ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={c.photoUrls[0]} alt={`${c.brandName}: ${c.title}`} className="mt-8 aspect-[16/9] w-full rounded-card border border-line object-cover" />
        ) : null}

        <dl className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ["Compensation", compensationLabel(c)],
            ["Content", c.contentTypes.join(", ") || "To be agreed"],
            ["Creators needed", String(c.creatorsNeeded)],
            ["Apply by", deadlineText(daysLeft(c.deadline))],
          ].map(([label, value]) => (
            <div key={label} className="surface rounded-2xl px-4 py-3">
              <dt className="eyebrow text-[10px]">{label}</dt>
              <dd className="mt-1 text-sm font-semibold text-fg">{value}</dd>
            </div>
          ))}
        </dl>

        <section className="mt-8">
          <h2 className="text-xl font-bold text-fg">About this campaign</h2>
          <div className="mt-3 space-y-4 whitespace-pre-line text-[15px] leading-relaxed text-fg-muted">{c.description}</div>
        </section>

        <section className="surface mt-10 rounded-card p-6">
          <h2 className="text-xl font-bold text-fg">Want to work with {c.brandName}?</h2>
          <p className="mt-2 text-sm leading-relaxed text-fg-muted">
            Create a free creator profile on Scout, then send {c.brandName} a short pitch. If they like it, you chat and agree the details directly.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href={getStartedHref("creator")} className={buttonVariants({ size: "lg" })}>Apply as a creator</Link>
            <Link href={signInHref()} className={buttonVariants({ size: "lg", variant: "secondary" })}>Log in to apply</Link>
          </div>
        </section>
      </article>
    </PublicPage>
  );
}
