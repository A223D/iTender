import Link from "next/link";

import { SignOutButton } from "@/components/dashboard/sign-out-button";
import { UNREAD_BADGE_MAX } from "@/lib/app-config";

export function MobileHeader({
  brandName,
  logoUrl,
  brandInitial,
  totalUnread,
  activePath,
}: {
  brandName: string;
  logoUrl: string | null;
  brandInitial: string;
  totalUnread: number;
  activePath: string;
}) {
  return (
    <header className="surface flex items-center justify-between rounded-none border-t-0 border-l-0 border-r-0 border-b border-b-line px-4 py-2 pt-[calc(0.5rem+env(safe-area-inset-top))] lg:hidden">
      {/* Brand identity */}
      <div className="flex items-center gap-2.5">
        {logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logoUrl} alt="Brand logo" className="h-8 w-8 rounded-xl object-cover" />
        ) : (
          <div className="flex h-8 w-8 items-center justify-center rounded-xl surface text-xs font-bold text-fg">
            {brandInitial}
          </div>
        )}
        <p className="text-sm font-bold text-fg">{brandName}</p>
      </div>

      {/* Action icons */}
      <div className="flex items-center gap-1">
        <Link
          href="/matches"
          className="relative flex h-11 w-11 items-center justify-center rounded-xl text-fg-muted transition hover:bg-tile hover:text-fg"
          aria-label="Messages"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
          {totalUnread > 0 ? (
            <span className="absolute right-1 top-1 flex h-4 min-w-4 px-0.5 items-center justify-center rounded-full bg-fg text-[9px] font-bold text-on-fg">
              {totalUnread > UNREAD_BADGE_MAX ? `${UNREAD_BADGE_MAX}+` : totalUnread}
            </span>
          ) : null}
        </Link>

        {activePath !== "/settings" ? (
          <Link
            href="/settings"
            className="flex h-11 w-11 items-center justify-center rounded-xl text-fg-muted transition hover:bg-tile hover:text-fg"
            aria-label="Settings"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="3" />
              <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
            </svg>
          </Link>
        ) : null}

        <SignOutButton />
      </div>
    </header>
  );
}
