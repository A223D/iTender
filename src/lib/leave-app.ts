import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Clears this browser's session and leaves the signed-in app with a full page
 * load. A client-side navigation would keep the old pages in memory, so Back
 * would show a dead copy of the account.
 */
export async function leaveApp(supabase: SupabaseClient, { accountDeleted = false } = {}) {
  // A deleted account has no server session left to revoke: clear cookies only.
  await supabase.auth.signOut(accountDeleted ? { scope: "local" } : undefined).catch(() => {});
  // If the browser revives this page from its back/forward cache, reload it (→ /login).
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) window.location.reload();
  });
  window.location.replace("/");
}
