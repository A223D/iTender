import Link from "next/link";
import type { ReactNode } from "react";

import { NavBar } from "@/components/discover/nav-bar";
import { PUBLIC_NAV } from "@/components/public/public-links";
import { ScoutLogo } from "@/components/ui/scout-logo";
import { jsonLd } from "@/lib/seo";

/** Frame for public, indexable pages: header, content, footer, structured data. */
export function PublicPage({ children, structuredData }: { children: ReactNode; structuredData?: unknown[] }) {
  return (
    <div className="flex min-h-screen flex-col">
      {structuredData?.map((data, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(data) }} />
      ))}
      <NavBar />
      <main className="flex-1">{children}</main>
      <footer className="border-t border-line bg-canvas pb-[calc(2rem+env(safe-area-inset-bottom))] pt-10">
        <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 sm:flex-row sm:items-start sm:justify-between sm:px-6">
          <div>
            <Link href="/" aria-label="Scout home" className="inline-flex">
              <ScoutLogo size={24} />
            </Link>
            <p className="mt-2 max-w-[36ch] text-[13px] leading-relaxed text-fg-muted">Paid and in-kind collaborations between local businesses and micro-influencers in Canada.</p>
          </div>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-8 gap-y-2.5">
            {PUBLIC_NAV.map((link) => (
              <Link key={link.href} href={link.href} className="text-[13px] text-fg-muted transition-colors hover:text-fg">
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      </footer>
    </div>
  );
}

/** Heading block used at the top of public pages. */
export function PublicHero({ eyebrow, title, children, actions }: { eyebrow: string; title: ReactNode; children?: ReactNode; actions?: ReactNode }) {
  return (
    <section className="border-b border-line bg-canvas-subtle">
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="mt-3 max-w-[22ch] text-3xl font-bold tracking-tight text-fg sm:text-5xl">{title}</h1>
        {children ? <div className="mt-4 max-w-[60ch] text-base leading-relaxed text-fg-muted sm:text-lg">{children}</div> : null}
        {actions ? <div className="mt-7 flex flex-wrap gap-3">{actions}</div> : null}
      </div>
    </section>
  );
}

export function PublicSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h2 className="text-2xl font-bold tracking-tight text-fg">{title}</h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}
