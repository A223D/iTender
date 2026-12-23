import Link from "next/link";

import { AvailabilityToggle } from "@/components/creator/availability-toggle";
import { HeaderSignOut, PageHeader } from "@/components/layout/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CreatorAvatar } from "@/components/ui/creator-avatar";
import { connectedPlatforms, PLATFORM_LABEL, platformUrl, toInitialProfile } from "@/lib/creator-profile";
import { formatFollowers } from "@/lib/formatters";
import { requireRole } from "@/lib/session";

export default async function CreatorProfilePage() {
  const { supabase, user } = await requireRole("creator");

  const [{ data: userRow }, { data: profile }] = await Promise.all([
    supabase.from("users").select("name, city").eq("id", user.id).single(),
    supabase.from("creator_profiles").select("*").eq("user_id", user.id).single(),
  ]);

  const p = toInitialProfile(userRow, profile as Record<string, unknown> | null);
  const available = (profile as { availability?: boolean | null } | null)?.availability ?? true;
  const platforms = connectedPlatforms(p.platforms);

  return (
    <>
      <PageHeader
        title="Profile"
        action={
          <div className="flex items-center">
            <HeaderSignOut />
            <Link href="/creator/settings" aria-label="Settings" className="flex h-11 w-11 items-center justify-center rounded-xl text-fg-muted hover:bg-tile hover:text-fg">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            </Link>
          </div>
        }
      />
      <div className="mx-auto w-full max-w-3xl space-y-6 px-4 pb-10 pt-6">
        <div className="flex items-center gap-4">
          <div className="h-20 w-20 shrink-0 overflow-hidden rounded-full">
            {p.photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.photoUrl} alt="" className="h-full w-full object-cover" />
            ) : (
              <CreatorAvatar name={p.fullName} photoUrl={null} size="2xl" />
            )}
          </div>
          <div className="min-w-0">
            <h2 className="truncate text-2xl font-bold tracking-tight text-fg">{p.fullName || "Your name"}</h2>
            {p.city ? <p className="text-sm text-fg-muted">{p.city}</p> : null}
          </div>
        </div>

        <Button asChild variant="secondary" fullWidth size="lg">
          <Link href="/creator/profile/edit">Edit profile</Link>
        </Button>

        <AvailabilityToggle userId={user.id} initial={available} />

        {platforms.length ? (
          <section>
            <h3 className="eyebrow mb-2">Platforms</h3>
            <div className="grid gap-2 sm:grid-cols-3">
              {platforms.map((pl) => (
                <a
                  key={pl}
                  href={platformUrl(pl, p.platforms[pl].handle)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-14 flex-col justify-center rounded-2xl border border-line bg-surface px-4 py-2 hover:border-line-strong"
                >
                  <span className="text-xs text-fg-subtle">{PLATFORM_LABEL[pl]}</span>
                  <span className="truncate text-sm font-semibold text-fg">
                    @{p.platforms[pl].handle}
                    {p.platforms[pl].followers != null ? <span className="font-normal text-fg-muted"> · {formatFollowers(p.platforms[pl].followers)}</span> : null}
                  </span>
                </a>
              ))}
            </div>
          </section>
        ) : null}

        {p.bio ? (
          <section>
            <h3 className="eyebrow mb-2">About</h3>
            <p className="whitespace-pre-line text-[15px] leading-relaxed text-fg-muted">{p.bio}</p>
          </section>
        ) : null}

        {p.brandCategories.length || p.languages.length ? (
          <section className="space-y-3">
            {p.brandCategories.length ? (
              <div>
                <h3 className="eyebrow mb-2">Categories</h3>
                <div className="flex flex-wrap gap-1.5">{p.brandCategories.map((c) => <Badge key={c} tone="brand">{c}</Badge>)}</div>
              </div>
            ) : null}
            {p.languages.length ? (
              <div>
                <h3 className="eyebrow mb-2">Languages</h3>
                <div className="flex flex-wrap gap-1.5">{p.languages.map((l) => <Badge key={l}>{l}</Badge>)}</div>
              </div>
            ) : null}
          </section>
        ) : null}

        {p.gallery.length ? (
          <section>
            <h3 className="eyebrow mb-2">Gallery</h3>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {p.gallery.map((g) => (
                <figure key={g.url} className="overflow-hidden rounded-2xl border border-line bg-surface">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={g.url} alt={g.caption || ""} loading="lazy" className="aspect-[4/5] w-full object-cover" />
                  {g.caption ? <figcaption className="px-3 py-2 text-xs text-fg-muted">{g.caption}</figcaption> : null}
                </figure>
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </>
  );
}
