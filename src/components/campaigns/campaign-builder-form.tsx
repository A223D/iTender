"use client";

import { SUPPORT_EMAIL } from "@/lib/app-config";
import { useState } from "react";
import { useRouter } from "next/navigation";

import { createClient } from "@/utils/supabase/client";
import { DOC_MIME_TYPES } from "@/lib/campaign-constants";
import { FILE_SIZE_LIMITS } from "@/lib/app-config";
import { addDays } from "@/lib/dates";
import { canPublishCampaign, launchConfig } from "@/lib/launch";
import { Step1Fields } from "./steps/step-1-fields";
import { Step2Fields } from "./steps/step-2-fields";
import { Step3Fields, type CouponState } from "./steps/step-3-fields";
import { BrandGlow } from "@/components/ui/brand-glow";
import { Button } from "@/components/ui/button";
import { ScoutLogo } from "@/components/ui/scout-logo";
import { ConfettiBurst } from "@/components/ui/confetti-burst";
import { Spinner } from "@/components/ui/spinner";

type FormData = {
  title: string;
  description: string;
  compensationType: string;
  compensationDetails: string;
  creatorsNeeded: string;
  deadline: string;
};

const CAMPAIGN_STEPS = [
  { label: "Campaign basics", sub: "Title & content types" },
  { label: "Brief & materials", sub: "Description & uploads" },
  { label: "Compensation", sub: "Budget, timing & launch" },
];

const STEP_HEADINGS = [
  <>Campaign <em className="text-fg-muted">basics</em>.</>,
  <>Brief & <em className="text-fg-muted">materials</em>.</>,
  <>Compensation & <em className="text-fg-muted">launch</em>.</>,
];

const STEP_SUBTITLES = [
  "Give your campaign a title and tell us what content you need.",
  "Describe what creators should make and share any reference materials.",
  "Set your budget type, creator count, and deadline.",
];

export function CampaignBuilderForm({ userId }: { userId: string }) {
  const router = useRouter();
  const supabase = createClient();

  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [published, setPublished] = useState(false);
  const [confettiKey, setConfettiKey] = useState(0);

  const [couponInput, setCouponInput] = useState("");
  const [coupon, setCoupon] = useState<CouponState>({ status: "idle" });

  const [selectedContentTypes, setSelectedContentTypes] = useState<Set<string>>(new Set());
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [docFile, setDocFile] = useState<File | null>(null);

  const [form, setForm] = useState<FormData>({
    title: "",
    description: "",
    compensationType: "paid",
    compensationDetails: "",
    creatorsNeeded: "1",
    deadline: addDays(14),
  });

  function setField(key: keyof FormData, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function toggleContentType(type: string) {
    setSelectedContentTypes((prev) => {
      const next = new Set(prev);
      if (next.has(type)) next.delete(type);
      else next.add(type);
      return next;
    });
  }

  function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > FILE_SIZE_LIMITS.image) {
      setError("Moodboard image must be under 5 MB.");
      e.target.value = "";
      return;
    }
    setError(null);
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  }

  function handleDocChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > FILE_SIZE_LIMITS.doc) {
      setError("Reference document must be under 15 MB.");
      e.target.value = "";
      return;
    }
    setError(null);
    setDocFile(file);
  }

  function validateStep(): string | null {
    if (step === 0) {
      if (!form.title.trim()) return "Please enter a campaign title.";
      if (form.title.trim().length > 80) return "Title must be under 80 characters.";
      if (selectedContentTypes.size === 0) return "Please select at least one content type.";
    }
    if (step === 1) {
      if (!form.description.trim()) return "Please enter a campaign description.";
      if (form.description.length > 1000) return "Description must be under 1000 characters.";
    }
    return null;
  }

  function handleNext() {
    const err = validateStep();
    if (err) { setError(err); return; }
    setError(null);
    setStep((s) => s + 1);
  }

  async function handleApplyCoupon() {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    setCoupon({ status: "validating" });
    try {
      const res = await fetch("/api/validate-coupon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const json = await res.json();
      if (json.valid) {
        setCoupon({ status: "valid", discount: json.discount });
      } else {
        setCoupon({ status: "invalid", message: json.error ?? "Invalid code" });
      }
    } catch {
      setCoupon({ status: "invalid", message: "Could not validate code. Try again." });
    }
  }

  async function handleSubmit() {
    // Same rule as the Publish button, so Enter in a field can't bypass it.
    if (!canPublish || saving) return;
    setError(null);
    setSaving(true);

    try {
      let photoUrls: string[] = [];
      if (imageFile) {
        const ext = imageFile.name.split(".").pop()?.toLowerCase() ?? "jpg";
        const path = `${userId}/${Date.now()}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from("campaign-images")
          .upload(path, imageFile, { upsert: true });
        if (uploadError) {
          console.error("[campaigns/new] image upload error:", uploadError.message);
        } else {
          photoUrls = [supabase.storage.from("campaign-images").getPublicUrl(path).data.publicUrl];
        }
      }

      let referenceDocUrl: string | null = null;
      let referenceDocName: string | null = null;
      if (docFile) {
        const ext = docFile.name.split(".").pop()?.toLowerCase() ?? "pdf";
        const path = `${userId}/${Date.now()}-doc.${ext}`;
        const { error: docUploadError } = await supabase.storage
          .from("campaign-images")
          .upload(path, docFile, {
            upsert: true,
            contentType: DOC_MIME_TYPES[ext] ?? "application/octet-stream",
          });
        if (docUploadError) {
          console.error("[campaigns/new] doc upload error:", docUploadError.message);
        } else {
          referenceDocUrl = supabase.storage.from("campaign-images").getPublicUrl(path).data.publicUrl;
          referenceDocName = docFile.name;
        }
      }

      const res = await fetch("/api/campaigns/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          couponCode: coupon.status === "valid" ? couponInput.trim().toUpperCase() : null,
          campaign: {
            title: form.title.trim(),
            content_types: [...selectedContentTypes],
            description: form.description.trim(),
            compensation_type: form.compensationType,
            compensation_details: form.compensationDetails.trim() || null,
            creators_needed: Math.max(1, parseInt(form.creatorsNeeded, 10) || 1),
            deadline: form.deadline,
            photo_urls: photoUrls,
            reference_doc_url: referenceDocUrl,
            reference_doc_name: referenceDocName,
          },
        }),
      });

      if (!res.ok) {
        const json = await res.json().catch(() => null);
        console.error("[campaigns/new] publish failed:", res.status);
        setError(json?.error ?? "Something went wrong creating your campaign. Please try again.");
        if (res.status === 402) setCoupon({ status: "invalid", message: json?.error ?? "Invalid code" });
        setSaving(false);
        return;
      }

      setPublished(true);
      setConfettiKey((k) => k + 1);
      setTimeout(() => router.push("/dashboard"), 2600);
    } catch (e) {
      console.error("[campaigns/new] unexpected error:", e);
      setError("An unexpected error occurred. Please try again.");
      setSaving(false);
    }
  }

  const isLastStep = step === 2;
  const canPublish = canPublishCampaign(coupon);

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden md:flex-row">
      <CampaignPanel currentStep={step} campaignTitle={form.title} />

      <section className="relative flex flex-1 flex-col surface">
        {/* ── Published success overlay ───────────────────────────────────────── */}
        {published ? (
          <div className="scout-onboarding-step-in absolute inset-0 z-20 flex flex-col items-center justify-center surface px-8 text-center">
            <ConfettiBurst trigger={confettiKey} />
            <div className="relative z-10">
              <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full surface text-4xl">
                🎉
              </div>
              <h2 className="font-display text-3xl font-bold text-fg">Campaign is live!</h2>
              <p className="mt-3 max-w-xs text-base text-fg-muted">
                <span className="font-semibold text-fg">{form.title}</span> is now visible to creators on Scout.
              </p>
              <p className="mt-6 text-sm text-fg-subtle">Redirecting to dashboard...</p>
            </div>
          </div>
        ) : null}

        {/* Step counter header */}
        <div className="flex h-14 items-center justify-between border-b border-line px-5 sm:px-9">
          <div className="font-mono text-[11px] font-semibold uppercase text-fg-subtle">
            Step{" "}
            <span className="text-fg">{String(step + 1).padStart(2, "0")}</span>
            <span className="text-fg-subtle"> / {String(CAMPAIGN_STEPS.length).padStart(2, "0")}</span>
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              className="text-xs font-semibold text-fg-muted transition hover:text-fg sm:text-sm"
            >
              Save & exit
            </button>
            <div className="hidden h-4 w-px bg-fg-subtle/20 sm:block" />
            {SUPPORT_EMAIL ? (
              <a
                href={`mailto:${SUPPORT_EMAIL}?subject=Campaign%20help`}
                className="hidden text-sm font-semibold text-fg-muted transition hover:text-fg sm:inline"
              >
                Need help?
              </a>
            ) : null}
          </div>
        </div>

        {/* Step content */}
        <div className="relative flex-1 overflow-auto">
          <div
            key={step}
            className="scout-onboarding-step-in mx-auto max-w-[620px] px-5 py-10 sm:px-10 md:mx-0 lg:px-12 lg:py-12"
          >
            <h1 className="font-display text-3xl font-bold leading-tight text-fg sm:text-[34px]">
              {STEP_HEADINGS[step]}
            </h1>
            <p className="mt-3 max-w-[460px] text-[15px] leading-7 text-fg-muted">
              {STEP_SUBTITLES[step]}
            </p>

            <div className="mt-8">
              {step === 0 ? (
                <Step1Fields
                  title={form.title}
                  selectedContentTypes={selectedContentTypes}
                  onTitleChange={(v) => setField("title", v)}
                  onTitleKeyDown={(e) => { if (e.key === "Enter") handleNext(); }}
                  onToggleContentType={toggleContentType}
                />
              ) : null}

              {step === 1 ? (
                <Step2Fields
                  description={form.description}
                  imagePreview={imagePreview}
                  docFile={docFile}
                  onDescriptionChange={(v) => setField("description", v)}
                  onImageChange={handleImageChange}
                  onDocChange={handleDocChange}
                  onRemoveDoc={() => setDocFile(null)}
                />
              ) : null}

              {step === 2 ? (
                <Step3Fields
                  compensationType={form.compensationType}
                  compensationDetails={form.compensationDetails}
                  creatorsNeeded={form.creatorsNeeded}
                  deadline={form.deadline}
                  couponInput={couponInput}
                  coupon={coupon}
                  showCoupon={launchConfig.publishRequiresCoupon}
                  setField={setField}
                  onCouponInputChange={(v) => {
                    setCouponInput(v);
                    if (coupon.status !== "idle") setCoupon({ status: "idle" });
                  }}
                  onApplyCoupon={handleApplyCoupon}
                  onCreatorsNeededKeyDown={(e) => { if (e.key === "Enter") handleSubmit(); }}
                />
              ) : null}
            </div>

            {error ? (
              <p className="mt-5 rounded-xl border border-danger/25 bg-danger/10 px-4 py-3 text-sm font-medium text-danger">
                {error}
              </p>
            ) : null}
          </div>
        </div>

        {/* Footer navigation */}
        <div className="flex items-center gap-3 border-t border-line bg-surface px-5 py-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:px-10 lg:px-12">
          {step > 0 ? (
            <Button variant="secondary" shape="rounded" size="lg" onClick={() => { setError(null); setStep((s) => s - 1); }}>
              Back
            </Button>
          ) : null}
          <div className="flex-1" />

          {!isLastStep ? (
            <Button shape="rounded" size="lg" className="min-w-[160px]" onClick={handleNext}>
              Continue -&gt;
            </Button>
          ) : canPublish ? (
            <Button shape="rounded" size="lg" className="min-w-[160px]" onClick={handleSubmit} disabled={saving}>
              {saving ? <><Spinner className="h-4 w-4" />Publishing...</> : "Publish Campaign ->"}
            </Button>
          ) : (
            <div className="flex flex-col items-end gap-1.5">
              <Button variant="secondary" shape="rounded" size="lg" disabled>
                Publish Campaign -&gt;
              </Button>
              <p className="text-right text-xs text-fg-muted">
                Apply your coupon code above to publish
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

const PANEL_STEPS = [
  { label: "Campaign basics", sub: "Title & content types" },
  { label: "Brief & materials", sub: "Description & uploads" },
  { label: "Compensation", sub: "Budget, timing & launch" },
];

function CampaignPanel({ currentStep, campaignTitle }: { currentStep: number; campaignTitle: string }) {
  return (
    <aside className="relative flex min-h-[360px] overflow-hidden border-line bg-canvas-subtle px-6 py-8 text-fg md:border-r sm:px-10 md:min-h-screen md:w-[340px] md:shrink-0 md:flex-col md:px-8 md:py-10 lg:w-[420px] lg:px-11">
      <BrandGlow />

      <div className="relative z-10 flex w-full flex-col">
        {/* Logo */}
        <div>
          <PanelLogo />
          <div className="ml-[38px] mt-1 font-mono text-[11px] font-medium uppercase text-fg-subtle">
            Campaign Creator
          </div>
        </div>

        {/* Heading */}
        <div className="mt-9 lg:mt-16">
          <div className="mb-3 font-mono text-[11px] font-semibold uppercase text-fg-muted">
            -&gt; New campaign
          </div>
          <h2 className="font-display text-[36px] font-bold leading-none text-fg">
            Launch a campaign
            <br />
            creators <em className="text-fg-muted">want</em>
            <br />
            to join.
          </h2>
          <p className="mt-5 max-w-[300px] text-sm leading-6 text-fg-muted">
            Set your brief once. Scout matches you with creators in your city who are ready to apply.
          </p>
        </div>

        {/* Step list */}
        <ol className="mt-8 grid gap-3 p-0 lg:flex lg:flex-col lg:gap-1">
          {PANEL_STEPS.map((item, index) => {
            const active = index === currentStep;
            const done = index < currentStep;
            return (
              <li key={item.label} className="flex items-start gap-3">
                <div className="flex flex-col items-center">
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition ${
                      done
                        ? "bg-fg text-on-fg"
                        : active
                          ? "border border-line-strong bg-tile text-fg"
                          : "border border-line text-fg-subtle"
                    }`}
                  >
                    {done ? <PanelCheckIcon /> : index + 1}
                  </span>
                  {index < PANEL_STEPS.length - 1 ? (
                    <span
                      className={`mt-1 hidden h-6 w-px lg:block ${done ? "bg-fg-muted" : "bg-line"}`}
                    />
                  ) : null}
                </div>
                <div className="pt-1">
                  <div className={`text-sm font-semibold ${active || done ? "text-fg" : "text-fg-subtle"}`}>
                    {item.label}
                  </div>
                  <div className="mt-0.5 text-xs text-fg-subtle">{item.sub}</div>
                </div>
              </li>
            );
          })}
        </ol>

        <div className="hidden flex-1 lg:block" />

        {/* Live preview or stats */}
        {campaignTitle.trim() ? (
          <div className="mt-8 hidden rounded-[14px] border border-line bg-surface p-4 sm:block">
            <div className="mb-1.5 font-mono text-[10px] font-semibold uppercase text-fg-subtle">
              Campaign preview
            </div>
            <div className="text-sm font-semibold leading-snug text-fg">
              {campaignTitle.trim()}
            </div>
          </div>
        ) : (
          <div className="mt-8 hidden flex-wrap gap-2 sm:flex">
            {[["12k+", "creators"], ["140+", "cities"], ["48hr", "avg match"]].map(([value, label]) => (
              <div
                key={label}
                className="inline-flex items-baseline gap-2 rounded-full border border-line bg-surface px-3 py-2"
              >
                <span className="font-mono text-[13px] font-semibold text-fg">{value}</span>
                <span className="text-[11px] text-fg-muted">{label}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}

function PanelLogo() {
  return <ScoutLogo size={28} wordmarkClassName="text-2xl font-extrabold" />;
}

function PanelCheckIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <path
        d="M2.5 6L4.75 8.25L9.5 3"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}



