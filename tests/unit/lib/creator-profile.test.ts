import { describe, it, expect } from "vitest";

import {
  BRAND_CATEGORIES,
  CREATOR_STEPS,
  LANGUAGES,
  charCount,
  connectedPlatforms,
  creatorProfileRow,
  firstInvalidStep,
  normalizeHandle,
  parseFollowers,
  parseGallery,
  platformUrl,
  toInitialProfile,
  validateCreatorStep,
  validatePitch,
  type CreatorProfileDraft,
} from "@/lib/creator-profile";

const emptyPlatforms = () => ({
  instagram: { handle: "", followers: null },
  tiktok: { handle: "", followers: null },
  youtube: { handle: "", followers: null },
});

const complete = (overrides: Partial<CreatorProfileDraft> = {}): CreatorProfileDraft => ({
  fullName: "Maya Okafor",
  city: "Toronto",
  hasPhoto: true,
  languages: ["English"],
  platforms: { ...emptyPlatforms(), instagram: { handle: "mayaplays", followers: 18400 } },
  bio: "Toronto food creator.",
  brandCategories: ["Food & Beverage"],
  galleryCount: 2,
  ...overrides,
});

describe("constants ported from the mobile app", () => {
  it("keep the same categories (shared with business industry)", () => {
    expect(BRAND_CATEGORIES).toContain("Food & Beverage");
    expect(BRAND_CATEGORIES).toHaveLength(11);
    expect(LANGUAGES.slice(0, 2)).toEqual(["English", "French"]);
  });

  it("has six onboarding steps in mobile order", () => {
    expect(CREATOR_STEPS.map((s) => s.id)).toEqual(["basics", "languages", "platforms", "bio", "categories", "gallery"]);
  });
});

describe("normalizeHandle", () => {
  it.each([
    ["@mayaplays", "mayaplays"],
    ["  maya ", "maya"],
    ["https://www.instagram.com/mayaplays/", "mayaplays"],
    ["https://tiktok.com/@maya", "maya"],
    ["@@maya", "maya"],
  ])("%j → %j", (raw, expected) => {
    expect(normalizeHandle(raw)).toBe(expected);
  });
});

describe("parseFollowers", () => {
  it.each([
    ["1200", 1200],
    ["12,400", 12400],
    ["12.4k", 12400],
    ["1.2M", 1200000],
    [" 3 K ", 3000],
  ])("%j → %d", (raw, expected) => {
    expect(parseFollowers(raw)).toBe(expected);
  });

  it("returns null for empty or unreadable input", () => {
    expect(parseFollowers("")).toBeNull();
    expect(parseFollowers("lots")).toBeNull();
    expect(parseFollowers("12kk")).toBeNull();
  });
});

describe("validateCreatorStep", () => {
  it("accepts a complete profile", () => {
    expect(firstInvalidStep(complete())).toBeNull();
  });

  it.each([
    ["basics", { hasPhoto: false }, /photo/],
    ["basics", { fullName: " " }, /name/],
    ["basics", { city: "" }, /city/],
    ["languages", { languages: [] }, /language/],
    ["platforms", { platforms: emptyPlatforms() }, /platform/],
    ["bio", { bio: "  " }, /yourself/],
    ["bio", { bio: "x".repeat(1001) }, /1000/],
    ["categories", { brandCategories: [] }, /category/],
    ["gallery", { galleryCount: 1 }, /2 images/],
  ] as const)("%s rejects %j", (step, overrides, message) => {
    expect(validateCreatorStep(step, complete(overrides as Partial<CreatorProfileDraft>))).toMatch(message);
  });

  it("counts emoji as one character for the bio limit", () => {
    expect(charCount("👋🏽")).toBeLessThanOrEqual(2);
    expect(validateCreatorStep("bio", complete({ bio: "😀".repeat(1000) }))).toBeNull();
  });

  it("reports the first incomplete step", () => {
    expect(firstInvalidStep(complete({ languages: [], galleryCount: 0 }))).toEqual({ step: "languages", error: expect.any(String) });
  });

  it("only counts platforms with a handle", () => {
    expect(connectedPlatforms({ ...emptyPlatforms(), tiktok: { handle: "@ ", followers: 5 } })).toEqual([]);
    expect(connectedPlatforms({ ...emptyPlatforms(), youtube: { handle: "@chan", followers: null } })).toEqual(["youtube"]);
  });
});

describe("validatePitch", () => {
  it("requires 10–300 characters", () => {
    expect(validatePitch("too short")).toMatch(/at least 10/);
    expect(validatePitch("I'd love to feature this!")).toBeNull();
    expect(validatePitch("x".repeat(301))).toMatch(/300/);
    expect(validatePitch(`   ${"x".repeat(10)}   `)).toBeNull();
  });
});

describe("creatorProfileRow", () => {
  it("writes the same columns as the mobile app, normalised", () => {
    const row = creatorProfileRow("u1", {
      photoUrl: "https://x/p.jpg",
      bio: "  Hello  ",
      languages: ["English"],
      platforms: {
        instagram: { handle: "@maya", followers: 100 },
        tiktok: { handle: "", followers: 999 },
        youtube: { handle: "chan", followers: null },
      },
      brandCategories: ["UGC"],
      gallery: [{ url: "https://x/1.jpg", caption: " brunch " }],
    });
    expect(row).toEqual({
      user_id: "u1",
      profile_photo_url: "https://x/p.jpg",
      bio: "Hello",
      languages: ["English"],
      instagram_handle: "maya",
      instagram_followers: 100,
      tiktok_handle: null,
      tiktok_followers: null, // no handle → no follower count
      youtube_handle: "chan",
      youtube_followers: null,
      brand_categories: ["UGC"],
      gallery_images: [{ url: "https://x/1.jpg", caption: "brunch" }],
    });
  });
});

describe("parseGallery", () => {
  it("reads {url, caption} objects and plain URLs, ignores junk, caps at 6", () => {
    const raw = [{ url: "a", caption: "one" }, "b", { nope: 1 }, null, { url: "" }, ...Array(10).fill("c")];
    const g = parseGallery(raw);
    expect(g[0]).toEqual({ url: "a", caption: "one" });
    expect(g[1]).toEqual({ url: "b", caption: "" });
    expect(g).toHaveLength(6);
    expect(parseGallery(null)).toEqual([]);
  });
});

describe("toInitialProfile", () => {
  it("maps database rows into form values", () => {
    const p = toInitialProfile(
      { name: "Maya", city: "Toronto" },
      { profile_photo_url: "p", bio: "b", languages: ["English"], instagram_handle: "maya", instagram_followers: 10, brand_categories: ["UGC"], gallery_images: [{ url: "g", caption: "" }] },
    );
    expect(p).toMatchObject({ fullName: "Maya", city: "Toronto", photoUrl: "p", languages: ["English"], brandCategories: ["UGC"] });
    expect(p.platforms.instagram).toEqual({ handle: "maya", followers: 10 });
    expect(p.platforms.tiktok).toEqual({ handle: "", followers: null });
  });

  it("uses the fallback name for brand-new creators", () => {
    expect(toInitialProfile(null, null, "From Google").fullName).toBe("From Google");
  });
});

describe("platformUrl", () => {
  it("builds public profile links", () => {
    expect(platformUrl("instagram", "@maya")).toBe("https://instagram.com/maya");
    expect(platformUrl("tiktok", "maya")).toBe("https://www.tiktok.com/@maya");
    expect(platformUrl("youtube", "chan")).toBe("https://www.youtube.com/@chan");
  });
});
