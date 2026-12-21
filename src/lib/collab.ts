import type { Role } from "@/lib/roles";

/**
 * A match ("collab" in the UI) moves through these states:
 *   active → delivered (creator marks the content delivered)
 *          → completed (both sides have rated each other)
 * `cancelled` exists in the schema but nothing sets it yet.
 */
export type MatchStatus = "active" | "delivered" | "completed" | "cancelled";

export type MatchProgress = {
  status: string | null;
  creator_rating: number | null;
  business_rating: number | null;
};

export const MATCH_STATUS_LABEL: Record<MatchStatus, string> = {
  active: "In progress",
  delivered: "Delivered",
  completed: "Completed",
  cancelled: "Cancelled",
};

/** Chat URL for a viewer of the given role. */
export function chatPathFor(viewer: Role, matchId: string): string {
  return viewer === "creator" ? `/creator/chats/${matchId}` : `/matches/${matchId}`;
}

/** Only the creator marks the work delivered, and only while the collab is active. */
export function canMarkDelivered(viewer: Role, match: MatchProgress): boolean {
  return viewer === "creator" && (match.status ?? "active") === "active";
}

/**
 * Column holding the rating *given by* the viewer.
 * (`creator_rating` = the creator's rating of the business, as in the mobile app.)
 */
export function ratingColumn(viewer: Role): "creator_rating" | "business_rating" {
  return viewer === "creator" ? "creator_rating" : "business_rating";
}

export function myRating(viewer: Role, match: MatchProgress): number | null {
  return match[ratingColumn(viewer)];
}

export function theirRating(viewer: Role, match: MatchProgress): number | null {
  return match[ratingColumn(viewer === "creator" ? "business" : "creator")];
}

/** Rating opens once the work is delivered, until the viewer has rated. */
export function canRate(viewer: Role, match: MatchProgress): boolean {
  return (match.status === "delivered" || match.status === "completed") && myRating(viewer, match) == null;
}

export function isValidRating(stars: unknown): stars is number {
  return Number.isInteger(stars) && (stars as number) >= 1 && (stars as number) <= 5;
}

/**
 * The update to send when the viewer rates. When the other side has already
 * rated, the collab is marked completed in the same write.
 */
export function ratingUpdate(viewer: Role, match: MatchProgress, stars: number) {
  if (!isValidRating(stars)) throw new Error("Rating must be a whole number from 1 to 5");
  const update: Record<string, unknown> = { [ratingColumn(viewer)]: stars };
  if (theirRating(viewer, match) != null) update.status = "completed";
  return update;
}

/** Both sides have rated: the collab should be (or become) completed. */
export function isFullyRated(match: MatchProgress): boolean {
  return match.creator_rating != null && match.business_rating != null;
}

/**
 * Whether a freshly re-read match still needs its status set to completed.
 * Used after saving a rating, so completion never depends on a stale screen.
 */
export function needsCompletion(match: MatchProgress): boolean {
  return isFullyRated(match) && match.status !== "completed";
}

export function deliveredUpdate(now: Date = new Date()) {
  return { status: "delivered", delivered_at: now.toISOString() };
}

/** Short banner copy for the chat, from the viewer's point of view. */
export function collabBanner(viewer: Role, match: MatchProgress): string | null {
  const status = match.status ?? "active";
  if (status === "active") {
    return viewer === "creator"
      ? "When your content is live, mark it delivered so the business can review it."
      : null;
  }
  if (status === "delivered" || status === "completed") {
    if (myRating(viewer, match) == null) {
      return viewer === "creator"
        ? "Content delivered! Rate your experience with this business."
        : "The creator delivered their content! Rate your experience.";
    }
    if (status === "completed") return "Collab completed. Thanks for rating!";
    return "Thanks for rating! Waiting for the other side to rate.";
  }
  return null;
}

/**
 * When a business accepts a creator, a database trigger posts the creator's
 * pitch as the first chat message in the same transaction, so both rows carry
 * the same timestamp. It isn't news to anyone, so it triggers no notification.
 */
export function isPitchMessage(messageCreatedAt?: string | null, matchCreatedAt?: string | null): boolean {
  if (!messageCreatedAt || !matchCreatedAt) return false;
  return new Date(messageCreatedAt).getTime() === new Date(matchCreatedAt).getTime();
}
