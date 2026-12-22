"use client";

import { PUBLIC_NAV } from "@/components/public/public-links";
import { type FormEvent, type ReactNode, useState } from "react";

import { Button } from "@/components/ui/button";
import { ScoutLogo } from "@/components/ui/scout-logo";
import type { Audience } from "@/lib/audience";
import { isAudienceOpen, launchConfig, signInHref, signUpHref } from "@/lib/launch";
import { cn } from "@/lib/utils";

export type WaitlistRole = "creator" | "brand";

export type WaitlistFormState = {
  name: string;
  email: string;
  phone: string;
  instagramHandle: string;
  companyName: string;
  websiteUrl: string;
};

export const initialWaitlistForm: WaitlistFormState = {
  name: "",
  email: "",
  phone: "",
  instagramHandle: "",
  companyName: "",
  websiteUrl: "",
};

export function validateWaitlistForm(form: WaitlistFormState, role: WaitlistRole) {
  if (!form.name.trim()) return "Enter your name.";
  if (!form.email.trim() && !form.phone.trim()) return "Enter an email or phone number.";
  if (role === "creator" && !form.instagramHandle.trim()) return "Enter your Instagram handle.";
  if (role === "brand" && !form.companyName.trim()) return "Enter your company name.";
  return "";
}

export function getWaitlistRole(audience: Audience): WaitlistRole {
  return audience === "business" ? "brand" : "creator";
}

export const WAITLIST_ANCHOR_ID = "waitlist";
export const WAITLIST_FORM_ID = "waitlist-form";

/** Height of the sticky landing nav, used to offset in-page scrolling. */
export const LANDING_NAV_HEIGHT = 64;

/** Smooth-scrolls to an element below the sticky nav (instant when reduced motion is on). */
export function scrollToElement(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - LANDING_NAV_HEIGHT - 16);
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top, behavior: reduceMotion ? "auto" : "smooth" });
}

// ── Layout helpers ───────────────────────────────────────────────────────────

export function Container({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("mx-auto w-full max-w-[1200px] px-[18px] sm:px-7", className)}>{children}</div>;
}

export function SectionHeading({ title, children }: { title: ReactNode; children?: ReactNode }) {
  return (
    <div className="mx-auto mb-10 max-w-[680px] text-center sm:mb-12">
      <h2 className="text-balance text-[clamp(28px,3.8vw,46px)] font-bold uppercase leading-[1.06] tracking-[-0.02em] text-fg">
        {title}
      </h2>
      {children ? (
        <p className="mx-auto mt-5 max-w-[60ch] text-pretty text-[clamp(15px,1.5vw,19px)] leading-relaxed text-fg-muted">
          {children}
        </p>
      ) : null}
    </div>
  );
}

// ── Nav ──────────────────────────────────────────────────────────────────────

function MenuIcon({ open }: { open: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      {open ? (
        <path d="M4 4l12 12M16 4L4 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      ) : (
        <path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      )}
    </svg>
  );
}

export function Nav({
  aud,
  onGetStarted,
  homeHref = "#top",
  sectionPrefix = "",
}: {
  aud: Audience;
  /** Business → sign-in when the app is open, otherwise the waitlist (see lib/launch.ts). */
  onGetStarted: (which: Audience) => void;
  homeHref?: string;
  sectionPrefix?: string;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const close = () => setMenuOpen(false);

  const links = [
    { href: `${sectionPrefix}#why`, label: "Why Scout?" },
    { href: `${sectionPrefix}#showcase`, label: "How it works" },
    { href: "/discover-campaigns", label: "Discover campaigns" },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas-subtle pt-[env(safe-area-inset-top)]">
      <div className="flex h-16 items-center gap-3 px-[18px] sm:gap-5 sm:px-7">
        <a href={homeHref} onClick={close} className="shrink-0 rounded-lg" aria-label="Scout home">
          <ScoutLogo size={28} />
        </a>

        <nav aria-label="Primary" className="ml-3 hidden items-center gap-1 lg:flex">
          {links.map((link) => (
            <a
              key={link.label}
              href={link.href}
              className="whitespace-nowrap rounded-lg px-3 py-2 text-[13px] font-medium text-fg-muted transition-colors hover:bg-tile hover:text-fg"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-2">
          {launchConfig.appOpen || launchConfig.creatorsOpen ? (
            <Button asChild variant="outline" size="sm" className="hidden sm:inline-flex">
              <a href={signInHref()}>Log in</a>
            </Button>
          ) : (
            <Button variant="outline" size="sm" className="hidden sm:inline-flex" onClick={() => onGetStarted("business")}>
              Business login
            </Button>
          )}
          <Button size="sm" className="hidden lg:inline-flex" onClick={() => onGetStarted(aud)}>
            Get started
          </Button>
          <Button
            variant="ghost"
            size="icon"
            shape="rounded"
            className="text-fg lg:hidden"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="landing-mobile-menu"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <MenuIcon open={menuOpen} />
          </Button>
        </div>
      </div>

      {menuOpen ? (
        <div
          id="landing-mobile-menu"
          className="fixed inset-x-0 bottom-0 top-[calc(4rem+env(safe-area-inset-top))] z-40 flex flex-col gap-6 overflow-y-auto border-t border-line bg-canvas-subtle px-5 pb-[calc(2rem+env(safe-area-inset-bottom))] pt-4 lg:hidden"
        >
          <nav aria-label="Mobile" className="flex flex-col">
            {links.map((link) => (
              <a
                key={link.label}
                href={link.href}
                onClick={close}
                className="block border-b border-line px-1 py-3.5 text-base font-medium text-fg-muted transition-colors last:border-b-0 hover:text-fg"
              >
                {link.label}
              </a>
            ))}
          </nav>
          <div className="mt-auto flex flex-col gap-2.5">
            {launchConfig.appOpen || launchConfig.creatorsOpen ? (
              <Button asChild variant="outline" fullWidth>
                <a href={signInHref()} onClick={close}>Log in</a>
              </Button>
            ) : (
              <Button variant="outline" fullWidth onClick={() => { onGetStarted("business"); close(); }}>
                Business login
              </Button>
            )}
            <Button fullWidth onClick={() => { onGetStarted(aud); close(); }}>
              Get started
            </Button>
          </div>
        </div>
      ) : null}
    </header>
  );
}

// ── Waitlist form ────────────────────────────────────────────────────────────

const fieldClass = "field min-h-12 w-full text-[15px] font-medium sm:min-h-[54px]";
const labelClass = "text-[15px] font-semibold tracking-[-0.01em] text-fg";

function Field({ id, label, optional, children }: { id: string; label: string; optional?: boolean; children: ReactNode }) {
  return (
    <div className="grid gap-2">
      <label htmlFor={id} className={labelClass}>
        {label} {optional ? <span className="font-semibold text-fg-subtle">optional</span> : null}
      </label>
      {children}
    </div>
  );
}

function RoleOption({ value, label, checked, onSelect }: { value: WaitlistRole; label: string; checked: boolean; onSelect: () => void }) {
  return (
    <label
      className={cn(
        "relative grid cursor-pointer gap-1 rounded-2xl border p-3.5 transition-colors",
        checked ? "border-accent/60 bg-accent/10" : "border-line bg-field hover:border-line-strong",
      )}
    >
      <input type="radio" name="role" value={value} checked={checked} onChange={onSelect} className="peer sr-only" />
      <span className="text-[15px] font-semibold tracking-[-0.01em] text-fg">{label}</span>
      <span aria-hidden className="pointer-events-none absolute inset-0 rounded-2xl peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent" />
    </label>
  );
}

export function WaitlistSection({
  selectedRole,
  onRoleChange,
  onlyRole = null,
}: {
  selectedRole: WaitlistRole;
  onRoleChange: (role: WaitlistRole) => void;
  /** When one side is open, the waitlist only collects the other side. */
  onlyRole?: WaitlistRole | null;
}) {
  const [form, setForm] = useState<WaitlistFormState>(initialWaitlistForm);
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  function updateField<K extends keyof WaitlistFormState>(key: K, value: WaitlistFormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    if (status !== "idle") {
      setStatus("idle");
      setMessage("");
    }
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const role: WaitlistRole = isCreator ? "creator" : "brand";
    const validationError = validateWaitlistForm(form, role);
    if (validationError) {
      setStatus("error");
      setMessage(validationError);
      return;
    }

    setStatus("submitting");
    setMessage("");

    try {
      const response = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, role }),
      });
      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        setStatus("error");
        setMessage(typeof result?.error === "string" ? result.error : "Could not join the waitlist right now.");
        return;
      }
    } catch {
      setStatus("error");
      setMessage("Could not reach Scout. Check your connection and try again.");
      return;
    }

    setStatus("success");
    setMessage("You're on the waitlist. We'll be in touch soon.");
    setForm(initialWaitlistForm);
  }

  const isCreator = onlyRole ? onlyRole === "creator" : selectedRole === "creator";
  const isSubmitting = status === "submitting";

  return (
    <section className="py-5 sm:pb-8 sm:pt-11">
      <Container>
        <div
          id={WAITLIST_ANCHOR_ID}
          className="relative grid scroll-mt-20 gap-6 overflow-hidden rounded-[22px] border border-line bg-surface p-5 sm:rounded-[28px] sm:p-7 min-[861px]:grid-cols-[minmax(0,0.82fr)_minmax(320px,1fr)] min-[861px]:gap-9 min-[861px]:p-[42px]"
        >
          {/* Static corner glow */}
          <span
            aria-hidden
            className="pointer-events-none absolute -left-24 -top-28 h-80 w-80 rounded-full bg-[radial-gradient(circle,rgb(var(--glow-accent)/0.16),transparent_68%)]"
          />

          <div className="relative flex flex-col justify-center">
            <h1 className="text-balance text-[clamp(28px,3.8vw,46px)] font-bold leading-[1.06] tracking-[-0.02em] text-accent">
              Join the Paid Collab Pool
            </h1>
            <p className="mt-2 max-w-[44ch] text-pretty text-[clamp(15px,1.5vw,19px)] leading-relaxed text-fg-muted sm:mt-5">
              {onlyRole === "creator"
                ? "The Scout creator app is on its way. Tell us a bit about yourself and we'll let you know as soon as paid collabs open for creators."
                : "Be among the first to try Scout paid collabs. Tell us a bit about yourself so we can bring the right creators and businesses onto the platform as we grow."}
            </p>
          </div>

          <form
            id={WAITLIST_FORM_ID}
            onSubmit={onSubmit}
            noValidate
            className="relative grid scroll-mt-20 gap-2.5 rounded-[18px] border border-line bg-canvas-subtle p-4 sm:gap-3.5 sm:rounded-[22px] sm:p-[22px]"
          >
            <Field id="waitlist-name" label="Name">
              <input
                id="waitlist-name"
                name="name"
                className={fieldClass}
                value={form.name}
                onChange={(event) => updateField("name", event.target.value)}
                autoComplete="name"
                required
              />
            </Field>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field id="waitlist-email" label="Email">
                <input
                  id="waitlist-email"
                  name="email"
                  type="email"
                  inputMode="email"
                  className={fieldClass}
                  value={form.email}
                  onChange={(event) => updateField("email", event.target.value)}
                  autoComplete="email"
                  placeholder="you@example.com"
                />
              </Field>
              <Field id="waitlist-phone" label="Phone">
                <input
                  id="waitlist-phone"
                  name="phone"
                  type="tel"
                  inputMode="tel"
                  className={fieldClass}
                  value={form.phone}
                  onChange={(event) => updateField("phone", event.target.value)}
                  autoComplete="tel"
                  placeholder="Optional if email is added"
                />
              </Field>
            </div>

            {onlyRole ? (
              <p className="m-0 rounded-xl border border-line bg-surface px-3.5 py-3 text-[13px] leading-snug text-fg-muted">
                {onlyRole === "creator" ? "Are you a business? " : "Are you a creator? "}
                <a href={signUpHref(onlyRole === "creator" ? "business" : "creator")} className="font-semibold text-fg underline underline-offset-2">
                  {onlyRole === "creator" ? "Scout for Business is open — create an account" : "Scout for creators is open — create an account"}
                </a>
                .
              </p>
            ) : (
              <fieldset className="m-0 grid gap-2 border-0 p-0">
                <legend className={cn(labelClass, "mb-2")}>I am a</legend>
                <div className="grid grid-cols-2 gap-2.5">
                  <RoleOption value="creator" label="Creator" checked={isCreator} onSelect={() => onRoleChange("creator")} />
                  <RoleOption value="brand" label="Brand" checked={!isCreator} onSelect={() => onRoleChange("brand")} />
                </div>
              </fieldset>
            )}

            {isCreator ? (
              <Field id="waitlist-instagram" label="Instagram handle">
                <input
                  id="waitlist-instagram"
                  name="instagramHandle"
                  className={fieldClass}
                  value={form.instagramHandle}
                  onChange={(event) => updateField("instagramHandle", event.target.value)}
                  autoComplete="off"
                  autoCapitalize="none"
                  placeholder="@yourhandle"
                  required
                />
              </Field>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                <Field id="waitlist-company" label="Company name">
                  <input
                    id="waitlist-company"
                    name="companyName"
                    className={fieldClass}
                    value={form.companyName}
                    onChange={(event) => updateField("companyName", event.target.value)}
                    autoComplete="organization"
                    required
                  />
                </Field>
                <Field id="waitlist-website" label="Website" optional>
                  <input
                    id="waitlist-website"
                    name="websiteUrl"
                    type="url"
                    inputMode="url"
                    className={fieldClass}
                    value={form.websiteUrl}
                    onChange={(event) => updateField("websiteUrl", event.target.value)}
                    autoComplete="url"
                    autoCapitalize="none"
                    placeholder="https://example.com"
                  />
                </Field>
              </div>
            )}

            <div className="mt-0.5 flex flex-col items-stretch gap-3.5 sm:flex-row sm:items-center">
              <Button type="submit" size="lg" disabled={isSubmitting} className="w-full sm:w-auto">
                {isSubmitting ? "Joining..." : "Join the waitlist"}
              </Button>
              <p className="m-0 text-xs leading-snug text-fg-subtle">
                Email or phone is required. We will only use it for Scout launch updates.
              </p>
            </div>

            {message ? (
              <p
                role={status === "error" ? "alert" : "status"}
                className={cn(
                  "m-0 rounded-xl border px-3 py-2.5 text-[13px] leading-snug",
                  status === "success" ? "border-accent/25 bg-accent/10 text-accent" : "border-danger/25 bg-danger/10 text-danger",
                )}
              >
                {message}
              </p>
            ) : null}
          </form>
        </div>
      </Container>
    </section>
  );
}

// ── Footer ───────────────────────────────────────────────────────────────────

const footerLinkClass = "text-[13px] text-fg-muted transition-colors hover:text-fg";

function FooterColumn({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h4 className="eyebrow m-0 mb-3.5 text-[10.5px]">{title}</h4>
      <ul className="m-0 grid list-none gap-2.5 p-0">{children}</ul>
    </div>
  );
}

export function Footer({
  onGetStarted,
  onShowHowItWorks,
  homeHref = "#top",
}: {
  onGetStarted: (w: Audience) => void;
  onShowHowItWorks: (w: Audience) => void;
  homeHref?: string;
}) {
  return (
    <footer className="border-t border-line bg-canvas pb-[calc(3.5rem+env(safe-area-inset-bottom))] pt-12">
      <Container>
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
          <div>
            <a href={homeHref} aria-label="Scout home" className="inline-flex rounded-lg">
              <ScoutLogo size={26} wordmarkClassName="text-base" />
            </a>
            <p className="mt-3 max-w-[36ch] text-[13px] leading-relaxed text-fg-muted">The link between creators and businesses.</p>
          </div>
          <FooterColumn title="Creators">
            <li><button type="button" className={footerLinkClass} onClick={() => onGetStarted("creator")}>{isAudienceOpen("creator") ? "Join as a creator" : "Join creator waitlist"}</button></li>
            <li><button type="button" className={footerLinkClass} onClick={() => onShowHowItWorks("creator")}>How it works</button></li>
          </FooterColumn>
          <FooterColumn title="Businesses">
            <li>
              <button type="button" className={footerLinkClass} onClick={() => onGetStarted("business")}>
                {isAudienceOpen("business") ? "Start a campaign" : "Join business waitlist"}
              </button>
            </li>
            <li><button type="button" className={footerLinkClass} onClick={() => onShowHowItWorks("business")}>How it works</button></li>
          </FooterColumn>
          <FooterColumn title="Explore">
            {PUBLIC_NAV.map((link) => (
              <li key={link.href}><a href={link.href} className={footerLinkClass}>{link.label}</a></li>
            ))}
          </FooterColumn>
        </div>
        <div className="mt-10 flex flex-wrap justify-between gap-3 border-t border-line pt-6 font-mono text-[11px] text-fg-subtle">
          <span>© 2026 Scout · micro-influencer collaborations, locally</span>
          <span>made for creators &amp; the brands who get them</span>
        </div>
      </Container>
    </footer>
  );
}
