import { describe, it, expect } from "vitest";

import {
  canMarkDelivered,
  canRate,
  chatPathFor,
  collabBanner,
  deliveredUpdate,
  isPitchMessage,
  isValidRating,
  myRating,
  ratingColumn,
  ratingUpdate,
  theirRating,
  type MatchProgress,
} from "@/lib/collab";

const m = (overrides: Partial<MatchProgress> = {}): MatchProgress => ({
  status: "active",
  creator_rating: null,
  business_rating: null,
  ...overrides,
});

describe("chatPathFor", () => {
  it("links each side to its own chat route", () => {
    expect(chatPathFor("creator", "m1")).toBe("/creator/chats/m1");
    expect(chatPathFor("business", "m1")).toBe("/matches/m1");
  });
});

describe("delivery", () => {
  it("only the creator can mark delivered, only while active", () => {
    expect(canMarkDelivered("creator", m())).toBe(true);
    expect(canMarkDelivered("creator", m({ status: null }))).toBe(true);
    expect(canMarkDelivered("business", m())).toBe(false);
    expect(canMarkDelivered("creator", m({ status: "delivered" }))).toBe(false);
    expect(canMarkDelivered("creator", m({ status: "completed" }))).toBe(false);
  });

  it("deliveredUpdate sets status and timestamp", () => {
    const now = new Date("2026-12-21T10:00:00Z");
    expect(deliveredUpdate(now)).toEqual({ status: "delivered", delivered_at: "2026-12-21T10:00:00.000Z" });
  });
});

describe("ratings", () => {
  it("each side writes its own column (same convention as the mobile app)", () => {
    expect(ratingColumn("creator")).toBe("creator_rating");
    expect(ratingColumn("business")).toBe("business_rating");
    const match = m({ creator_rating: 4, business_rating: 5 });
    expect(myRating("creator", match)).toBe(4);
    expect(theirRating("creator", match)).toBe(5);
  });

  it("rating opens after delivery until the viewer has rated", () => {
    expect(canRate("creator", m())).toBe(false);
    expect(canRate("creator", m({ status: "delivered" }))).toBe(true);
    expect(canRate("business", m({ status: "delivered" }))).toBe(true);
    expect(canRate("creator", m({ status: "delivered", creator_rating: 5 }))).toBe(false);
    expect(canRate("business", m({ status: "completed", creator_rating: 5 }))).toBe(true);
  });

  it("validates 1–5 whole stars", () => {
    for (const ok of [1, 3, 5]) expect(isValidRating(ok)).toBe(true);
    for (const bad of [0, 6, 2.5, "4", null]) expect(isValidRating(bad)).toBe(false);
    expect(() => ratingUpdate("creator", m({ status: "delivered" }), 0)).toThrow();
  });

  it("first rating only sets the viewer's column", () => {
    expect(ratingUpdate("creator", m({ status: "delivered" }), 5)).toEqual({ creator_rating: 5 });
  });

  it("second rating also completes the collab", () => {
    expect(ratingUpdate("business", m({ status: "delivered", creator_rating: 5 }), 4)).toEqual({ business_rating: 4, status: "completed" });
  });
});

describe("collabBanner", () => {
  it("nudges the creator to deliver, but not the business", () => {
    expect(collabBanner("creator", m())).toMatch(/mark it delivered/);
    expect(collabBanner("business", m())).toBeNull();
  });

  it("prompts both sides to rate after delivery", () => {
    expect(collabBanner("creator", m({ status: "delivered" }))).toMatch(/Rate/);
    expect(collabBanner("business", m({ status: "delivered" }))).toMatch(/Rate/);
  });

  it("thanks people who rated", () => {
    expect(collabBanner("creator", m({ status: "delivered", creator_rating: 5 }))).toMatch(/Waiting/);
    expect(collabBanner("creator", m({ status: "completed", creator_rating: 5, business_rating: 4 }))).toMatch(/completed/);
  });
});

describe("completion after rating (re-read from the database)", () => {
  it("needs completion only when both ratings exist and status isn't completed yet", async () => {
    const { isFullyRated, needsCompletion } = await import("@/lib/collab");
    expect(isFullyRated(m({ creator_rating: 5, business_rating: 4 }))).toBe(true);
    expect(isFullyRated(m({ creator_rating: 5 }))).toBe(false);
    // The stale-screen case: business rated last but its screen never saw the creator's rating.
    expect(needsCompletion(m({ status: "delivered", creator_rating: 5, business_rating: 4 }))).toBe(true);
    expect(needsCompletion(m({ status: "completed", creator_rating: 5, business_rating: 4 }))).toBe(false);
    expect(needsCompletion(m({ status: "delivered", business_rating: 4 }))).toBe(false);
  });
});

describe("isPitchMessage", () => {
  const at = "2026-12-21T05:41:40.483818+00:00";
  it("recognises the pitch posted in the same instant as the match", () => {
    expect(isPitchMessage(at, at)).toBe(true);
    expect(isPitchMessage("2026-12-21T05:41:55+00:00", at)).toBe(false);
  });
  it("treats missing timestamps as a normal message", () => {
    expect(isPitchMessage(undefined, undefined)).toBe(false);
  });
});
