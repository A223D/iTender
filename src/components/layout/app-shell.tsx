"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { BrandAvatar } from "@/components/creator/brand-avatar";
import { SignOutButton } from "@/components/dashboard/sign-out-button";
import { CreatorAvatar } from "@/components/ui/creator-avatar";
import { ScoutLogo } from "@/components/ui/scout-logo";
import { UNREAD_BADGE_MAX } from "@/lib/app-config";
import type { Role } from "@/lib/roles";
import { cn } from "@/lib/utils";

type Tab = { href: string; label: string; icon: ReactNode; match: (path: string) => boolean; showsUnread?: boolean };

/** Whoever is signed in, shown at the top of the desktop sidebar. */
export type ShellIdentity = { name: string; photoUrl: string | null };

const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 1.9, strokeLinecap: "round", strokeLinejoin: "round" } as const;

const under = (path: string, base: string) => path === base || path.startsWith(`${base}/`);

/** Both roles get the same three-tab structure: work, chats, profile. */
const TABS: Record<Role, Tab[]> = {
  creator: [
    {
      href: "/creator",
      label: "Discover",
      match: (p) => p === "/creator" || under(p, "/creator/campaigns") || under(p, "/creator/brands"),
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
      match: (p) => under(p, "/creator/chats"), showsUnread: true,
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" {...stroke} aria-hidden>
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      ),
    },
    {
      href: "/creator/profile",
      label: "Profile",
      match: (p) => under(p, "/creator/profile") || under(p, "/creator/settings"),
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" {...stroke} aria-hidden>
          <circle cx="12" cy="8" r="4" />
          <path d="M4 20c0-4 4-7 8-7s8 3 8 7" />
        </svg>
      ),
    },
  ],
  business: [
    {
      href: "/dashboard",
      label: "Campaigns",
      match: (p) => under(p, "/dashboard") || under(p, "/campaigns") || under(p, "/creators"),
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" {...stroke} aria-hidden>
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
        </svg>
      ),
    },
    {
      href: "/matches",
      label: "Chats",
      match: (p) => under(p, "/matches"), showsUnread: true,
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" {...stroke} aria-hidden>
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      ),
    },
    {
      href: "/settings",
      label: "Profile",
      match: (p) => under(p, "/settings"),
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" {...stroke} aria-hidden>
          <circle cx="12" cy="8" r="4" />
          <path d="M4 20c0-4 4-7 8-7s8 3 8 7" />
        </svg>
      ),
    },
  ],
};

export function activeTab(role: Role, pathname: string): string | null {
  return TABS[role].find((tab) => tab.match(pathname))?.label ?? null;
}

/** Routes whose bottom edge belongs to the page on phones (composer, apply bar, save bar). */
export function hidesTabBar(pathname: string): boolean {
  return (
    /^\/creator\/chats\/[^/]+/.test(pathname) ||
    /^\/matches\/[^/]+/.test(pathname) ||
    /^\/creator\/campaigns\/[^/]+/.test(pathname) ||
    pathname === "/creator/profile/edit"
  );
}

/** Step-by-step flows with their own full-screen layout and exit button. */
export function isFullScreen(pathname: string): boolean {
  return pathname === "/campaigns/new";
}

function Badge({ count }: { count: number }) {
  if (!count) return null;
  return (
    <span className="absolute -right-2 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-danger-strong px-1 text-[10px] font-bold text-white">
      {count > UNREAD_BADGE_MAX ? `${UNREAD_BADGE_MAX}+` : count}
    </span>
  );
}

/** The signed-in frame for both roles: desktop sidebar, phone tab bar. */
export function AppShell({
  role,
  identity,
  unreadCount,
  notice,
  children,
}: {
  role: Role;
  identity: ShellIdentity;
  unreadCount: number;
  /** Optional card above the sidebar's sign-out button. */
  notice?: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const tabs = TABS[role];
  const navLabel = role === "creator" ? "Creator" : "Business";
  const hideTabs = hidesTabBar(pathname);

  if (isFullScreen(pathname)) return <>{children}</>;

  return (
    <div className="flex min-h-screen">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-[232px] shrink-0 flex-col overflow-y-auto border-r border-line bg-canvas-subtle px-3 py-5 lg:flex">
        <Link href={tabs[0].href} className="mb-6 px-3">
          <ScoutLogo size={28} />
        </Link>

        <div className="mb-6 flex items-center gap-3 px-3">
          <span className="shrink-0">
            {role === "business" ? (
              <BrandAvatar name={identity.name} logoUrl={identity.photoUrl} size={36} />
            ) : (
              <CreatorAvatar name={identity.name} photoUrl={identity.photoUrl} size="sm" />
            )}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold text-fg">{identity.name}</span>
            <span className="block text-xs text-fg-subtle">{navLabel} account</span>
          </span>
        </div>

        <nav aria-label={navLabel} className="flex flex-col gap-1">
          {tabs.map((tab) => {
            const active = tab.match(pathname);
            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors active:bg-tile",
                  active ? "bg-tile text-fg" : "text-fg-muted hover:bg-tile/60 hover:text-fg",
                )}
              >
                <span className="relative">
                  {tab.icon}
                  {tab.showsUnread ? <Badge count={unreadCount} /> : null}
                </span>
                {tab.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto space-y-3 pt-6">
          {notice}
          <SignOutButton className="min-h-11 w-full rounded-xl border border-line px-4 text-sm font-semibold text-fg-muted transition-colors hover:border-line-strong hover:text-fg" />
        </div>
      </aside>

      <div className={cn("flex min-w-0 flex-1 flex-col", !hideTabs && "pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0")}>
        {children}
      </div>

      {/* Phone bottom tab bar */}
      {!hideTabs ? (
        <nav
          aria-label={navLabel}
          className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-canvas-subtle pb-[env(safe-area-inset-bottom)] lg:hidden"
        >
          <ul className="grid grid-cols-3">
            {tabs.map((tab) => {
              const active = tab.match(pathname);
              return (
                <li key={tab.href}>
                  <Link
                    href={tab.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors active:bg-tile",
                      active ? "text-fg" : "text-fg-subtle",
                    )}
                  >
                    <span className="relative">
                      {tab.icon}
                      {tab.showsUnread ? <Badge count={unreadCount} /> : null}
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

/** Sticky header for signed-in pages (title + optional back link and actions). */
export function PageHeader({
  title,
  backHref,
  action,
  wide = false,
}: {
  title: ReactNode;
  backHref?: string;
  action?: ReactNode;
  /** Matches pages whose content uses the full desktop width. */
  wide?: boolean;
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas-subtle pt-[env(safe-area-inset-top)]">
      <div className={cn("mx-auto flex h-14 w-full items-center gap-2 px-4", wide ? "max-w-7xl lg:px-6" : "max-w-3xl")}>
        {backHref ? (
          <Link href={backHref} aria-label="Back" className="-ml-2 flex h-11 w-11 items-center justify-center rounded-xl text-fg-muted hover:bg-tile hover:text-fg">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M12.5 15l-5-5 5-5" />
            </svg>
          </Link>
        ) : (
          <Link href="/home" prefetch={false} className="mr-1 lg:hidden" aria-label="Scout home">
            <ScoutLogo size={24} showWordmark={false} />
          </Link>
        )}
        <h1 className="min-w-0 flex-1 truncate text-lg font-bold tracking-tight text-fg">{title}</h1>
        {action}
      </div>
    </header>
  );
}

/** Sign out in a phone page header; on desktop it lives in the sidebar. */
export function HeaderSignOut() {
  return <SignOutButton className="min-h-11 rounded-xl px-3 text-sm font-semibold text-fg-muted transition-colors hover:bg-tile hover:text-fg lg:hidden" />;
}
