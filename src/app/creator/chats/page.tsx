import Link from "next/link";

import { BrandAvatar } from "@/components/creator/brand-avatar";
import { CreatorPageHeader } from "@/components/creator/creator-shell";
import { Badge } from "@/components/ui/badge";
import { MATCH_STATUS_LABEL, type MatchStatus } from "@/lib/collab";
import { relativeTime } from "@/lib/formatters";
import { requireRole } from "@/lib/session";
import { cn } from "@/lib/utils";

const one = <T,>(v: T | T[] | null | undefined): T | null => (Array.isArray(v) ? (v[0] ?? null) : (v ?? null));

type BrandJoin = { name?: string; business_profiles?: { brand_name?: string; logo_url?: string | null } | { brand_name?: string; logo_url?: string | null }[] | null };

function brandOf(owner: BrandJoin | BrandJoin[] | null | undefined) {
  const u = one(owner);
  const bp = one(u?.business_profiles);
  return { name: bp?.brand_name?.trim() || u?.name || "Business", logoUrl: bp?.logo_url ?? null };
}

export default async function CreatorChatsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;
  const { supabase, user } = await requireRole("creator");

  const [{ data: matchRows }, { data: swipeRows }, { data: unread }] = await Promise.all([
    supabase
      .from("matches")
      .select(
        `id, status, created_at, campaign_id,
         campaigns(title),
         business:users!matches_business_id_fkey(name, business_profiles(brand_name, logo_url)),
         messages(content, sender_id, created_at)`,
      )
      .eq("creator_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("swipes")
      .select(
        `campaign_id, pitch, created_at,
         campaigns(title, status, owner:users!campaigns_business_id_fkey(name, business_profiles(brand_name, logo_url)))`,
      )
      .eq("creator_id", user.id)
      .eq("direction", "right")
      .order("created_at", { ascending: false }),
    supabase.rpc("get_unread_counts", { p_user_id: user.id }),
  ]);

  const unreadMap = new Map(((unread ?? []) as { match_id: string; unread_count: number }[]).map((r) => [r.match_id, Number(r.unread_count)]));

  const matches = ((matchRows ?? []) as Record<string, unknown>[])
    .map((m) => {
      const msgs = ((m.messages as { content: string; sender_id: string; created_at: string }[] | null) ?? [])
        .slice()
        .sort((a, b) => b.created_at.localeCompare(a.created_at));
      const last = msgs[0] ?? null;
      return {
        id: String(m.id),
        campaignId: String(m.campaign_id),
        status: (m.status as MatchStatus | null) ?? "active",
        title: one(m.campaigns as { title?: string } | null)?.title?.trim() || "Campaign",
        brand: brandOf(m.business as BrandJoin),
        last,
        activityAt: last?.created_at ?? String(m.created_at),
        unread: unreadMap.get(String(m.id)) ?? 0,
      };
    })
    .sort((a, b) => b.activityAt.localeCompare(a.activityAt));

  const matchedCampaignIds = new Set(matches.map((m) => m.campaignId));
  const applied = ((swipeRows ?? []) as Record<string, unknown>[])
    .filter((s) => !matchedCampaignIds.has(String(s.campaign_id)))
    .map((s) => {
      const camp = one(s.campaigns as { title?: string; status?: string; owner?: BrandJoin } | null);
      return {
        campaignId: String(s.campaign_id),
        title: camp?.title?.trim() || "Campaign",
        open: camp?.status === "live",
        brand: brandOf(camp?.owner),
        pitch: (s.pitch as string | null) ?? null,
        createdAt: String(s.created_at),
      };
    });

  const active = tab === "applied" || (tab !== "matched" && matches.length === 0 && applied.length > 0) ? "applied" : "matched";

  const tabs = [
    { id: "matched", label: "Matched", count: matches.length },
    { id: "applied", label: "Applied", count: applied.length },
  ] as const;

  return (
    <>
      <CreatorPageHeader title="Chats" />
      <div className="mx-auto w-full max-w-3xl px-4 pb-8 pt-4">
        <div role="tablist" aria-label="Chats" className="mb-4 grid grid-cols-2 rounded-full border border-line bg-surface p-1">
          {tabs.map((t) => (
            <Link
              key={t.id}
              href={`/creator/chats?tab=${t.id}`}
              role="tab"
              aria-selected={active === t.id}
              replace
              className={cn(
                "flex min-h-10 items-center justify-center gap-2 rounded-full text-sm font-semibold transition-colors",
                active === t.id ? "bg-fg text-on-fg" : "text-fg-muted hover:text-fg",
              )}
            >
              {t.label}
              <span className={cn("text-xs", active === t.id ? "text-on-fg/70" : "text-fg-subtle")}>{t.count}</span>
            </Link>
          ))}
        </div>

        {active === "matched" ? (
          matches.length ? (
            <ul className="surface divide-y divide-line overflow-hidden rounded-card">
              {matches.map((m) => (
                <li key={m.id}>
                  <Link href={`/creator/chats/${m.id}`} className="flex min-h-[76px] items-center gap-3 px-4 py-3 transition-colors hover:bg-tile/50">
                    <BrandAvatar name={m.brand.name} logoUrl={m.brand.logoUrl} size={48} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className={cn("truncate text-[15px] text-fg", m.unread ? "font-bold" : "font-semibold")}>{m.brand.name}</p>
                        <span className={cn("shrink-0 text-xs", m.unread ? "text-accent" : "text-fg-subtle")}>{relativeTime(m.activityAt)}</span>
                      </div>
                      <p className="truncate text-xs text-fg-subtle">{m.title}</p>
                      <p className={cn("mt-0.5 truncate text-sm", m.unread ? "text-fg" : "text-fg-muted")}>
                        {m.last ? `${m.last.sender_id === user.id ? "You: " : ""}${m.last.content}` : "Say hi 👋"}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1.5">
                      {m.unread ? <Badge tone="count" size="sm">{m.unread}</Badge> : null}
                      {m.status !== "active" ? <Badge tone={m.status === "completed" ? "success" : "accent"} size="sm">{MATCH_STATUS_LABEL[m.status]}</Badge> : null}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              title="No collabs yet"
              text="When a business accepts your pitch, your chat with them appears here."
              href="/creator"
              cta="Find campaigns"
            />
          )
        ) : applied.length ? (
          <ul className="grid gap-3">
            {applied.map((a) => (
              <li key={a.campaignId}>
                <Link href={`/creator/campaigns/${a.campaignId}`} className="surface block rounded-card p-4 transition-colors hover:border-line-strong">
                  <div className="flex items-center gap-3">
                    <BrandAvatar name={a.brand.name} logoUrl={a.brand.logoUrl} size={40} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-fg">{a.title}</p>
                      <p className="truncate text-xs text-fg-subtle">
                        {a.brand.name} · applied {relativeTime(a.createdAt)}
                      </p>
                    </div>
                    <Badge tone={a.open ? "neutral" : "warning"} size="sm">{a.open ? "Pending" : "Closed"}</Badge>
                  </div>
                  {a.pitch ? <p className="mt-3 line-clamp-2 border-l-2 border-line-strong pl-3 text-sm italic text-fg-muted">{a.pitch}</p> : null}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            title="No applications yet"
            text="Tap “I'm interested” on a campaign and send a short pitch. It shows up here while the business decides."
            href="/creator"
            cta="Find campaigns"
          />
        )}
      </div>
    </>
  );
}

function EmptyState({ title, text, href, cta }: { title: string; text: string; href: string; cta: string }) {
  return (
    <div className="surface rounded-card px-6 py-12 text-center">
      <p className="text-lg font-semibold text-fg">{title}</p>
      <p className="mx-auto mt-2 max-w-[34ch] text-sm leading-relaxed text-fg-muted">{text}</p>
      <Link href={href} className="mt-5 inline-flex min-h-11 items-center rounded-full bg-fg px-5 text-sm font-semibold text-on-fg">
        {cta}
      </Link>
    </div>
  );
}
