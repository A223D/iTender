"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { ScoutLogo } from "@/components/ui/scout-logo";
import { createClient } from "@/utils/supabase/client";
import { uploadProfileImage } from "@/lib/image-upload";
import {
  BIO_MAX,
  BRAND_CATEGORIES,
  CANADIAN_CITIES,
  CREATOR_STEPS,
  GALLERY_MIN,
  GALLERY_SLOTS,
  MORE_LANGUAGES,
  PLATFORM_LABEL,
  PLATFORMS,
  TOP_LANGUAGES,
  charCount,
  creatorProfileRow,
  firstInvalidStep,
  parseFollowers,
  validateCreatorStep,
  type CreatorProfileDraft,
  type CreatorStepId,
  type GalleryItem,
  type InitialCreatorProfile,
  type Platform,
  type PlatformEntry,
} from "@/lib/creator-profile";
import { formatFollowers } from "@/lib/formatters";
import { cn } from "@/lib/utils";

type Slot = { url: string | null; file: File | null; preview: string | null; caption: string };

const emptySlots = (): Slot[] => Array.from({ length: GALLERY_SLOTS }, () => ({ url: null, file: null, preview: null, caption: "" }));

// ── Small building blocks ────────────────────────────────────────────────────

function Chip({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "min-h-11 rounded-full border px-4 text-sm font-semibold transition-colors",
        selected ? "border-accent/60 bg-accent/15 text-fg" : "border-line bg-field text-fg-muted hover:border-line-strong hover:text-fg",
      )}
    >
      {selected ? "✓ " : ""}
      {children}
    </button>
  );
}

function FieldLabel({ htmlFor, children, hint }: { htmlFor?: string; children: ReactNode; hint?: ReactNode }) {
  return (
    <div className="mb-2 flex items-baseline justify-between gap-3">
      <label htmlFor={htmlFor} className="text-sm font-semibold text-fg">
        {children}
      </label>
      {hint ? <span className="text-xs text-fg-subtle">{hint}</span> : null}
    </div>
  );
}

function Section({ title, sub, children }: { title: string; sub?: string; children: ReactNode }) {
  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-fg sm:text-2xl">{title}</h2>
        {sub ? <p className="mt-1 text-sm leading-relaxed text-fg-muted">{sub}</p> : null}
      </div>
      {children}
    </section>
  );
}

function ImagePicker({ onPick, children, className, label }: { onPick: (file: File) => void; children: ReactNode; className?: string; label: string }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <button type="button" aria-label={label} onClick={() => ref.current?.click()} className={className}>
        {children}
      </button>
      <input
        ref={ref}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onPick(file);
          e.target.value = "";
        }}
      />
    </>
  );
}

// ── The form ─────────────────────────────────────────────────────────────────

export function CreatorProfileForm({
  mode,
  userId,
  initial,
}: {
  mode: "onboarding" | "edit";
  userId: string;
  initial: InitialCreatorProfile;
}) {
  const router = useRouter();

  const [fullName, setFullName] = useState(initial.fullName);
  const [city, setCity] = useState(initial.city);
  const [photo, setPhoto] = useState<{ url: string | null; file: File | null; preview: string | null }>({ url: initial.photoUrl, file: null, preview: null });
  const [languages, setLanguages] = useState<string[]>(initial.languages);
  const [showMoreLanguages, setShowMoreLanguages] = useState(initial.languages.some((l) => (MORE_LANGUAGES as readonly string[]).includes(l)));
  const [platforms, setPlatforms] = useState<Record<Platform, PlatformEntry>>(initial.platforms);
  const [followerText, setFollowerText] = useState<Record<Platform, string>>(
    () => Object.fromEntries(PLATFORMS.map((p) => [p, initial.platforms[p].followers != null ? String(initial.platforms[p].followers) : ""])) as Record<Platform, string>,
  );
  const [bio, setBio] = useState(initial.bio);
  const [categories, setCategories] = useState<string[]>(initial.brandCategories);
  const [slots, setSlots] = useState<Slot[]>(() => {
    const s = emptySlots();
    initial.gallery.forEach((g, i) => (s[i] = { url: g.url, file: null, preview: null, caption: g.caption }));
    return s;
  });

  const [stepIndex, setStepIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);

  // Revoke object URLs we created for previews.
  useEffect(() => {
    return () => {
      if (photo.preview) URL.revokeObjectURL(photo.preview);
      slots.forEach((s) => s.preview && URL.revokeObjectURL(s.preview));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const draft: CreatorProfileDraft = useMemo(
    () => ({
      fullName,
      city,
      hasPhoto: !!(photo.url || photo.file),
      languages,
      platforms,
      bio,
      brandCategories: categories,
      galleryCount: slots.filter((s) => s.url || s.file).length,
    }),
    [fullName, city, photo, languages, platforms, bio, categories, slots],
  );

  const toggle = (list: string[], value: string) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);

  function setPlatform(p: Platform, patch: Partial<PlatformEntry>) {
    setPlatforms((prev) => ({ ...prev, [p]: { ...prev[p], ...patch } }));
    setError(null);
  }

  function pickPhoto(file: File) {
    if (photo.preview) URL.revokeObjectURL(photo.preview);
    setPhoto({ url: photo.url, file, preview: URL.createObjectURL(file) });
    setError(null);
  }

  function pickSlot(i: number, file: File) {
    setSlots((prev) => {
      const next = [...prev];
      if (next[i].preview) URL.revokeObjectURL(next[i].preview!);
      next[i] = { ...next[i], file, preview: URL.createObjectURL(file) };
      return next;
    });
    setError(null);
  }

  function clearSlot(i: number) {
    setSlots((prev) => {
      const next = [...prev];
      if (next[i].preview) URL.revokeObjectURL(next[i].preview!);
      next[i] = { url: null, file: null, preview: null, caption: "" };
      return next;
    });
  }

  async function save() {
    const invalid = firstInvalidStep(draft);
    if (invalid) {
      setError(invalid.error);
      if (mode === "onboarding") setStepIndex(CREATOR_STEPS.findIndex((s) => s.id === invalid.step));
      return;
    }
    setSaving(true);
    setError(null);
    const supabase = createClient();
    try {
      const photoUrl = photo.file ? await uploadProfileImage(supabase, userId, photo.file, "profile") : photo.url;
      const gallery: GalleryItem[] = [];
      for (let i = 0; i < slots.length; i++) {
        const s = slots[i];
        if (s.file) gallery.push({ url: await uploadProfileImage(supabase, userId, s.file, "gallery", i), caption: s.caption });
        else if (s.url) gallery.push({ url: s.url, caption: s.caption });
      }

      const { error: userError } = await supabase.from("users").update({ name: fullName.trim(), city: city.trim() }).eq("id", userId);
      if (userError) throw new Error(userError.message);

      const { error: profileError } = await supabase
        .from("creator_profiles")
        .upsert(creatorProfileRow(userId, { photoUrl, bio, languages, platforms, brandCategories: categories, gallery }), { onConflict: "user_id" });
      if (profileError) throw new Error(profileError.message);

      router.push(mode === "onboarding" ? "/creator" : "/creator/profile");
      router.refresh();
    } catch (e) {
      console.error("[creator profile] save failed:", e);
      setError(e instanceof Error && /10 MB/.test(e.message) ? e.message : "Something went wrong saving your profile. Please try again.");
      setSaving(false);
    }
  }

  function next() {
    const stepError = validateCreatorStep(CREATOR_STEPS[stepIndex].id, draft);
    if (stepError) return setError(stepError);
    setError(null);
    if (stepIndex < CREATOR_STEPS.length - 1) {
      setStepIndex((i) => i + 1);
      topRef.current?.scrollIntoView({ block: "start" });
    } else {
      save();
    }
  }

  function back() {
    setError(null);
    setStepIndex((i) => Math.max(0, i - 1));
    topRef.current?.scrollIntoView({ block: "start" });
  }

  // ── Sections ─────────────────────────────────────────────────────────────

  const sections: Record<CreatorStepId, ReactNode> = {
    basics: (
      <Section title="Say hello" sub="This is what businesses see first.">
        <div className="flex items-center gap-4">
          <ImagePicker
            label={photo.url || photo.file ? "Change profile photo" : "Add profile photo"}
            onPick={pickPhoto}
            className="relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-dashed border-line-strong bg-field text-fg-subtle"
          >
            {photo.preview || photo.url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photo.preview ?? photo.url!} alt="" className="h-full w-full object-cover" />
            ) : (
              <span className="text-3xl" aria-hidden>+</span>
            )}
          </ImagePicker>
          <p className="text-sm leading-relaxed text-fg-muted">A clear photo of you. Tap the circle to {photo.url || photo.file ? "change it" : "add one"}.</p>
        </div>
        <div>
          <FieldLabel htmlFor="cp-name">Full name</FieldLabel>
          <input id="cp-name" value={fullName} onChange={(e) => { setFullName(e.target.value); setError(null); }} autoComplete="name" placeholder="First and last name" className="field w-full" />
        </div>
        <div>
          <FieldLabel htmlFor="cp-city">City</FieldLabel>
          <input id="cp-city" list="cp-cities" value={city} onChange={(e) => { setCity(e.target.value); setError(null); }} autoComplete="address-level2" placeholder="e.g. Toronto" className="field w-full" />
          <datalist id="cp-cities">
            {CANADIAN_CITIES.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </div>
      </Section>
    ),
    languages: (
      <Section title="Languages" sub="Which languages do you create content in?">
        <div className="flex flex-wrap gap-2">
          {(showMoreLanguages ? [...TOP_LANGUAGES, ...MORE_LANGUAGES] : [...TOP_LANGUAGES]).map((l) => (
            <Chip key={l} selected={languages.includes(l)} onClick={() => { setLanguages((prev) => toggle(prev, l)); setError(null); }}>
              {l}
            </Chip>
          ))}
        </div>
        {!showMoreLanguages ? (
          <button type="button" onClick={() => setShowMoreLanguages(true)} className="min-h-11 text-sm font-semibold text-accent">
            Show more languages
          </button>
        ) : null}
      </Section>
    ),
    platforms: (
      <Section title="Your platforms" sub="Add at least one. Follower counts can be rough, like 12.4k.">
        {PLATFORMS.map((p) => (
          <div key={p} className="rounded-2xl border border-line bg-canvas-subtle p-4">
            <p className="mb-3 text-sm font-semibold text-fg">{PLATFORM_LABEL[p]}</p>
            <div className="grid grid-cols-[1fr_7.5rem] gap-2">
              <div className="relative">
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-fg-subtle">@</span>
                <input
                  aria-label={`${PLATFORM_LABEL[p]} handle`}
                  value={platforms[p].handle}
                  onChange={(e) => setPlatform(p, { handle: e.target.value })}
                  autoCapitalize="none"
                  autoCorrect="off"
                  placeholder="handle"
                  className="field w-full pl-8"
                />
              </div>
              <input
                aria-label={`${PLATFORM_LABEL[p]} followers`}
                inputMode="decimal"
                value={followerText[p]}
                onChange={(e) => {
                  setFollowerText((prev) => ({ ...prev, [p]: e.target.value }));
                  setPlatform(p, { followers: parseFollowers(e.target.value) });
                }}
                placeholder="Followers"
                className="field w-full"
              />
            </div>
            {followerText[p] && platforms[p].followers == null ? (
              <p className="mt-2 text-xs text-danger">Use a number like 1200, 12.4k or 1.2m.</p>
            ) : platforms[p].followers != null ? (
              <p className="mt-2 text-xs text-fg-subtle">{formatFollowers(platforms[p].followers)} followers</p>
            ) : null}
          </div>
        ))}
      </Section>
    ),
    bio: (
      <Section title="About you" sub="Your niche, your audience, and what makes your content yours.">
        <div>
          <FieldLabel htmlFor="cp-bio" hint={<span className={charCount(bio) > BIO_MAX ? "text-danger" : undefined}>{charCount(bio)} / {BIO_MAX}</span>}>
            Bio
          </FieldLabel>
          <textarea
            id="cp-bio"
            rows={8}
            value={bio}
            onChange={(e) => { setBio(e.target.value); setError(null); }}
            placeholder="I'm a Toronto food creator posting weekly café and brunch reviews for 12k locals…"
            className="field w-full resize-y leading-relaxed"
          />
        </div>
      </Section>
    ),
    categories: (
      <Section title="Categories" sub="Campaigns from these kinds of businesses show up first in your feed.">
        <div className="flex flex-wrap gap-2">
          {BRAND_CATEGORIES.map((c) => (
            <Chip key={c} selected={categories.includes(c)} onClick={() => { setCategories((prev) => toggle(prev, c)); setError(null); }}>
              {c}
            </Chip>
          ))}
        </div>
      </Section>
    ),
    gallery: (
      <Section title="Your gallery" sub={`Show your best work: at least ${GALLERY_MIN} images, up to ${GALLERY_SLOTS}.`}>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {slots.map((s, i) => {
            const src = s.preview ?? s.url;
            return (
              <div key={i} className="space-y-2">
                <div className="relative">
                  <ImagePicker
                    label={src ? `Replace image ${i + 1}` : `Add image ${i + 1}`}
                    onPick={(f) => pickSlot(i, f)}
                    className="flex aspect-[4/5] w-full items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-line-strong bg-field text-fg-subtle"
                  >
                    {src ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={src} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <span className="text-2xl" aria-hidden>+</span>
                    )}
                  </ImagePicker>
                  {src ? (
                    <button
                      type="button"
                      aria-label={`Remove image ${i + 1}`}
                      onClick={() => clearSlot(i)}
                      className="absolute right-1.5 top-1.5 flex h-9 w-9 items-center justify-center rounded-full bg-black/70 text-white"
                    >
                      ✕
                    </button>
                  ) : null}
                </div>
                {src ? (
                  <input
                    aria-label={`Caption for image ${i + 1}`}
                    value={s.caption}
                    maxLength={120}
                    onChange={(e) => setSlots((prev) => prev.map((x, j) => (j === i ? { ...x, caption: e.target.value } : x)))}
                    placeholder="Caption (optional)"
                    className="field w-full px-3 py-2 text-sm"
                  />
                ) : null}
              </div>
            );
          })}
        </div>
      </Section>
    ),
  };

  const isLast = stepIndex === CREATOR_STEPS.length - 1;

  return (
    <div ref={topRef} className="mx-auto w-full max-w-2xl scroll-mt-20 px-4 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-6 lg:pb-12">
      {mode === "onboarding" ? (
        <>
          <div className="mb-6 flex items-center justify-between">
            <ScoutLogo size={26} />
            <span className="font-mono text-xs text-fg-subtle">
              Step {stepIndex + 1} / {CREATOR_STEPS.length}
            </span>
          </div>
          <div className="mb-8 grid grid-cols-6 gap-1.5" aria-hidden>
            {CREATOR_STEPS.map((s, i) => (
              <span key={s.id} className={cn("h-1.5 rounded-full", i <= stepIndex ? "bg-accent" : "bg-line")} />
            ))}
          </div>
          <div key={stepIndex} className="scout-fade-up">{sections[CREATOR_STEPS[stepIndex].id]}</div>
        </>
      ) : (
        <div className="space-y-10">
          {CREATOR_STEPS.map((s) => (
            <div key={s.id}>{sections[s.id]}</div>
          ))}
        </div>
      )}

      {error ? (
        <p role="alert" className="mt-6 rounded-xl border border-danger/25 bg-danger/10 px-4 py-3 text-sm font-medium text-danger">
          {error}
        </p>
      ) : null}

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-canvas-subtle px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 lg:static lg:mt-8 lg:border-0 lg:bg-transparent lg:p-0">
        <div className="mx-auto flex w-full max-w-2xl gap-3">
          {mode === "onboarding" ? (
            <>
              {stepIndex > 0 ? (
                <Button variant="secondary" size="lg" onClick={back} disabled={saving} className="flex-none">
                  Back
                </Button>
              ) : null}
              <Button size="lg" className="min-w-0 flex-1" onClick={next} disabled={saving}>
                {saving ? "Saving…" : isLast ? "Finish profile" : "Next"}
              </Button>
            </>
          ) : (
            <>
              <Button variant="secondary" size="lg" onClick={() => router.back()} disabled={saving} className="flex-none">
                Cancel
              </Button>
              <Button size="lg" className="min-w-0 flex-1" onClick={save} disabled={saving}>
                {saving ? "Saving…" : "Save changes"}
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
