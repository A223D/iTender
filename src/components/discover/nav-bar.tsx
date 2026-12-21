"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { HomeAudienceSwitcher } from "@/components/home/home-audience-switcher";
import { ScoutMark } from "@/components/ui/scout-logo";
import type { Audience } from "@/lib/audience";

const appNavLinks = [{ href: "/", label: "Home" }];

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

        <div className="flex flex-wrap items-center justify-end gap-4 sm:gap-6">
          <nav aria-label="Primary navigation" className="flex items-center gap-6">
            {appNavLinks.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`text-sm font-semibold transition-colors hover:text-fg ${isActive ? "text-fg" : "text-fg-muted"}`}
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
