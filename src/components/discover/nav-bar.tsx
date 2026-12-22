"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { HomeAudienceSwitcher } from "@/components/home/home-audience-switcher";
import { ScoutMark } from "@/components/ui/scout-logo";
import type { Audience } from "@/lib/audience";

import { PUBLIC_NAV } from "@/components/public/public-links";

const appNavLinks = PUBLIC_NAV;

type NavBarProps = {
  initialAudience?: Audience | null;
};

/** Header for the public /discover-campaigns board. */
export function NavBar({ initialAudience = null }: NavBarProps) {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas-subtle pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface">
            <ScoutMark size={24} />
          </span>
          <span>
            <span className="block text-base font-bold text-fg">Scout</span>
            <span className="block text-xs text-fg-muted">Micro-influencer collaborations</span>
          </span>
        </Link>

        <div className="flex w-full min-w-0 flex-col-reverse gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:justify-end sm:gap-6">
          <nav aria-label="Primary navigation" className="-mx-4 flex min-w-0 items-center gap-5 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            {appNavLinks.map((link) => {
              const isActive = pathname === link.href || pathname.startsWith(`${link.href}/`);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`whitespace-nowrap text-sm font-semibold transition-colors hover:text-fg ${isActive ? "text-fg" : "text-fg-muted"}`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
          <HomeAudienceSwitcher key={initialAudience ?? "unset"} initialAudience={initialAudience} />
        </div>
      </div>
    </header>
  );
}
