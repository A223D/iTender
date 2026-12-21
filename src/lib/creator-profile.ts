/**
 * Creator profile rules, ported from the retired mobile app so existing
 * creator data stays consistent. Used by onboarding, edit profile and tests.
 */

export const TOP_LANGUAGES = ["English", "French", "Mandarin", "Cantonese", "Tagalog"] as const;

export const MORE_LANGUAGES = [
  "Spanish", "Hindi", "Punjabi", "Urdu", "Arabic", "Portuguese",
  "Italian", "Russian", "Polish", "Greek", "Korean", "Japanese",
  "German", "Vietnamese", "Persian", "Turkish", "Tamil", "Bengali",
  "Gujarati", "Ukrainian", "Romanian", "Somali", "Other",
] as const;

export const LANGUAGES: readonly string[] = [...TOP_LANGUAGES, ...MORE_LANGUAGES];

export const CANADIAN_CITIES: readonly string[] = [
  "Toronto", "Mississauga", "Brampton", "Markham", "Vaughan", "Hamilton",
  "Oakville", "Burlington", "Richmond Hill", "Oshawa", "Whitby", "Ajax",
  "Pickering", "Milton", "Kitchener", "Waterloo", "Cambridge", "Guelph",
  "London", "Windsor", "Barrie", "Kingston", "St. Catharines", "Niagara Falls",
  "Ottawa", "Montreal", "Laval", "Quebec City", "Gatineau", "Sherbrooke",
  "Vancouver", "Surrey", "Burnaby", "Richmond", "Coquitlam", "Langley",
  "Victoria", "Kelowna", "Abbotsford",
  "Calgary", "Edmonton", "Red Deer",
  "Winnipeg", "Saskatoon", "Regina",
  "Halifax", "Moncton", "Fredericton", "St. John's", "Charlottetown",
];

/** Shared with business `industry` so the feed can match creators to brands. */
export const BRAND_CATEGORIES: readonly string[] = [
  "UGC", "Food & Beverage", "Fashion & Apparel", "Beauty & Cosmetics",
  "Tech & Electronics", "Health & Wellness", "Travel & Hospitality",
  "Home & Lifestyle", "Sports & Fitness", "Entertainment", "Other",
];

export const PLATFORMS = ["instagram", "tiktok", "youtube"] as const;
export type Platform = (typeof PLATFORMS)[number];

export const PLATFORM_LABEL: Record<Platform, string> = {
  instagram: "Instagram",
  tiktok: "TikTok",
  youtube: "YouTube",
};

export const BIO_MAX = 1000;
export const GALLERY_SLOTS = 6;
export const GALLERY_MIN = 2;
export const PITCH_MIN = 10;
export const PITCH_MAX = 300;

export type GalleryItem = { url: string; caption: string };

export type PlatformEntry = { handle: string; followers: number | null };

export type CreatorProfileDraft = {
  fullName: string;
  city: string;
  /** Existing or newly uploaded photo URL, or a local preview marker. */
  hasPhoto: boolean;
  languages: string[];
  platforms: Record<Platform, PlatformEntry>;
  bio: string;
  brandCategories: string[];
  /** Number of filled gallery slots (existing + new). */
  galleryCount: number;
};

/** Onboarding steps, in order. */
export const CREATOR_STEPS = [
  { id: "basics", title: "Say hello", sub: "Photo, name, city" },
  { id: "languages", title: "Languages", sub: "What you create in" },
  { id: "platforms", title: "Platforms", sub: "Where you post" },
  { id: "bio", title: "About you", sub: "Your story" },
  { id: "categories", title: "Categories", sub: "Brands you love" },
  { id: "gallery", title: "Gallery", sub: "Your best work" },
] as const;

export type CreatorStepId = (typeof CREATOR_STEPS)[number]["id"];

/** Strips leading "@", whitespace and URL prefixes people paste in. */
export function normalizeHandle(raw: string): string {
  return raw
    .trim()
    .replace(/^https?:\/\/(www\.)?(instagram\.com|tiktok\.com|youtube\.com)\/?/i, "")
    .replace(/^@+/, "")
    .replace(/\/+$/, "")
    .trim();
}

/**
 * Parses follower counts like "12,400", "12.4k", "1.2M". Returns null when
 * empty and NaN-safe null when unparseable.
 */
export function parseFollowers(raw: string): number | null {
  const s = raw.trim().toLowerCase().replace(/[,\s_]/g, "");
  if (!s) return null;
  const m = s.match(/^(\d+(?:\.\d+)?)([km])?$/);
  if (!m) return null;
  const n = parseFloat(m[1]) * (m[2] === "k" ? 1_000 : m[2] === "m" ? 1_000_000 : 1);
  return Number.isFinite(n) ? Math.round(n) : null;
}

export function connectedPlatforms(platforms: Record<Platform, PlatformEntry>): Platform[] {
  return PLATFORMS.filter((p) => normalizeHandle(platforms[p].handle).length > 0);
}

/** Counts user-perceived characters (emoji count as one). */
export function charCount(text: string): number {
  return [...text].length;
}

/** Returns an error message for the step, or null when it is complete. */
export function validateCreatorStep(step: CreatorStepId, d: CreatorProfileDraft): string | null {
  switch (step) {
    case "basics":
      if (!d.hasPhoto) return "Please add a profile photo.";
      if (!d.fullName.trim()) return "Please enter your full name.";
      if (!d.city.trim()) return "Please choose your city.";
      return null;
    case "languages":
      return d.languages.length ? null : "Pick at least one language.";
    case "platforms":
      return connectedPlatforms(d.platforms).length ? null : "Add at least one platform.";
    case "bio": {
      const n = charCount(d.bio.trim());
      if (!n) return "Tell businesses a bit about yourself.";
      if (n > BIO_MAX) return `Keep your bio under ${BIO_MAX} characters.`;
      return null;
    }
    case "categories":
      return d.brandCategories.length ? null : "Pick at least one category.";
    case "gallery":
      return d.galleryCount >= GALLERY_MIN ? null : `Upload at least ${GALLERY_MIN} images.`;
  }
}

/** First incomplete step, or null when the whole profile is valid. */
export function firstInvalidStep(d: CreatorProfileDraft): { step: CreatorStepId; error: string } | null {
  for (const { id } of CREATOR_STEPS) {
    const error = validateCreatorStep(id, d);
    if (error) return { step: id, error };
  }
  return null;
}

/** Pitch sent with "I'm interested". */
export function validatePitch(pitch: string): string | null {
  const n = charCount(pitch.trim());
  if (n < PITCH_MIN) return `Write at least ${PITCH_MIN} characters.`;
  if (n > PITCH_MAX) return `Keep it under ${PITCH_MAX} characters.`;
  return null;
}

/** Row written to `creator_profiles` (same columns the mobile app used). */
export function creatorProfileRow(
  userId: string,
  input: {
    photoUrl: string | null;
    bio: string;
    languages: string[];
    platforms: Record<Platform, PlatformEntry>;
    brandCategories: string[];
    gallery: GalleryItem[];
  },
) {
  const handle = (p: Platform) => normalizeHandle(input.platforms[p].handle) || null;
  const followers = (p: Platform) => (handle(p) ? input.platforms[p].followers : null);
  return {
    user_id: userId,
    profile_photo_url: input.photoUrl,
    bio: input.bio.trim(),
    languages: input.languages,
    instagram_handle: handle("instagram"),
    instagram_followers: followers("instagram"),
    tiktok_handle: handle("tiktok"),
    tiktok_followers: followers("tiktok"),
    youtube_handle: handle("youtube"),
    youtube_followers: followers("youtube"),
    brand_categories: input.brandCategories,
    gallery_images: input.gallery.map((g) => ({ url: g.url, caption: g.caption.trim() })),
  };
}

/** Reads `gallery_images` (jsonb) defensively: array of {url, caption} or of plain URLs. */
export function parseGallery(raw: unknown): GalleryItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => {
      if (typeof item === "string") return { url: item, caption: "" };
      if (item && typeof item === "object" && typeof (item as { url?: unknown }).url === "string") {
        const caption = (item as { caption?: unknown }).caption;
        return { url: (item as { url: string }).url, caption: typeof caption === "string" ? caption : "" };
      }
      return null;
    })
    .filter((g): g is GalleryItem => !!g && g.url.length > 0)
    .slice(0, GALLERY_SLOTS);
}

/** Public profile link for a handle. */
export function platformUrl(platform: Platform, handle: string): string {
  const h = encodeURIComponent(normalizeHandle(handle));
  if (platform === "instagram") return `https://instagram.com/${h}`;
  if (platform === "tiktok") return `https://www.tiktok.com/@${h}`;
  return `https://www.youtube.com/@${h}`;
}

/** Starting values for onboarding / edit profile. */
export type InitialCreatorProfile = {
  fullName: string;
  city: string;
  photoUrl: string | null;
  languages: string[];
  platforms: Record<Platform, PlatformEntry>;
  bio: string;
  brandCategories: string[];
  gallery: GalleryItem[];
};

type UserRowLike = { name?: string | null; city?: string | null } | null;
type ProfileRowLike = Record<string, unknown> | null;

/** Builds form values from `users` + `creator_profiles` rows (either may be missing). */
export function toInitialProfile(userRow: UserRowLike, profile: ProfileRowLike, fallbackName = ""): InitialCreatorProfile {
  const str = (v: unknown) => (typeof v === "string" ? v : "");
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
  const list = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
  const entry = (p: Platform): PlatformEntry => ({
    handle: str(profile?.[`${p}_handle`]),
    followers: num(profile?.[`${p}_followers`]),
  });
  return {
    fullName: userRow?.name?.trim() || fallbackName,
    city: userRow?.city?.trim() || "",
    photoUrl: str(profile?.profile_photo_url) || null,
    languages: list(profile?.languages),
    platforms: { instagram: entry("instagram"), tiktok: entry("tiktok"), youtube: entry("youtube") },
    bio: str(profile?.bio),
    brandCategories: list(profile?.brand_categories),
    gallery: parseGallery(profile?.gallery_images),
  };
}
