import Link from "next/link";
import { notFound } from "next/navigation";

import { ApplyBar, type ApplyState } from "@/components/creator/apply-bar";
import { BrandAvatar } from "@/components/creator/brand-avatar";
import { CreatorPageHeader } from "@/components/creator/creator-shell";
import { Badge } from "@/components/ui/badge";
import { daysLeft } from "@/lib/dates";
import { compensationText, deadlineText, FEED_CAMPAIGN_SELECT, toFeedCampaign } from "@/lib/feed";
import { requireRole } from "@/lib/session";

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-line bg-canvas-subtle px-4 py-3">
      <p className="eyebrow text-[10px]">{label}</p>
      <p className="mt-1 text-sm font-semibold text-fg">{children}</p>
    </div>
  );
}

export default async function CreatorCampaignPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user } = await requireRole("creator");

  const [{ data: row }, { data: swipe }, { data: match }] = await Promise.all([
    supabase.from("campaigns").select(FEED_CAMPAIGN_SELECT).eq("id", id).single(),
    supabase.from("swipes").select("direction, pitch").eq("creator_id", user.id).eq("campaign_id", id).maybeSingle(),
    supabase.from("matches").select("id").eq("creator_id", user.id).eq("campaign_id", id).maybeSingle(),
  ]);

  if (!row) notFound();
  const c = toFeedCampaign(row as Record<string, unknown>);
  const left = daysLeft(c.deadline);

  const swipeRow = swipe as { direction?: string; pitch?: string | null } | null;
  const initialState: ApplyState = match
    ? { kind: "matched", matchId: (match as { id: string }).id }
    : swipeRow?.direction === "right"
      ? { kind: "applied", pitch: swipeRow.pitch ?? null }
      : swipeRow?.direction === "left"
        ? { kind: "passed" }
        : { kind: "open" };

  const closed = c.status !== "live" && initialState.kind !== "matched";

  return (
    <>
      <CreatorPageHeader title={c.brandName} backHref="/creator" />
      <article className="mx-auto w-full max-w-3xl pb-[calc(7rem+env(safe-area-inset-bottom))] lg:px-4 lg:pb-10 lg:pt-4">
        {c.photoUrls[0] ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={c.photoUrls[0]} alt="" className="aspect-[16/10] w-full object-cover lg:rounded-card" />
        ) : null}

        <div className="px-4 pt-5 lg:px-0">
          <Link href={`/creator/brands/${c.businessId}`} className="inline-flex min-h-11 items-center gap-3 rounded-xl pr-2">
            <BrandAvatar name={c.brandName} logoUrl={c.logoUrl} size={40} />
            <span>
              <span className="block text-sm font-semibold text-fg">{c.brandName}</span>
              <span className="block text-xs text-fg-subtle">
                {[c.industry, c.city].filter(Boolean).join(" · ") || "View business"} →
              </span>
            </span>
          </Link>

          <h2 className="mt-4 text-balance text-2xl font-bold leading-tight tracking-tight text-fg sm:text-3xl">{c.title}</h2>

          {closed ? (
            <p className="mt-3 rounded-xl border border-line bg-tile px-3 py-2 text-sm text-fg-muted">This campaign is no longer accepting applications.</p>
          ) : null}

          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            <Fact label="Compensation">{compensationText(c.compensationType, c.compensationDetails)}</Fact>
            <Fact label="Deadline">{deadlineText(left)}</Fact>
            <Fact label="Creators needed">{c.creatorsNeeded}</Fact>
          </div>

          {c.contentTypes.length ? (
            <section className="mt-6">
              <h3 className="eyebrow mb-2">Content</h3>
              <div className="flex flex-wrap gap-1.5">
                {c.contentTypes.map((t) => (
                  <Badge key={t} size="md">{t}</Badge>
                ))}
              </div>
            </section>
          ) : null}

          <section className="mt-6">
            <h3 className="eyebrow mb-2">The brief</h3>
            <p className="whitespace-pre-line text-[15px] leading-relaxed text-fg-muted">{c.description}</p>
          </section>

          {c.compensationDetails && c.compensationType !== "paid" && c.compensationType !== "paid_product" ? (
            <section className="mt-6">
              <h3 className="eyebrow mb-2">Compensation details</h3>
              <p className="text-[15px] leading-relaxed text-fg-muted">{c.compensationDetails}</p>
            </section>
          ) : null}

          {c.referenceDocUrl ? (
            <a
              href={c.referenceDocUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 flex min-h-12 items-center gap-3 rounded-2xl border border-line bg-surface px-4 text-sm font-semibold text-fg hover:border-line-strong"
            >
              <span aria-hidden>📎</span>
              <span className="min-w-0 flex-1 truncate">{c.referenceDocName ?? "Reference document"}</span>
              <span className="text-fg-subtle">Open</span>
            </a>
          ) : null}

          {initialState.kind === "applied" && initialState.pitch ? (
            <section className="mt-6 rounded-2xl border border-success/25 bg-success/10 px-4 py-3">
              <h3 className="eyebrow mb-1 text-success">Your pitch</h3>
              <p className="text-sm leading-relaxed text-fg">{initialState.pitch}</p>
            </section>
          ) : null}
        </div>

        {!closed ? (
          <ApplyBar
            campaignId={c.id}
            brandName={c.brandName}
            campaignTitle={c.title}
            userId={user.id}
            initialState={initialState}
          />
        ) : null}
      </article>
    </>
  );
}
