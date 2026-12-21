import { describe, it, expect } from "vitest";
import {
  blend,
  contrastRatio,
  parseColorTokens,
  parseDeclaredProperties,
  parseHex,
  parseRgbChannels,
  relativeLuminance,
  toHex,
} from "@/lib/color";

describe("parseRgbChannels", () => {
  it("parses space-separated channels", () => {
    expect(parseRgbChannels("2 6 23")).toEqual([2, 6, 23]);
    expect(parseRgbChannels("  255   255 255 ")).toEqual([255, 255, 255]);
  });

  it("rejects malformed values", () => {
    expect(() => parseRgbChannels("255 255")).toThrow();
    expect(() => parseRgbChannels("256 0 0")).toThrow();
    expect(() => parseRgbChannels("#fff")).toThrow();
  });
});

describe("parseHex / toHex", () => {
  it("round-trips 6-digit hex", () => {
    expect(parseHex("#020617")).toEqual([2, 6, 23]);
    expect(toHex([2, 6, 23])).toBe("#020617");
  });

  it("expands 3-digit hex", () => {
    expect(parseHex("#fff")).toEqual([255, 255, 255]);
  });

  it("rejects invalid hex", () => {
    expect(() => parseHex("#12345")).toThrow();
  });
});

describe("relativeLuminance / contrastRatio", () => {
  it("matches the WCAG reference values", () => {
    expect(relativeLuminance([0, 0, 0])).toBe(0);
    expect(relativeLuminance([255, 255, 255])).toBeCloseTo(1, 5);
    expect(contrastRatio([0, 0, 0], [255, 255, 255])).toBeCloseTo(21, 5);
  });

  it("is symmetric and 1 for identical colours", () => {
    const a = parseHex("#7C3AED");
    const b = parseHex("#FFFFFF");
    expect(contrastRatio(a, b)).toBeCloseTo(contrastRatio(b, a), 10);
    expect(contrastRatio(a, a)).toBe(1);
  });

  it("computes a known pair (#767676 on white is ~4.54:1)", () => {
    expect(contrastRatio(parseHex("#767676"), parseHex("#FFFFFF"))).toBeCloseTo(4.54, 2);
  });
});

describe("blend", () => {
  it("returns the top colour at alpha 1 and the bottom at alpha 0", () => {
    expect(blend([255, 255, 255], 1, [0, 0, 0])).toEqual([255, 255, 255]);
    expect(blend([255, 255, 255], 0, [0, 0, 0])).toEqual([0, 0, 0]);
  });

  it("mixes linearly in between", () => {
    expect(blend([255, 255, 255], 0.5, [0, 0, 0])).toEqual([128, 128, 128]);
  });
});

describe("parseColorTokens / parseDeclaredProperties", () => {
  const css = `
    :root {
      --canvas: 2 6 23;      /* comment */
      --fg: 255 255 255;
      --radius-card: 20px;
    }`;

  it("extracts only RGB-channel tokens", () => {
    expect(parseColorTokens(css)).toEqual({ canvas: [2, 6, 23], fg: [255, 255, 255] });
  });

  it("lists every declared custom property", () => {
    expect([...parseDeclaredProperties(css)].sort()).toEqual(["canvas", "fg", "radius-card"]);
  });
});
