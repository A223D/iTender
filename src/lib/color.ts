/**
 * Colour helpers used by the theme tests (tests/unit/theme) to keep the
 * tokens in src/styles/tokens.css readable. Pure functions, no DOM.
 */

export type Rgb = readonly [number, number, number];

/** Parses a token value written as space-separated channels, e.g. "255 255 255". */
export function parseRgbChannels(value: string): Rgb {
  const parts = value.trim().split(/\s+/).map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    throw new Error(`Expected "R G B" channels (0-255), got "${value}"`);
  }
  return [parts[0], parts[1], parts[2]];
}

/** Parses "#RRGGBB" or "#RGB". */
export function parseHex(hex: string): Rgb {
  const m = hex.trim().replace(/^#/, "");
  const full = m.length === 3 ? m.split("").map((c) => c + c).join("") : m;
  if (!/^[0-9a-f]{6}$/i.test(full)) throw new Error(`Invalid hex colour "${hex}"`);
  return [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16)];
}

export function toHex([r, g, b]: Rgb): string {
  return "#" + [r, g, b].map((n) => n.toString(16).padStart(2, "0")).join("").toUpperCase();
}

/** WCAG 2.x relative luminance. */
export function relativeLuminance([r, g, b]: Rgb): number {
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** WCAG 2.x contrast ratio between two colours (1–21). */
export function contrastRatio(a: Rgb, b: Rgb): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

/** Alpha-composites `top` (with opacity 0–1) over an opaque `bottom`. */
export function blend(top: Rgb, alpha: number, bottom: Rgb): Rgb {
  const mix = (t: number, b: number) => Math.round(t * alpha + b * (1 - alpha));
  return [mix(top[0], bottom[0]), mix(top[1], bottom[1]), mix(top[2], bottom[2])];
}

/** Reads every `--name: R G B;` declaration from a tokens stylesheet. */
export function parseColorTokens(css: string): Record<string, Rgb> {
  const tokens: Record<string, Rgb> = {};
  const re = /--([a-z0-9-]+)\s*:\s*(\d{1,3}\s+\d{1,3}\s+\d{1,3})\s*;/gi;
  for (const match of css.matchAll(re)) {
    tokens[match[1]] = parseRgbChannels(match[2]);
  }
  return tokens;
}

/** Reads every custom property name declared in a stylesheet. */
export function parseDeclaredProperties(css: string): Set<string> {
  return new Set([...css.matchAll(/(?:^|[\s;{])--([a-z0-9-]+)\s*:/gi)].map((m) => m[1]));
}
