"use client";

import { SUPPORT_EMAIL } from "@/lib/app-config";
import type { CSSProperties } from "react";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { createClient } from "@/utils/supabase/client";
import { FILE_SIZE_LIMITS } from "@/lib/app-config";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BrandGlow } from "@/components/ui/brand-glow";
import { Button } from "@/components/ui/button";
import { ConfettiBurst } from "@/components/ui/confetti-burst";
import { ScoutLogo as ScoutWordmark } from "@/components/ui/scout-logo";

const INDUSTRIES = [
  "UGC",
  "Food & Beverage",
  "Fashion & Apparel",
  "Beauty & Cosmetics",
  "Tech & Electronics",
  "Health & Wellness",
  "Travel & Hospitality",
  "Home & Lifestyle",
  "Sports & Fitness",
  "Entertainment",
  "Other",
];

const STEPS = [
  { id: "brand", label: "Your brand", sub: "Logo, name, location" },
  { id: "story", label: "Brand story", sub: "What you stand for" },
];

type InitialProfile = {
  brandName: string;
  industry: string;
  city: string;
  websiteUrl: string;
  brandValues: string;
  logoUrl: string | null;
};

type Props = {
  userId: string;
  email: string;
  name: string;
  initialProfile?: InitialProfile;
};

type FormData = {
  brandName: string;
  industry: string;
  city: string;
  websiteUrl: string;
  brandValues: string;
};

function stripWebsiteProtocol(value: string) {
  return value.trim().replace(/^https?:\/\//i, "").replace(/\/$/, "");
}

function normalizeWebsiteUrl(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return null;
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

export function BusinessOnboardingForm({ userId, email, name, initialProfile }: Props) {
  const router = useRouter();
  const supabase = createClient();
  // Fixed at first render: router.refresh() after saving brings back a profile,
  // which would otherwise flip a brand-new business into "updated" wording.
  const [isEditing] = useState(!!initialProfile);

  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const [saving, setSaving] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [confettiKey, setConfettiKey] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(initialProfile?.logoUrl ?? null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState<FormData>({
    brandName: initialProfile?.brandName ?? name,
    industry: initialProfile?.industry ?? "",
    city: initialProfile?.city ?? "",
    websiteUrl: initialProfile?.websiteUrl ? stripWebsiteProtocol(initialProfile.websiteUrl) : "",
    brandValues: initialProfile?.brandValues ?? "",
  });

  useEffect(() => {
    return () => {
      if (logoPreview?.startsWith("blob:")) URL.revokeObjectURL(logoPreview);
    };
  }, [logoPreview]);

  function set(key: keyof FormData, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function handleLogoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > FILE_SIZE_LIMITS.logo) {
      setError("Logo must be under 5 MB.");
      e.target.value = "";
      return;
    }
    setError(null);
    if (logoPreview?.startsWith("blob:")) URL.revokeObjectURL(logoPreview);
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  }

  function validateBasics() {
    if (!form.brandName.trim()) return "Please enter your business name.";
    if (!form.industry) return "Please select an industry.";
    if (!form.city.trim()) return "Please enter your city.";
    return null;
  }

  function handleNextStep() {
    const err = validateBasics();
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setDirection(1);
    setStep(1);
  }

  async function handleSubmit() {
    const basicsError = validateBasics();
    if (basicsError) {
      setDirection(-1);
      setStep(0);
      setError(basicsError);
      return;
    }

    if (!form.brandValues.trim()) {
      setError("Please tell creators about your brand.");
      return;
    }

    if (form.brandValues.length > 1000) {
      setError("Brand description must be under 1000 characters.");
      return;
    }

    setError(null);
    setSaving(true);

    try {
      let logoUrl: string | null = initialProfile?.logoUrl ?? null;
      if (logoFile) {
        const ext = logoFile.name.split(".").pop()?.toLowerCase() ?? "jpg";
        const path = `${userId}/logo-${Date.now()}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from("profile-images")
          .upload(path, logoFile, { upsert: true });

        if (uploadError) {
          console.error("[onboarding] Logo upload error:", uploadError.message);
        } else {
          logoUrl = supabase.storage.from("profile-images").getPublicUrl(path).data.publicUrl;
        }
      }

      const { error: userError } = await supabase.from("users").upsert(
        {
          id: userId,
          role: "business",
          name: form.brandName.trim(),
          email,
          city: form.city.trim(),
        },
        { onConflict: "id" },
      );

      if (userError) console.error("[onboarding] users upsert error:", userError.message);

      const { error: profileError } = await supabase.from("business_profiles").upsert(
        {
          user_id: userId,
          brand_name: form.brandName.trim(),
          industry: form.industry,
          logo_url: logoUrl,
          website_url: normalizeWebsiteUrl(form.websiteUrl),
          brand_values: form.brandValues.trim(),
        },
        { onConflict: "user_id" },
      );

      if (profileError) {
        console.error("[onboarding] business_profiles upsert error:", profileError.code, profileError.message);
        setError("Something went wrong saving your profile. Please try again.");
        return;
      }

      setCompleted(true);
      setConfettiKey((key) => key + 1);
      router.refresh();
    } catch (e) {
      console.error("[onboarding] Unexpected error:", e);
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen text-fg">
      <div className="flex min-h-screen w-full flex-col md:flex-row">
        <BrandPanel current={completed ? STEPS.length : step} isEditing={isEditing} />

        <section className="surface relative flex min-h-[680px] flex-1 flex-col rounded-none border-t-0 border-b-0 border-l-0 border-r-0">
          <ConfettiBurst trigger={confettiKey} />

          <div className="flex h-14 items-center justify-between border-b border-line px-5 sm:px-9">
            <div className="font-mono text-[11px] font-semibold uppercase text-fg-subtle">
              {completed ? (
                <span className="text-fg">Complete</span>
              ) : (
                <>
                  Step <span className="text-fg">{String(step + 1).padStart(2, "0")}</span>
                  <span className="text-fg-subtle"> / {String(STEPS.length).padStart(2, "0")}</span>
                </>
              )}
            </div>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => router.push("/dashboard")}
                className="text-xs font-semibold text-fg-muted transition hover:text-fg sm:text-sm"
              >
                Save & exit
              </button>
              <div className="hidden h-4 w-px bg-line sm:block" />
              {SUPPORT_EMAIL ? (
                <a
                  href={`mailto:${SUPPORT_EMAIL}?subject=Business%20onboarding%20help`}
                  className="hidden text-sm font-semibold text-fg-muted transition hover:text-fg sm:inline"
                >
                  Need help?
                </a>
              ) : null}
            </div>
          </div>

          <div className="relative flex-1 overflow-hidden">
            {completed ? (
              <CompletionScreen
                brandName={form.brandName.trim() || "Your brand"}
                isEditing={isEditing}
                onDashboard={() => router.push("/dashboard")}
              />
            ) : (
              <div
                key={step}
                style={{ "--dir": direction } as CSSProperties}
                className="scout-onboarding-step-in mx-auto max-w-[680px] px-5 py-10 sm:px-10 md:mx-0 lg:px-14 lg:py-12"
              >
                <h1 className="m-0 font-display text-4xl font-bold leading-tight text-fg sm:text-[38px]">
                  {step === 0 ? (
                    <>
                      Tell us about{" "}
                      <em className="text-brand-fg">your brand</em>.
                    </>
                  ) : (
                    <>
                      What is your brand{" "}
                      <em className="text-brand-fg">about</em>?
                    </>
                  )}
                </h1>
                <p className="mt-3 max-w-[480px] text-[15px] leading-7 text-fg-muted">
                  {step === 0
                    ? "These basics help us match you with creators in your space."
                    : "Give creators a sense of your values, voice, and the content you love."}
                </p>

                <div className="mt-8">
                  {step === 0 ? (
                    <BrandBasicsStep
                      form={form}
                      logoPreview={logoPreview}
                      logoInputRef={logoInputRef}
                      onLogoChange={handleLogoChange}
                      set={set}
                    />
                  ) : (
                    <BrandStoryStep form={form} set={set} />
                  )}
                </div>

                {error ? (
                  <p className="mt-5 rounded-xl border border-danger/25 bg-danger/10 px-4 py-3 text-sm font-medium text-danger">
                    {error}
                  </p>
                ) : null}
              </div>
            )}
          </div>

          {!completed ? (
            <div className="flex items-center gap-3 border-t border-line px-5 py-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:px-10 lg:px-14">
              {step > 0 ? (
                <Button
                  variant="secondary"
                  shape="rounded"
                  size="lg"
                  onClick={() => {
                    setError(null);
                    setDirection(-1);
                    setStep(0);
                  }}
                >
                  Back
                </Button>
              ) : null}
              <div className="flex-1" />
              <div className="hidden font-mono text-[11px] text-fg-subtle sm:block">{email}</div>
              <Button
                shape="rounded"
                size="lg"
                onClick={step === 0 ? handleNextStep : handleSubmit}
                disabled={saving}
                className="min-w-[180px]"
              >
                {saving ? (
                  <span className="flex items-center gap-2">
                    <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Saving…
                  </span>
                ) : step === 0
                  ? "Continue ->"
                  : isEditing
                    ? "Save changes ->"
                    : "Create your profile ->"}
              </Button>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}

function BrandBasicsStep({
  form,
  logoPreview,
  logoInputRef,
  onLogoChange,
  set,
}: {
  form: FormData;
  logoPreview: string | null;
  logoInputRef: React.RefObject<HTMLInputElement | null>;
  onLogoChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  set: (key: keyof FormData, value: string) => void;
}) {
  return (
    <div className="space-y-6">
      <div>
        <div className="mb-2 text-[11px] font-bold uppercase text-fg">Brand logo</div>
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => logoInputRef.current?.click()}
            className="surface relative flex h-[88px] w-[88px] shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-line-strong transition-colors hover:border-fg-subtle"
            aria-label={logoPreview ? "Change brand logo" : "Upload brand logo"}
          >
            {logoPreview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logoPreview} alt="Logo preview" className="h-full w-full object-cover" />
            ) : (
              <PlusIcon />
            )}
          </button>
          <div>
            <Button variant="secondary" shape="rounded" onClick={() => logoInputRef.current?.click()}>
              {logoPreview ? "Change logo" : "Upload logo"}
            </Button>
            <p className="mt-2 text-xs text-fg-subtle">Optional - JPG, PNG, WEBP</p>
          </div>
        </div>
        <input ref={logoInputRef} type="file" accept="image/*" className="hidden" onChange={onLogoChange} />
      </div>

      <FormField label="Business name" required>
        <Input
          type="text"
          value={form.brandName}
          onChange={(e) => set("brandName", e.target.value)}
          placeholder="e.g. Bloom Cafe"
          className="py-3.5"
        />
      </FormField>

      <FormField label="Industry" required>
        <Select value={form.industry} onValueChange={(v) => set("industry", v)}>
          <SelectTrigger className="py-3.5">
            <SelectValue placeholder="Select your industry…" />
          </SelectTrigger>
          <SelectContent>
            {INDUSTRIES.map((industry) => (
              <SelectItem key={industry} value={industry}>
                {industry}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FormField>

      <div className="grid gap-4 md:grid-cols-2">
        <FormField label="City" required>
          <Input
            type="text"
            value={form.city}
            onChange={(e) => set("city", e.target.value)}
            placeholder="e.g. Toronto"
            className="py-3.5"
          />
        </FormField>

        <FormField label="Website URL">
          <Input
            type="text"
            inputMode="url"
            value={form.websiteUrl}
            onChange={(e) => set("websiteUrl", stripWebsiteProtocol(e.target.value))}
            placeholder="yourbrand.com"
            className="py-3.5"
          />
        </FormField>
      </div>
    </div>
  );
}

function BrandStoryStep({ form, set }: { form: FormData; set: (key: keyof FormData, value: string) => void }) {
  const count = form.brandValues.length;

  return (
    <div className="space-y-5">
      <div>
        <div className="mb-2 flex items-baseline justify-between gap-4">
          <label className="text-[11px] font-bold uppercase text-fg">
            Brand bio <span className="text-brand-fg">*</span>
          </label>
          <span className={`font-mono text-xs font-medium ${count > 1000 ? "text-danger" : "text-fg-subtle"}`}>
            {count} / 1000
          </span>
        </div>
        <Textarea
          value={form.brandValues}
          onChange={(e) => set("brandValues", e.target.value)}
          rows={9}
          placeholder="Tell creators what your brand is about - your values, vibe, the kind of content you're looking for, and what makes working with you exciting."
          className="min-h-[220px] py-3.5 leading-7"
        />
      </div>

      <div className="overflow-hidden rounded-[14px] border border-line bg-canvas-subtle p-4 text-fg">
        <div className="mb-2 flex items-center gap-2">
          <SparkIcon />
          <div className="text-[11px] font-bold uppercase text-brand-fg">Need inspiration?</div>
        </div>
        <p className="text-sm leading-6 text-fg-muted">
          Mention your founding story, who you make things for, the look and feel you want, and any creators or
          brands you admire.
        </p>
      </div>
    </div>
  );
}

function BrandPanel({ current, isEditing }: { current: number; isEditing: boolean }) {
  return (
    <aside className="relative flex min-h-[430px] overflow-hidden border-line bg-canvas-subtle px-6 py-8 text-fg sm:px-10 md:min-h-screen md:w-[360px] md:shrink-0 md:flex-col md:border-r md:px-8 md:py-10 lg:w-[460px] lg:px-11">
      <BrandGlow />

      <div className="relative z-10 flex w-full flex-col">
        <div>
          <ScoutLogo />
          <div className="ml-[38px] mt-1 font-mono text-[11px] font-medium uppercase text-fg-subtle">For Business</div>
        </div>

        <div className="mt-9 lg:mt-16">
          <div className="mb-3 font-mono text-[11px] font-semibold uppercase text-brand-fg">
            -&gt; {isEditing ? "Brand profile" : "New brand setup"}
          </div>
          <h2 className="m-0 font-display text-[42px] font-bold leading-none text-fg">
            Make creators
            <br />
            <em className="text-brand-fg">fall</em> for
            <br />
            your brand.
          </h2>
          <p className="mt-5 max-w-[330px] text-sm leading-6 text-fg-muted">
            Two minutes to set up. Then Scout lines up creators in your city who actually fit your vibe.
          </p>
        </div>

        <ol className="mt-8 grid gap-3 p-0 lg:flex lg:flex-col lg:gap-1">
          {STEPS.map((item, index) => {
            const active = index === current;
            const done = index < current;

            return (
              <li key={item.id} className="flex items-start gap-3">
                <div className="flex flex-col items-center">
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition ${
                      done
                        ? "bg-brand text-on-brand"
                        : active
                          ? "bg-fg text-on-fg"
                          : "border border-line-strong text-fg-subtle"
                    }`}
                  >
                    {done ? <CheckIcon /> : index + 1}
                  </span>
                  {index < STEPS.length - 1 ? (
                    <span className={`mt-1 hidden h-6 w-px lg:block ${done ? "bg-brand" : "bg-line"}`} />
                  ) : null}
                </div>
                <div className="pt-1">
                  <div className={`text-sm font-semibold ${active || done ? "text-fg" : "text-fg-subtle"}`}>{item.label}</div>
                  <div className="mt-0.5 text-xs text-fg-subtle">{item.sub}</div>
                </div>
              </li>
            );
          })}
        </ol>

        <div className="hidden flex-1 lg:block" />

        <div className="mt-8 hidden flex-wrap gap-2 sm:flex">
          {[
            ["12k+", "creators"],
            ["140+", "cities"],
            ["48hr", "avg match"],
          ].map(([value, label]) => (
            <div key={label} className="inline-flex items-baseline gap-2 rounded-full border border-line bg-surface px-3 py-2">
              <span className="font-mono text-[13px] font-semibold text-fg">{value}</span>
              <span className="text-[11px] text-fg-muted">{label}</span>
            </div>
          ))}
        </div>

        <div className="mt-5 hidden rounded-[14px] border border-line bg-surface p-4 sm:block">
          <div className="mb-3 flex items-center gap-3">
            <div className="h-8 w-8 rounded-full border-2 border-fg bg-gradient-to-br from-brand-fg to-brand" />
            <div>
              <div className="text-xs font-semibold text-fg">Maya Okafor</div>
              <div className="text-[11px] text-fg-subtle">Founder, Bloom Cafe - Toronto</div>
            </div>
            <div className="flex-1" />
            <div className="flex gap-0.5">
              {[0, 1, 2, 3, 4].map((i) => (
                <StarIcon key={i} />
              ))}
            </div>
          </div>
          <p className="font-serif text-[15px] italic leading-6 text-fg">
            &quot;Found three creators in our city in a week. Our launch hit 2M views.&quot;
          </p>
        </div>
      </div>
    </aside>
  );
}

function CompletionScreen({
  brandName,
  isEditing,
  onDashboard,
}: {
  brandName: string;
  isEditing: boolean;
  onDashboard: () => void;
}) {
  return (
    <div className="scout-onboarding-step-in flex max-w-[560px] flex-col items-start px-5 py-16 sm:px-10 lg:px-14 lg:py-20">
      <div className="mb-8 flex h-[72px] w-[72px] items-center justify-center rounded-full surface text-fg">
        <svg width="36" height="36" viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <path d="M9 18.5L15 24.5L27 12.5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <h1 className="m-0 font-display text-[38px] font-bold leading-tight text-fg">
        {brandName} is {isEditing ? "updated" : "ready"}
        <br />
        to meet <em className="text-brand-fg">creators</em>.
      </h1>
      <p className="mt-4 max-w-[440px] text-[15px] leading-7 text-fg-muted">
        Your profile is live. Browse creators in your city or post your first brief, and Scout will surface
        matches as they roll in.
      </p>
      <Button shape="rounded" size="lg" className="mt-8" onClick={onDashboard}>
        Go to dashboard -&gt;
      </Button>
    </div>
  );
}

function FormField({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-2 block text-[11px] font-bold uppercase text-fg">
        {label} {required ? <span className="text-brand-fg">*</span> : null}
      </span>
      {children}
    </label>
  );
}

function ScoutLogo() {
  return <ScoutWordmark size={28} wordmarkClassName="text-2xl font-extrabold" />;
}

function PlusIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <path d="M14 6V22M6 14H22" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <path d="M2.5 6L4.75 8.25L9.5 3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function SparkIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M8 1L9.5 5.5L14 7L9.5 8.5L8 13L6.5 8.5L2 7L6.5 5.5L8 1Z" className="fill-brand-fg" />
    </svg>
  );
}

function StarIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 13 13" fill="none" aria-hidden="true">
      <path
        d="M6.5 1L8.18 4.4L12 4.95L9.25 7.6L9.86 11.4L6.5 9.6L3.14 11.4L3.75 7.6L1 4.95L4.82 4.4L6.5 1Z"
        className="fill-warning"
      />
    </svg>
  );
}


