"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { ScoutLogo } from "@/components/ui/scout-logo";
import { UNREAD_BADGE_MAX } from "@/lib/app-config";
import { cn } from "@/lib/utils";

type Tab = { href: string; label: string; icon: ReactNode; match: (path: string) => boolean };

const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 1.9, strokeLinecap: "round", strokeLinejoin: "round" } as const;

const TABS: Tab[] = [
  {
    href: "/creator",
    label: "Discover",
    match: (p) => p === "/creator" || p.startsWith("/creator/campaigns") || p.startsWith("/creator/brands"),
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" {...stroke} aria-hidden>
        <circle cx="12" cy="12" r="9" />
        <path d="M15.5 8.5l-2 5-5 2 2-5z" />
      </svg>
    ),
  },
  {
    href: "/creator/chats",
    label: "Chats",
    match: (p) => p.startsWith("/creator/chats"),
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" {...stroke} aria-hidden>
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      </svg>
    ),
  },
  {
    href: "/creator/profile",
    label: "Profile",
    match: (p) => p.startsWith("/creator/profile") || p.startsWith("/creator/settings"),
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" {...stroke} aria-hidden>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 20c0-4 4-7 8-7s8 3 8 7" />
      </svg>
    ),
  },
];

/** Routes whose bottom edge belongs to the page on phones (composer, apply bar, save bar). */
export function hidesTabBar(pathname: string): boolean {
  return (
    /^\/creator\/chats\/[^/]+/.test(pathname) ||
    /^\/creator\/campaigns\/[^/]+/.test(pathname) ||
    pathname === "/creator/profile/edit"
  );
}

function Badge({ count }: { count: number }) {
  if (!count) return null;
  return (
    <span className="absolute -right-2 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-danger-strong px-1 text-[10px] font-bold text-white">
      {count > UNREAD_BADGE_MAX ? `${UNREAD_BADGE_MAX}+` : count}
    </span>
  );
}

export function CreatorShell({ children, unreadCount }: { children: ReactNode; unreadCount: number }) {
  const pathname = usePathname();
  const hideTabs = hidesTabBar(pathname);

  return (
    <div className="flex min-h-screen">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-[232px] shrink-0 flex-col border-r border-line bg-canvas-subtle px-3 py-5 lg:flex">
        <Link href="/creator" className="mb-8 px-3">
          <ScoutLogo size={28} />
        </Link>
        <nav aria-label="Creator" className="flex flex-col gap-1">
          {TABS.map((tab) => {
            const active = tab.match(pathname);
            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors",
                  active ? "bg-tile text-fg" : "text-fg-muted hover:bg-tile/60 hover:text-fg",
                )}
              >
                <span className="relative">
                  {tab.icon}
                  {tab.href === "/creator/chats" ? <Badge count={unreadCount} /> : null}
                </span>
                {tab.label}
              </Link>
            );
          })}
        </nav>
        <p className="mt-auto px-3 text-xs leading-relaxed text-fg-subtle">Scout for creators</p>
      </aside>

      <div className={cn("flex min-w-0 flex-1 flex-col", !hideTabs && "pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0")}>
        {children}
      </div>

      {/* Phone bottom tab bar */}
      {!hideTabs ? (
        <nav
          aria-label="Creator"
          className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-canvas-subtle pb-[env(safe-area-inset-bottom)] lg:hidden"
        >
          <ul className="grid grid-cols-3">
            {TABS.map((tab) => {
              const active = tab.match(pathname);
              return (
                <li key={tab.href}>
                  <Link
                    href={tab.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors",
                      active ? "text-fg" : "text-fg-subtle",
                    )}
                  >
                    <span className="relative">
                      {tab.icon}
                      {tab.href === "/creator/chats" ? <Badge count={unreadCount} /> : null}
                    </span>
                    {tab.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      ) : null}
    </div>
  );
}

/** Sticky page header used by creator pages (title + optional back link and action). */
export function CreatorPageHeader({
  title,
  backHref,
  action,
}: {
  title: ReactNode;
  backHref?: string;
  action?: ReactNode;
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas-subtle pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex h-14 w-full max-w-3xl items-center gap-2 px-4">
        {backHref ? (
          <Link href={backHref} aria-label="Back" className="-ml-2 flex h-11 w-11 items-center justify-center rounded-xl text-fg-muted hover:bg-tile hover:text-fg">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M12.5 15l-5-5 5-5" />
            </svg>
          </Link>
        ) : (
          <Link href="/creator" className="mr-1 lg:hidden" aria-label="Scout home">
            <ScoutLogo size={24} showWordmark={false} />
          </Link>
        )}
        <h1 className="min-w-0 flex-1 truncate text-lg font-bold tracking-tight text-fg">{title}</h1>
        {action}
      </div>
    </header>
  );
}
