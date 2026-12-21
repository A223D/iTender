/**
 * Guards text legibility: every text colour token must meet WCAG AA contrast
 * on every surface it can appear on. If you change src/styles/tokens.css and
 * this fails, pick a lighter/darker value rather than loosening the test.
 */
import { describe, it, expect } from "vitest";
import { blend, contrastRatio, parseColorTokens, toHex, type Rgb } from "@/lib/color";
import { read } from "./helpers";

const tokens = parseColorTokens(read("src/styles/tokens.css"));
const t = (name: string): Rgb => {
  const value = tokens[name];
  if (!value) throw new Error(`Missing token --${name}`);
  return value;
};

const AA_TEXT = 4.5; // normal text
const AA_LARGE = 3; // large/bold text and UI components

const SURFACES = ["canvas", "canvas-subtle", "surface", "surface-raised", "field", "tile"];

describe("text tokens on every surface (WCAG AA)", () => {
  for (const text of ["fg", "fg-muted", "fg-subtle"]) {
    for (const surface of SURFACES) {
      it(`${text} on ${surface} ≥ ${AA_TEXT}:1`, () => {
        expect(contrastRatio(t(text), t(surface))).toBeGreaterThanOrEqual(AA_TEXT);
      });
    }
  }
});

describe("accent/status text colours on dark surfaces", () => {
  for (const text of ["brand-fg", "accent", "danger", "success", "warning"]) {
    for (const surface of ["canvas", "surface", "surface-raised"]) {
      it(`${text} on ${surface} ≥ ${AA_TEXT}:1`, () => {
        expect(contrastRatio(t(text), t(surface))).toBeGreaterThanOrEqual(AA_TEXT);
      });
    }
  }

  it("tinted badges stay readable (e.g. text-danger on bg-danger/10 over surface)", () => {
    for (const tone of ["brand-fg", "accent", "danger", "success", "warning"]) {
      const badgeBg = blend(t(tone), 0.1, t("surface"));
      expect(contrastRatio(t(tone), badgeBg), `${tone} badge`).toBeGreaterThanOrEqual(AA_TEXT);
    }
  });
});

describe("filled buttons", () => {
  it("on-fg text on primary (fg) buttons", () => {
    expect(contrastRatio(t("on-fg"), t("fg"))).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it("on-brand text on brand buttons", () => {
    expect(contrastRatio(t("on-brand"), t("brand"))).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it("on-accent text on accent fills", () => {
    expect(contrastRatio(t("on-accent"), t("accent"))).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it("white text on destructive fills", () => {
    expect(contrastRatio([255, 255, 255], t("danger-strong"))).toBeGreaterThanOrEqual(AA_TEXT);
  });
});

describe("hero copy over the photo scrim", () => {
  // Worst case: a pure-white photo under the 65% scrim.
  const scrimOverWhite = blend(t("scrim"), 0.65, [255, 255, 255]);

  it("headline (fg) is readable", () => {
    expect(contrastRatio(t("fg"), scrimOverWhite)).toBeGreaterThanOrEqual(AA_LARGE);
  });

  it("body copy (fg-muted) is readable as large text", () => {
    expect(contrastRatio(t("fg-muted"), scrimOverWhite)).toBeGreaterThanOrEqual(AA_LARGE);
  });
});

describe("surface hierarchy", () => {
  it("surfaces get progressively lighter so layers stay distinguishable", () => {
    const order = ["canvas", "canvas-subtle", "surface", "surface-raised"].map((name) => t(name));
    for (let i = 1; i < order.length; i++) {
      const lighter = order[i].reduce((a, b) => a + b, 0) > order[i - 1].reduce((a, b) => a + b, 0);
      expect(lighter, `${toHex(order[i])} should be lighter than ${toHex(order[i - 1])}`).toBe(true);
    }
  });

  it("strong borders are visible against cards", () => {
    expect(contrastRatio(t("line-strong"), t("surface"))).toBeGreaterThanOrEqual(1.8);
  });
});
