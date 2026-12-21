"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { Audience } from "@/lib/audience";
import { getStartedHref } from "@/lib/launch";
import { cn } from "@/lib/utils";
import {
  MockupMatches,
  MockupDashboard,
  MockupReview,
  MockupPhoneDiscover,
  MockupPhoneChat,
  MockupPhoneProfile,
  WindowFrame,
} from "@/components/home/landing-mockups";
import { Container, Footer, Nav, SectionHeading, scrollToElement } from "@/components/home/landing-shared";
import { storeAudience, useStoredAudience } from "@/components/home/use-stored-audience";

// ── Icons ────────────────────────────────────────────────────────────────────

function Icon({ size = 16, children }: { size?: number; children: ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {children}
    </svg>
  );
}
const IconStar = ({ size }: { size?: number }) => <Icon size={size}><path d="M12 2l3 7 7 .5-5.5 4.5L18 21l-6-4-6 4 1.5-7L2 9.5 9 9z" /></Icon>;
const IconCampaigns = ({ size }: { size?: number }) => (
  <Icon size={size}>
    <rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" />
    <rect x="14" y="14" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" />
  </Icon>
);
const IconUser = ({ size }: { size?: number }) => <Icon size={size}><circle cx="12" cy="8" r="4" /><path d="M4 20c0-4 4-7 8-7s8 3 8 7" /></Icon>;
const IconCheck = ({ size }: { size?: number }) => <Icon size={size}><path d="M5 12l5 5L20 7" /></Icon>;
const IconMessages = ({ size }: { size?: number }) => <Icon size={size}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></Icon>;
const IconGlobe = ({ size }: { size?: number }) => <Icon size={size}><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" /></Icon>;

const AUDIENCE_ICON: Record<Audience, ReactNode> = {
  creator: <IconStar size={15} />,
  business: <IconCampaigns size={15} />,
};

// ── Copy ─────────────────────────────────────────────────────────────────────

const AUD: Record<Audience, { label: string; headline: string; sub: string }> = {
  creator: {
    label: "Creator",
    headline: "GET PAID TO POST WHAT YOU LOVE",
    sub: "Discover campaigns from restaurants, cafés, shops, local artisans, and other businesses looking for creators like you.",
  },
  business: {
    label: "Business",
    headline: "FIND THE VOICES YOUR CUSTOMERS TRUST",
    sub: "Post opportunities, review applicants, and manage creator partnerships all in one place.",
  },
};

// ── Audience switch (pure CSS thumb, no layout measuring) ────────────────────

function AudienceSwitch({ value, onChange }: { value: Audience; onChange: (a: Audience) => void }) {
  return (
    <div
      role="tablist"
      aria-label="Choose your audience"
      className="relative inline-grid grid-cols-2 rounded-full border border-line bg-surface p-[5px]"
    >
      <span
        aria-hidden
        className={cn(
          "absolute bottom-[5px] left-[5px] top-[5px] w-[calc(50%-5px)] rounded-full bg-fg transition-transform duration-300 ease-out",
          value === "business" && "translate-x-full",
        )}
      />
      {(["creator", "business"] as Audience[]).map((k) => (
        <button
          key={k}
          type="button"
          role="tab"
          aria-selected={value === k}
          onClick={() => onChange(k)}
          className={cn(
            "relative z-10 inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full px-4 py-2.5 text-sm font-semibold leading-none transition-colors sm:px-5",
            value === k ? "text-on-fg" : "text-fg-muted hover:text-fg",
          )}
        >
          {AUDIENCE_ICON[k]}
          I&apos;m a {AUD[k].label}
        </button>
      ))}
    </div>
  );
}

// ── Hero ─────────────────────────────────────────────────────────────────────

function Hero({ aud, setAud, onGetStarted }: { aud: Audience; setAud: (a: Audience) => void; onGetStarted: (w: Audience) => void }) {
  const a = AUD[aud];

  return (
    <section id="top" className="relative flex min-h-[calc(100svh-4rem)] items-center overflow-hidden">
      <div className="absolute inset-0">
        <Image
          src={aud === "business" ? "/busimg.png" : "/creatorimg.png"}
          alt=""
          fill
          sizes="100vw"
          priority
          className="object-cover object-top"
        />
        <div className="absolute inset-0 bg-scrim/65" />
      </div>

      <Container className="relative py-16 sm:py-24">
        <div className="max-w-[520px]">
          <h1 className="mb-4 text-[clamp(36px,6vw,72px)] font-black uppercase leading-[1.05] tracking-[-0.02em] text-fg">
            {a.headline}
          </h1>
          <p className="mb-2 text-[clamp(15px,1.8vw,22px)] font-semibold text-fg/90">
            <span className="text-brand-fg">Scout:</span> the link between creators and businesses
          </p>
          <p className="mb-8 max-w-[440px] text-[clamp(15px,1.4vw,20px)] leading-relaxed text-fg-muted">{a.sub}</p>

          <div className="mb-4 flex flex-wrap gap-3">
            {(["creator", "business"] as Audience[]).map((k) => (
              <Button
                key={k}
                size="lg"
                variant={aud === k ? "brand" : "outline"}
                aria-pressed={aud === k}
                onClick={() => setAud(k)}
              >
                {AUDIENCE_ICON[k]} I&apos;m a {AUD[k].label}
              </Button>
            ))}
          </div>

          <Button size="lg" className="px-8 shadow-pop" onClick={() => onGetStarted(aud)}>
            Join Scout
          </Button>
        </div>
      </Container>
    </section>
  );
}

// ── Niche chips ──────────────────────────────────────────────────────────────

const NICHES: [string, string][] = [
  ["🍕", "Food & drink"], ["💪", "Fitness"], ["👗", "Fashion"], ["✨", "Beauty"],
  ["🌿", "Wellness"], ["🏡", "Home"], ["📸", "Photography"], ["☕", "Café"],
  ["🎨", "Art & craft"], ["🐱", "Pets"], ["💄", "Skincare"], ["🎵", "Music"],
];
const COLLAB_TYPES = [
  "Paid campaigns", "Gifted collabs", "Recurring partnerships", "Product launches",
  "Event coverage", "Brand ambassadors", "Store openings", "UGC opportunities",
];

function Niches() {
  const chip = "inline-flex items-center gap-2 whitespace-nowrap rounded-full border px-4 py-2 text-[13px] font-medium";
  return (
    <section className="py-10">
      <p className="eyebrow mb-6 text-center">One marketplace · every niche</p>
      <Container className="flex flex-col gap-4">
        <ul className="flex flex-wrap justify-center gap-3" aria-label="Niches">
          {NICHES.map(([emoji, label]) => (
            <li key={label} className={cn(chip, "border-line bg-surface text-fg-muted")}>
              <span aria-hidden className="text-sm">{emoji}</span>
              {label}
            </li>
          ))}
        </ul>
        <ul className="flex flex-wrap justify-center gap-3" aria-label="Collaboration types">
          {COLLAB_TYPES.map((label) => (
            <li key={label} className={cn(chip, "border-accent/25 bg-accent/5 text-accent")}>{label}</li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

// ── Why Scout ────────────────────────────────────────────────────────────────

const REASONS = [
  { icon: <IconUser size={18} />, title: "Matched on fit", text: "Creators and businesses are matched based on niche, location, audience, and goals, not just follower count." },
  { icon: <IconCheck size={18} />, title: "Clarity from the start", text: "Campaign details, deliverables, compensation, and timelines are visible up front." },
  { icon: <IconMessages size={18} />, title: "One place for every conversation", text: "Manage applications, messages, and collaborations in a single workspace." },
  { icon: <IconGlobe size={18} />, title: "Built for local connections", text: "Scout makes it easy for creators and businesses in the same community to discover and work with each other." },
];

function WhyScout() {
  return (
    <section id="why" className="scroll-mt-20 py-16 sm:py-24">
      <Container>
        <SectionHeading title="Why Scout?">
          We help creators discover relevant opportunities and help businesses find creators who match their brand.
        </SectionHeading>
        <div className="grid gap-4 md:grid-cols-2">
          {REASONS.map((reason) => (
            <Card key={reason.title} padding="md" radius="card" className="flex flex-col gap-3 transition-colors hover:border-accent/30">
              <span className="grid h-[38px] w-[38px] place-items-center rounded-[11px] border border-line bg-tile text-fg">{reason.icon}</span>
              <h3 className="m-0 text-[17px] font-semibold tracking-[-0.01em] text-fg">{reason.title}</h3>
              <p className="m-0 text-[13.5px] leading-relaxed text-fg-muted">{reason.text}</p>
            </Card>
          ))}
        </div>
      </Container>
    </section>
  );
}

// ── How it works ─────────────────────────────────────────────────────────────

type ShowcaseItem = { tag: string; h: string; bullets: string[]; art: () => ReactNode };

const SHOWCASE: Record<Audience, ShowcaseItem[]> = {
  creator: [
    {
      tag: "01 — DISCOVER",
      h: "Discover opportunities tailored to you",
      bullets: ["Create your free creator profile on the web", "Add your platforms, categories, and best work", "Browse campaigns ranked by fit"],
      art: () => <MockupPhoneDiscover />,
    },
    {
      tag: "02 — COLLABORATE",
      h: "Collaborate with businesses that want to work with you",
      bullets: ["Show interest in a campaign", "Chat with interested businesses", "Agree on deliverables and timelines"],
      art: () => <MockupPhoneChat />,
    },
    {
      tag: "03 — GROW",
      h: "Build your reputation and grow your network",
      bullets: ["Track your earnings and active campaigns", "Showcase your completed collaborations on your portfolio", "Establish credibility with future collaborators and build long-lasting business partnerships"],
      art: () => <MockupPhoneProfile />,
    },
  ],
  business: [
    {
      tag: "01 — LAUNCH",
      h: "Launch a campaign on our website in minutes",
      bullets: ["Set the your goals, compensation type + details, and deliverables", "Outline the type of content and creator that fits your campaign", "Publish your campaign"],
      art: () => <WindowFrame title="scout.app/matches"><MockupMatches /></WindowFrame>,
    },
    {
      tag: "02 — CONNECT",
      h: "Connect with the right creators for your campaign",
      bullets: ["Browse interested creators ranked by fit", "Review and compare creator profiles, content, and past collaborations", "Message creators that fit your goals and brand"],
      art: () => <WindowFrame title="scout.app/campaigns/spring-drop"><MockupReview /></WindowFrame>,
    },
    {
      tag: "03 — TRACK",
      h: "Track and stay on top of every campaign",
      bullets: ["Track active campaigns and all creator applications", "Monitor progress, deliverables, and deadlines", "Ensure campaigns stay on track from start to finish", "Build long-lasting creator partnerships"],
      art: () => <WindowFrame title="scout.app/dashboard"><MockupDashboard /></WindowFrame>,
    },
  ],
};

function Showcase({ aud, setAud }: { aud: Audience; setAud: (a: Audience) => void }) {
  const items = SHOWCASE[aud];
  // Step is remembered per audience so switching audience starts at step 1.
  const [stepByAudience, setStepByAudience] = useState<Record<Audience, number>>({ creator: 0, business: 0 });
  const step = stepByAudience[aud];
  const item = items[step];

  return (
    <section id="showcase" className="scroll-mt-20 pb-16 pt-14 sm:pb-24">
      <Container>
        <SectionHeading title="How it works">
          {aud === "creator" ? (
            <><strong className="text-fg">The creator portal.</strong> Everything you need, right from your phone.</>
          ) : (
            <><strong className="text-fg">The business workspace.</strong> Everything you need, on the big screen.</>
          )}
        </SectionHeading>

        <div className="-mt-4 mb-8 flex justify-center">
          <AudienceSwitch value={aud} onChange={setAud} />
        </div>

        <div className="mb-8 flex flex-wrap justify-center gap-2" role="tablist" aria-label="Steps">
          {items.map((it, i) => (
            <button
              key={it.tag}
              type="button"
              role="tab"
              aria-selected={step === i}
              onClick={() => setStepByAudience((prev) => ({ ...prev, [aud]: i }))}
              className={cn(
                "rounded-full border px-5 py-2.5 font-mono text-xs font-semibold tracking-[0.04em] transition-colors",
                step === i ? "border-brand/70 bg-brand/20 text-fg" : "border-line text-fg-muted hover:border-line-strong hover:text-fg",
              )}
            >
              {it.tag}
            </button>
          ))}
        </div>

        <div key={`${aud}-${step}`} className="scout-fade-up grid items-center gap-10 py-6 lg:grid-cols-[1fr_1.05fr] lg:gap-16 lg:py-10" role="tabpanel">
          <div>
            <h3 className="m-0 text-balance text-[clamp(24px,3vw,36px)] font-bold leading-[1.1] tracking-[-0.02em] text-fg">{item.h}</h3>
            <ol className="mt-5 grid list-none gap-3 p-0">
              {item.bullets.map((bullet, j) => (
                <li key={bullet} className="flex items-baseline gap-3 text-[clamp(15px,1.5vw,19px)] leading-relaxed text-fg-muted">
                  <span className="shrink-0 font-bold tabular-nums text-brand-fg">{j + 1}.</span>
                  {bullet}
                </li>
              ))}
            </ol>
          </div>
          <div className="flex min-w-0 justify-center">{item.art()}</div>
        </div>
      </Container>
    </section>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export function LandingPageV2() {
  const router = useRouter();
  const storedAudience = useStoredAudience("creator");
  const [chosenAudience, setChosenAudience] = useState<Audience | null>(null);
  const aud = chosenAudience ?? storedAudience;

  function setAud(next: Audience) {
    setChosenAudience(next);
    storeAudience(next);
  }

  function onGetStarted(which: Audience) {
    storeAudience(which);
    router.push(getStartedHref(which));
  }

  return (
    <>
      <Nav aud={aud} onGetStarted={onGetStarted} />
      <main>
        <Hero aud={aud} setAud={setAud} onGetStarted={onGetStarted} />
        <Niches />
        <WhyScout />
        <Showcase aud={aud} setAud={setAud} />
      </main>
      <Footer
        onGetStarted={onGetStarted}
        onShowHowItWorks={(which) => {
          setAud(which);
          requestAnimationFrame(() => scrollToElement("showcase"));
        }}
      />
    </>
  );
}
