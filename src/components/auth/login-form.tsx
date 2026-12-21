"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { createClient } from "@/utils/supabase/client";
import { Button } from "@/components/ui/button";
import { ScoutMark } from "@/components/ui/scout-logo";
import { ROLE_LABEL, roleConflictMessage, type Role } from "@/lib/roles";
import { postSignInPath, signInUser } from "@/lib/user-auth";
import { cn } from "@/lib/utils";

type Step = "email" | "otp";
/** "signin": returning users, no role needed. "signup": new users pick a role. */
type Mode = "signin" | "signup";

const TAGLINE: Record<Role | "any", string> = {
  any: "The link between creators and businesses",
  creator: "Get paid to post what you love",
  business: "Connect with creators and grow your brand",
};

function RolePicker({ value, onChange }: { value: Role | null; onChange: (role: Role) => void }) {
  return (
    <div role="radiogroup" aria-label="I am a" className="grid grid-cols-2 gap-2.5">
      {(["creator", "business"] as Role[]).map((role) => (
        <button
          key={role}
          type="button"
          role="radio"
          aria-checked={value === role}
          onClick={() => onChange(role)}
          className={cn(
            "min-h-[72px] rounded-2xl border px-4 py-3 text-left transition-colors",
            value === role ? "border-accent/60 bg-accent/10" : "border-line bg-field hover:border-line-strong",
          )}
        >
          <span className="block text-[15px] font-semibold text-fg">{ROLE_LABEL[role]}</span>
          <span className="mt-0.5 block text-xs leading-snug text-fg-muted">
            {role === "creator" ? "Find paid collabs" : "Run creator campaigns"}
          </span>
        </button>
      ))}
    </div>
  );
}

export function LoginForm({
  initialRole,
  conflictRole,
}: {
  /** From ?role= — opens in sign-up mode with this role picked. */
  initialRole: Role | null;
  /** From ?error=role_conflict&existing= — shown as a notice. */
  conflictRole: Role | null;
}) {
  const router = useRouter();
  const supabase = createClient();

  const [mode, setMode] = useState<Mode>(initialRole ? "signup" : "signin");
  const [role, setRole] = useState<Role | null>(initialRole);
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [conflict, setConflict] = useState<Role | null>(conflictRole);

  const digitRefs = useRef<(HTMLInputElement | null)[]>([]);
  const requestedRole = mode === "signup" ? role : null;

  async function handleSendCode() {
    setError(null);
    setConflict(null);
    if (mode === "signup" && !role) {
      setError("Choose whether you're a creator or a business.");
      return;
    }
    const trimmed = email.trim().toLowerCase();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError("Please enter a valid email address.");
      return;
    }
    setLoading(true);
    const redirectTo = `${window.location.origin}/auth/callback${requestedRole ? `?role=${requestedRole}` : ""}`;
    const { error: otpError } = await supabase.auth.signInWithOtp({
      email: trimmed,
      options: { emailRedirectTo: redirectTo },
    });
    setLoading(false);
    if (otpError) {
      setError(otpError.message);
      return;
    }
    setDigits(["", "", "", "", "", ""]);
    setStep("otp");
    setTimeout(() => digitRefs.current[0]?.focus(), 50);
  }

  function handleDigitChange(index: number, value: string) {
    const cleaned = value.replace(/\D/g, "");
    if (cleaned.length > 1) {
      const next = [...digits];
      for (let i = 0; i < 6 && i < cleaned.length; i++) next[index + i] = cleaned[i] ?? "";
      setDigits(next.slice(0, 6));
      digitRefs.current[Math.min(index + cleaned.length, 5)]?.focus();
      return;
    }
    const next = [...digits];
    next[index] = cleaned;
    setDigits(next);
    if (cleaned && index < 5) digitRefs.current[index + 1]?.focus();
  }

  function handleDigitKeyDown(index: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      if (digits.every((d) => d !== "")) handleVerify();
      return;
    }
    if (e.key === "Backspace") {
      if (digits[index]) {
        const next = [...digits];
        next[index] = "";
        setDigits(next);
      } else if (index > 0) {
        digitRefs.current[index - 1]?.focus();
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      digitRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      digitRefs.current[index + 1]?.focus();
    }
  }

  async function handleVerify() {
    setError(null);
    const token = digits.join("");
    if (token.length < 6) {
      setError("Please enter the full 6-digit code.");
      return;
    }
    setLoading(true);
    const { data, error: verifyError } = await supabase.auth.verifyOtp({
      email: email.trim().toLowerCase(),
      token,
      type: "email",
    });
    if (verifyError || !data.user) {
      setLoading(false);
      setError(verifyError?.message ?? "Invalid or expired code. Try resending.");
      return;
    }

    const result = await signInUser(supabase, data.user, requestedRole);

    if (result.kind === "conflict") {
      await supabase.auth.signOut();
      setLoading(false);
      setStep("email");
      setConflict(result.existingRole);
      return;
    }

    if (result.kind === "ok" && result.isNewUser) {
      fetch("/api/send-welcome", { method: "POST" }).catch(() => {});
    }

    router.push(postSignInPath(result));
    router.refresh();
  }

  async function handleResend() {
    setError(null);
    setDigits(["", "", "", "", "", ""]);
    setLoading(true);
    const { error: otpError } = await supabase.auth.signInWithOtp({ email: email.trim().toLowerCase() });
    setLoading(false);
    if (otpError) setError(otpError.message);
    else setTimeout(() => digitRefs.current[0]?.focus(), 50);
  }

  function switchMode(next: Mode) {
    setMode(next);
    setError(null);
    setConflict(null);
  }

  const tagline = TAGLINE[mode === "signup" && role ? role : "any"];

  return (
    <main className="relative flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-line bg-surface">
            <ScoutMark size={32} />
          </div>
          <div>
            <p className="text-xl font-bold text-fg">Scout</p>
            <p className="mt-1 text-sm text-fg-muted">{tagline}</p>
          </div>
        </div>

        <div className="surface-raised rounded-3xl p-6 sm:p-8">
          {conflict ? (
            <div role="alert" className="mb-6 rounded-2xl border border-accent/30 bg-accent/10 px-4 py-3 text-sm leading-6">
              <p className="font-semibold text-accent">Already registered as a {ROLE_LABEL[conflict].toLowerCase()}</p>
              <p className="mt-1 text-fg-muted">{roleConflictMessage(conflict)}</p>
            </div>
          ) : null}

          {step === "email" ? (
            <>
              <h1 className="text-2xl font-semibold tracking-tight text-fg">
                {mode === "signup" ? "Create your account" : "Welcome back"}
              </h1>
              <p className="mt-2 text-sm leading-6 text-fg-muted">
                {mode === "signup"
                  ? "Choose how you'll use Scout. Each email can be a creator or a business account, not both."
                  : "Enter your email and we'll send you a 6-digit sign-in code."}
              </p>

              <div className="mt-6 space-y-3">
                {mode === "signup" ? <RolePicker value={role} onChange={(r) => { setRole(r); setError(null); }} /> : null}
                <input
                  type="email"
                  inputMode="email"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setError(null); }}
                  onKeyDown={(e) => e.key === "Enter" && handleSendCode()}
                  placeholder={role === "business" && mode === "signup" ? "you@company.com" : "you@example.com"}
                  autoComplete="email"
                  aria-label="Email"
                  className="field w-full text-sm"
                />
                <Button shape="rounded" size="lg" fullWidth onClick={handleSendCode} disabled={loading || !email.trim()}>
                  {loading ? "Sending…" : "Send code →"}
                </Button>
              </div>

              {error ? (
                <p role="alert" className="mt-4 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
                  {error}
                </p>
              ) : null}

              <p className="mt-6 text-center text-sm text-fg-subtle">
                {mode === "signup" ? (
                  <>
                    Already have an account?{" "}
                    <button type="button" onClick={() => switchMode("signin")} className="font-semibold text-fg underline underline-offset-2">
                      Sign in
                    </button>
                  </>
                ) : (
                  <>
                    New to Scout?{" "}
                    <button type="button" onClick={() => switchMode("signup")} className="font-semibold text-fg underline underline-offset-2">
                      Create an account
                    </button>
                  </>
                )}
              </p>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => { setStep("email"); setError(null); }}
                className="mb-6 flex min-h-11 items-center gap-1.5 text-sm font-medium text-fg-muted transition hover:text-fg"
              >
                ← Back
              </button>

              <h1 className="text-2xl font-semibold tracking-tight text-fg">Check your email</h1>
              <p className="mt-2 text-sm leading-6 text-fg-muted">
                We sent a 6-digit code to <span className="font-semibold text-fg">{email.trim().toLowerCase()}</span>.
              </p>

              <div className="mt-8 flex justify-between gap-2">
                {digits.map((d, i) => (
                  <input
                    key={i}
                    ref={(el) => { digitRefs.current[i] = el; }}
                    type="text"
                    inputMode="numeric"
                    autoComplete={i === 0 ? "one-time-code" : "off"}
                    pattern="[0-9]*"
                    maxLength={6}
                    value={d}
                    onChange={(e) => handleDigitChange(i, e.target.value)}
                    onKeyDown={(e) => handleDigitKeyDown(i, e)}
                    onFocus={(e) => e.target.select()}
                    aria-label={`Digit ${i + 1}`}
                    className="field h-14 w-full p-0 text-center text-xl font-bold"
                  />
                ))}
              </div>

              <Button shape="rounded" size="lg" fullWidth className="mt-6" onClick={handleVerify} disabled={loading || digits.join("").length < 6}>
                {loading ? "Verifying…" : "Verify →"}
              </Button>

              {error ? (
                <p role="alert" className="mt-4 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
                  {error}
                </p>
              ) : null}

              <p className="mt-5 text-center text-sm text-fg-subtle">
                Didn&apos;t get it?{" "}
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={loading}
                  className="font-semibold text-fg-muted underline underline-offset-2 transition hover:text-fg disabled:opacity-40"
                >
                  Resend code
                </button>
              </p>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
