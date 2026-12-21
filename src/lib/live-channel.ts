import type { RealtimeChannel, SupabaseClient } from "@supabase/supabase-js";

/**
 * Subscribes to a Realtime channel once the user's token is attached, and
 * returns the cleanup for a `useEffect`.
 *
 * Always use this instead of calling `.subscribe()` directly. On a warm load
 * the socket can open before the session is read from cookies; a channel that
 * joins then is anonymous, row-level security hides every row from it, and it
 * stays silent with no error.
 *
 *   useEffect(() => openLiveChannel(supabase, () => supabase.channel("x").on(…)), []);
 */
export function openLiveChannel(supabase: SupabaseClient, build: () => RealtimeChannel): () => void {
  let channel: RealtimeChannel | null = null;
  let cancelled = false;

  // No argument on purpose: a hand-passed token would stop automatic refreshes.
  supabase.realtime
    .setAuth()
    .catch((error: unknown) => console.error("[live] could not attach session:", error))
    .then(() => {
      if (!cancelled) channel = build().subscribe();
    });

  return () => {
    cancelled = true;
    if (channel) supabase.removeChannel(channel);
  };
}
