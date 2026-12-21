"use client";

import { useSyncExternalStore } from "react";

import { getAudienceCookieValue, parseAudienceCookie, type Audience } from "@/lib/audience";

/*
 * The visitor's chosen audience (creator / business), persisted in the
 * `scout_audience` cookie so server pages (e.g. /discover-campaigns) can read it.
 *
 * useSyncExternalStore keeps the landing pages statically renderable: the
 * server renders the fallback, the client switches to the cookie value after
 * hydration, without setState-in-effect.
 */

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function readCookie(): Audience | null {
  return parseAudienceCookie(document.cookie);
}

export function storeAudience(audience: Audience) {
  document.cookie = getAudienceCookieValue(audience);
  listeners.forEach((listener) => listener());
}

/** Returns the stored audience, or `fallback` on the server / when none is stored. */
export function useStoredAudience(fallback: Audience = "creator"): Audience {
  const stored = useSyncExternalStore(subscribe, readCookie, () => null);
  return stored ?? fallback;
}
