import Link from "next/link";

import { BrandAvatar } from "@/components/creator/brand-avatar";
import { publicCampaignPath } from "@/components/public/public-links";
import { daysLeft } from "@/lib/dates";
import { deadlineText, type FeedCampaign } from "@/lib/feed";
import { compensationLabel } from "@/lib/public-campaigns";

/** Plain, crawlable list of open campaigns. */
export function CampaignList({ campaigns }: { campaigns: FeedCampaign[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {campaigns.map((c) => (
        <li key={c.id}>
          <Link href={publicCampaignPath(c.id)} className="surface flex h-full flex-col gap-3 rounded-card p-5 transition-colors hover:border-line-strong">
            <span className="flex items-center gap-3">
              <BrandAvatar name={c.brandName} logoUrl={c.logoUrl} size={40} />
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-fg">{c.brandName}</span>
                <span className="block text-xs text-fg-subtle">{[c.city, c.industry].filter(Boolean).join(" · ")}</span>
              </span>
            </span>
            <span className="text-lg font-semibold leading-snug text-fg">{c.title}</span>
            <span className="text-sm text-fg-muted">{compensationLabel(c)}</span>
            <span className="mt-auto text-xs text-fg-subtle">
              {c.contentTypes.join(", ")} · {deadlineText(daysLeft(c.deadline))}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
