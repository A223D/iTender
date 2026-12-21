"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { charCount, PITCH_MAX, PITCH_MIN, validatePitch } from "@/lib/creator-profile";
import { createClient } from "@/utils/supabase/client";

export type ApplyState =
  | { kind: "open" }
  | { kind: "applied"; pitch: string | null }
  | { kind: "passed" }
  | { kind: "matched"; matchId: string };

/**
 * Sticky bottom bar on a campaign page. "I'm interested" asks for a short
 * pitch (10–300 chars) and records a right swipe; "Pass" records a left swipe.
 */
export function ApplyBar({
  campaignId,
  brandName,
  campaignTitle,
  userId,
  initialState,
}: {
  campaignId: string;
  brandName: string;
  campaignTitle: string;
  userId: string;
  initialState: ApplyState;
}) {
  const router = useRouter();
  const [state, setState] = useState<ApplyState>(initialState);
  const [open, setOpen] = useState(false);
  const [pitch, setPitch] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const count = charCount(pitch.trim());
  const pitchError = validatePitch(pitch);

  async function record(direction: "right" | "left", text: string | null) {
    setBusy(true);
    setError(null);
    const supabase = createClient();
    // A creator who passed earlier already has a row: update it so they can change their mind.
    const { error: dbError } =
      state.kind === "passed"
        ? await supabase
            .from("swipes")
            .update({ direction, pitch: text })
            .eq("creator_id", userId)
            .eq("campaign_id", campaignId)
        : await supabase.from("swipes").insert({ creator_id: userId, campaign_id: campaignId, direction, pitch: text });
    setBusy(false);
    if (dbError) {
      setError("Something went wrong. Please try again.");
      return false;
    }
    return true;
  }

  async function submitPitch() {
    if (pitchError) {
      setError(pitchError);
      return;
    }
    if (await record("right", pitch.trim())) {
      setOpen(false);
      setState({ kind: "applied", pitch: pitch.trim() });
      router.refresh();
    }
  }

  async function pass() {
    if (await record("left", null)) {
      router.push("/creator");
      router.refresh();
    }
  }

  return (
    <>
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-canvas-subtle px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 lg:sticky lg:mt-6 lg:rounded-card lg:border">
        <div className="mx-auto flex w-full max-w-3xl items-center gap-3">
          {state.kind === "open" ? (
            <>
              <Button variant="outline" size="lg" onClick={pass} disabled={busy} className="flex-none">
                Pass
              </Button>
              <Button size="lg" className="min-w-0 flex-1" onClick={() => { setError(null); setOpen(true); }} disabled={busy}>
                I&apos;m interested
              </Button>
            </>
          ) : state.kind === "passed" ? (
            <>
              <p className="flex-1 text-sm text-fg-muted">You passed on this campaign.</p>
              <Button size="lg" onClick={() => setOpen(true)} disabled={busy}>
                I&apos;m interested
              </Button>
            </>
          ) : state.kind === "applied" ? (
            <>
              <p className="flex-1 text-sm text-fg-muted">
                <span className="font-semibold text-success">Applied.</span> {brandName} will review your pitch.
              </p>
              <Button asChild variant="secondary" size="lg">
                <Link href="/creator">Keep browsing</Link>
              </Button>
            </>
          ) : (
            <>
              <p className="flex-1 text-sm text-fg-muted">
                <span className="font-semibold text-accent">Matched!</span> You&apos;re collabing on this.
              </p>
              <Button asChild size="lg">
                <Link href={`/creator/chats/${state.matchId}`}>Open chat</Link>
              </Button>
            </>
          )}
        </div>
        {error && !open ? <p role="alert" className="mx-auto mt-2 max-w-3xl text-sm text-danger">{error}</p> : null}
      </div>

      <Sheet
        open={open}
        onOpenChange={setOpen}
        title={`Pitch ${brandName}`}
        description={`Why are you a great fit for “${campaignTitle}”? Keep it short and specific.`}
      >
        <textarea
          autoFocus
          value={pitch}
          onChange={(e) => { setPitch(e.target.value); setError(null); }}
          maxLength={PITCH_MAX + 50}
          rows={5}
          placeholder="e.g. I post weekly café reviews for 12k local foodies and would love to feature your new menu in a Reel."
          className="field w-full resize-none text-base leading-relaxed sm:text-sm"
          aria-describedby="pitch-count"
        />
        <div className="mt-2 flex items-center justify-between text-xs">
          <span className={error ? "text-danger" : "text-fg-subtle"} role={error ? "alert" : undefined}>
            {error ?? (count > 0 && count < PITCH_MIN ? `A few more characters (${count} / ${PITCH_MIN})` : " ")}
          </span>
          <span id="pitch-count" className={count > PITCH_MAX ? "text-danger" : "text-fg-subtle"}>
            {count} / {PITCH_MAX}
          </span>
        </div>
        <div className="mt-5 flex gap-3">
          <Button variant="secondary" size="lg" onClick={() => setOpen(false)} className="flex-none">
            Cancel
          </Button>
          <Button size="lg" className="min-w-0 flex-1" onClick={submitPitch} disabled={busy || !!pitchError}>
            {busy ? "Sending…" : "Send pitch"}
          </Button>
        </div>
      </Sheet>
    </>
  );
}
