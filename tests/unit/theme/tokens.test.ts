/**
 * Keeps the token plumbing consistent: tokens.css ⇄ tailwind.config.ts ⇄ usage.
 */
import { describe, it, expect } from "vitest";
import { parseDeclaredProperties, parseHex, parseColorTokens } from "@/lib/color";
import tailwindConfig from "../../../tailwind.config";
import { read, sourceFiles } from "./helpers";

const tokensCss = read("src/styles/tokens.css");
const declared = parseDeclaredProperties(tokensCss);
const colorTokens = parseColorTokens(tokensCss);

/** Custom properties that are set at runtime or by libraries, not by tokens.css. */
const RUNTIME_VARS = [
  /^font-(sans|mono)$/, // next/font
  /^radix-/, // Radix UI
  /^tx$|^ty$|^rot$|^dir$/, // per-element animation variables
];

function collectVarNames(value: unknown, out: Set<string>) {
  if (typeof value === "string") {
    for (const m of value.matchAll(/var\(--([a-z0-9-]+)/g)) out.add(m[1]);
  } else if (value && typeof value === "object") {
    for (const v of Object.values(value)) collectVarNames(v, out);
  }
}

describe("tokens.css", () => {
  it("is imported by globals.css", () => {
    expect(read("src/app/globals.css")).toMatch(/@import\s+["']\.\.\/styles\/tokens\.css["']/);
  });

  it("declares the core colour tokens as RGB channels", () => {
    for (const name of [
      "canvas", "canvas-subtle", "surface", "surface-raised", "field", "tile",
      "line", "line-strong", "fg", "fg-muted", "fg-subtle", "on-fg",
      "brand", "on-brand", "brand-fg", "accent", "on-accent",
      "danger", "danger-strong", "success", "warning", "scrim", "glow-brand", "glow-accent",
    ]) {
      expect(colorTokens[name], `--${name}`).toBeDefined();
    }
  });

  it("declares a single (dark) colour scheme — no light/dark variants", () => {
    expect(tokensCss).toMatch(/color-scheme:\s*dark;/);
    expect(tokensCss).not.toMatch(/prefers-color-scheme|\.light\b|\.dark\b/);
  });
});

describe("tailwind.config.ts", () => {
  const theme = (tailwindConfig as { theme: { extend: Record<string, unknown> } }).theme.extend;

  it("only references CSS variables that tokens.css declares", () => {
    const used = new Set<string>();
    collectVarNames(theme, used);
    const missing = [...used].filter((name) => !declared.has(name) && !RUNTIME_VARS.some((re) => re.test(name)));
    expect(missing).toEqual([]);
  });

  it("exposes every colour token as a Tailwind colour", () => {
    const used = new Set<string>();
    collectVarNames(theme.colors, used);
    const unexposed = Object.keys(colorTokens).filter((name) => !used.has(name));
    expect(unexposed).toEqual([]);
  });

  it("does not use class-based dark mode any more", () => {
    expect((tailwindConfig as { darkMode?: unknown }).darkMode).toBeUndefined();
  });
});

describe("source files", () => {
  it("only reference CSS variables that exist", () => {
    const missing: string[] = [];
    for (const { file, text } of sourceFiles([".ts", ".tsx", ".css"])) {
      if (file.endsWith("tokens.css")) continue;
      for (const m of text.matchAll(/var\(--([a-z0-9-]+)/g)) {
        const name = m[1];
        if (declared.has(name) || RUNTIME_VARS.some((re) => re.test(name))) continue;
        missing.push(`${file}: --${name}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it("keep the browser theme-color in sync with --canvas", () => {
    const layout = read("src/app/layout.tsx");
    const themeColor = layout.match(/themeColor:\s*"(#[0-9a-fA-F]{6})"/)?.[1];
    expect(themeColor).toBeDefined();
    expect(parseHex(themeColor!)).toEqual(colorTokens.canvas);
  });
});
