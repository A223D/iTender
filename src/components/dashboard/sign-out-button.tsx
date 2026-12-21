"use client";

import { createClient } from "@/utils/supabase/client";
import { leaveApp } from "@/lib/leave-app";

export function SignOutButton({ className }: { className?: string }) {
  const supabase = createClient();

  async function handleSignOut() {
    await leaveApp(supabase);
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      className={className ?? "rounded-xl border border-line px-4 py-2 text-sm font-semibold text-fg-muted transition hover:border-line-strong hover:text-fg"}
    >
      Sign out
    </button>
  );
}

