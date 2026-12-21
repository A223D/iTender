import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { BrandAvatar } from "@/components/creator/brand-avatar";
import { daysLeft } from "@/lib/dates";
import { compensationText, deadlineText, type FeedCampaign } from "@/lib/feed";

/** Feed card: tap anywhere to open the campaign. */
export function CreatorCampaignCard({ campaign, forYou }: { campaign: FeedCampaign; forYou: boolean }) {
  const hero = campaign.photoUrls[0] ?? null;
  const left = daysLeft(campaign.deadline);

  return (
    <Link
      href={`/creator/campaigns/${campaign.id}`}
      className="surface group block overflow-hidden rounded-card shadow-card transition-colors hover:border-line-strong"
    >
      <div className="relative aspect-[16/10] bg-tile">
        {hero ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={hero} alt="" loading="lazy" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[radial-gradient(70%_60%_at_30%_30%,rgb(var(--glow-brand)/0.25),transparent_70%)]">
            <BrandAvatar name={campaign.brandName} logoUrl={campaign.logoUrl} size={56} />
          </div>
        )}
        <span className="absolute right-3 top-3 rounded-full bg-black/70 px-2.5 py-1 text-xs font-semibold text-white">
          {deadlineText(left)}
        </span>
        {forYou ? (
          <Badge tone="accent" className="absolute left-3 top-3 bg-canvas/90">
            For you
          </Badge>
        ) : null}
      </div>

      <div className="p-4">
        <div className="flex items-center gap-2.5">
          <BrandAvatar name={campaign.brandName} logoUrl={campaign.logoUrl} size={28} className="rounded-lg" />
          <p className="min-w-0 truncate text-sm font-medium text-fg-muted">
            {campaign.brandName}
            {campaign.city ? <span className="text-fg-subtle"> · {campaign.city}</span> : null}
          </p>
        </div>
        <h2 className="mt-2.5 line-clamp-2 text-[17px] font-semibold leading-snug text-fg">{campaign.title}</h2>
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <Badge tone="brand">{compensationText(campaign.compensationType, campaign.compensationDetails)}</Badge>
          {campaign.contentTypes.slice(0, 2).map((type) => (
            <Badge key={type}>{type}</Badge>
          ))}
          {campaign.contentTypes.length > 2 ? <Badge>+{campaign.contentTypes.length - 2}</Badge> : null}
        </div>
      </div>
    </Link>
  );
}
