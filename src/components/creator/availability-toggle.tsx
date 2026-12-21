"use client";

import { useState } from "react";

import { createClient } from "@/utils/supabase/client";
import { cn } from "@/lib/utils";

/** "Available for collabs" switch, saved straight to creator_profiles.availability. */
export function AvailabilityToggle({ userId, initial }: { userId: string; initial: boolean }) {
  const [on, setOn] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);

  async function toggle() {
    const next = !on;
    setOn(next);
    setSaving(true);
    setError(false);
    const { error: dbError } = await createClient().from("creator_profiles").update({ availability: next }).eq("user_id", userId);
    setSaving(false);
    if (dbError) {
      setOn(!next);
      setError(true);
    }
  }

  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-surface px-4 py-3">
      <div>
        <p className="text-sm font-semibold text-fg">Available for collabs</p>
        <p className={cn("text-xs", error ? "text-danger" : "text-fg-subtle")}>
          {error ? "Couldn't save. Try again." : on ? "Businesses can see you're open to work." : "Businesses see you as not available right now."}
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label="Available for collabs"
        onClick={toggle}
        disabled={saving}
        className={cn("relative h-8 w-14 shrink-0 rounded-full transition-colors", on ? "bg-success" : "bg-line-strong")}
      >
        <span className={cn("absolute left-1 top-1 h-6 w-6 rounded-full bg-white shadow transition-transform", on ? "translate-x-6" : "translate-x-0")} />
      </button>
    </div>
  );
}
