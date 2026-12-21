/**
 * Guardrails for the lightweight, single-theme design system.
 *
 * These checks scan src/ and fail if an expensive effect or a piece of the old
 * dual-theme "glass" system creeps back in. Each failure message lists the
 * offending file:line. See design.md ("Performance rules") for the reasoning.
 */
import { describe, it, expect } from "vitest";
import { findMatches, read, sourceFiles } from "./helpers";

const code = sourceFiles([".ts", ".tsx"]);
const styles = sourceFiles([".css"]);
const all = [...code, ...styles];

// Comments in these files explain the rules, so skip comment-only lines.
const withoutComments = (files: { file: string; text: string }[]) =>
  files.map(({ file, text }) => ({
    file,
    text: text
      .split("\n")
      .map((line) => (/^\s*(\/\/|\*|\/\*)/.test(line) ? "" : line))
      .join("\n"),
  }));

describe("GPU-heavy effects are not used", () => {
  it("no backdrop-filter / backdrop-blur", () => {
    expect(findMatches(withoutComments(all), /backdrop-filter|backdropFilter|backdrop-blur/)).toEqual([]);
  });

  it("no blend modes", () => {
    expect(findMatches(withoutComments(all), /mix-blend|blendMode|mix-blend-mode/)).toEqual([]);
  });

  it("no CSS blur filters on elements", () => {
    // Tailwind `blur-*` / `blur-[..]` utilities and raw `filter: blur(...)`.
    expect(findMatches(withoutComments(all), /(?<![\w-])blur-(?:none|sm|md|lg|xl|2xl|3xl|\[)|filter:\s*blur\(/)).toEqual([]);
  });

  it("no fixed-attachment backgrounds", () => {
    expect(findMatches(all, /background-attachment:\s*fixed|bg-fixed\b/)).toEqual([]);
  });

  it("no infinite decorative CSS animations (spinners/skeletons via Tailwind are fine)", () => {
    expect(findMatches(styles, /animation[^;]*\binfinite\b|animation-iteration-count:\s*infinite/)).toEqual([]);
  });

  it("no canvas/WebGL animation libraries", () => {
    expect(findMatches(code, /from\s+["'](pixi\.js|animejs|three|gsap)["']|import\(["'](pixi\.js|animejs)["']\)/)).toEqual([]);
    const pkg = JSON.parse(read("package.json")) as { dependencies?: Record<string, string> };
    expect(Object.keys(pkg.dependencies ?? {}).filter((d) => ["pixi.js", "animejs"].includes(d))).toEqual([]);
  });

  it("no mouse-move driven repaints", () => {
    expect(findMatches(code, /addEventListener\(\s*["']pointermove["']|addEventListener\(\s*["']mousemove["']/)).toEqual([]);
  });
});

describe("single dark theme", () => {
  it("no `dark:` variants (there is only one theme)", () => {
    expect(findMatches(code, /(?<![\w-])dark:[a-z\[]/)).toEqual([]);
  });

  it("no theme toggling / theme storage", () => {
    // `media: "(prefers-color-scheme: …)"` on favicons is allowed: it matches the
    // browser's own tab bar, not the site theme.
    const themeLogic = /scout-theme|matchMedia\(\s*["']\(prefers-color-scheme|classList\.(add|toggle|remove)\(\s*["'](dark|light)["']/;
    expect(findMatches(code, themeLogic)).toEqual([]);
    expect(findMatches(styles, /prefers-color-scheme|(^|[\s,])\.(light|dark)\s/)).toEqual([]);
  });

  it("the root layout has no pre-paint theme script", () => {
    expect(read("src/app/layout.tsx")).not.toMatch(/localStorage|suppressHydrationWarning/);
  });
});

describe("legacy styling system is gone", () => {
  it("no old glass / recessed-input / dropdown classes", () => {
    expect(findMatches(code, /(?<![\w-])(glass|glass-ambient|input-recessed|dropdown-surface|mk-glass)(?![\w-])/)).toEqual([]);
  });

  it("no old colour variables", () => {
    expect(findMatches(all, /--color-(text|on-text|accent-fg|tile|divider|card-ring|bubble|dropdown)|--scout-(lime|ink|cream|paper)/)).toEqual([]);
  });

  it("no old landing CSS class systems (v2-*, l-*, mk-*)", () => {
    expect(findMatches(code, /className=["'`{][^"'`]*(?<![\w-])(v2-[a-z]|l-(container|section|window|hero)|mk-[a-z])/)).toEqual([]);
  });

  it("BgStack and ThemeToggle components no longer exist", () => {
    expect(findMatches(code, /BgStack|ThemeToggle|bg-stack|theme-toggle/)).toEqual([]);
  });
});

describe("colours come from tokens", () => {
  // Files allowed to contain literal hex colours, and why.
  const HEX_ALLOWLIST = [
    "src/lib/email.ts", // HTML emails need inline colours
    "src/app/global-error.tsx", // replaces the whole document; app CSS may not load
    "src/app/layout.tsx", // <meta name="theme-color"> (checked against --canvas in tokens.test.ts)
    "src/app/manifest.ts", // PWA manifest colours
  ];

  it("no hard-coded hex colours in components", () => {
    const files = code.filter(({ file }) => !HEX_ALLOWLIST.includes(file.replace(/\\/g, "/")));
    expect(findMatches(files, /(["'`\s(\[])#[0-9a-fA-F]{6}\b|(["'`\s(\[])#[0-9a-fA-F]{3}\b(?![\w-])/)).toEqual([]);
  });

  it("no rgba() colour literals in components (use token classes, e.g. bg-brand/20)", () => {
    expect(findMatches(code.filter(({ file }) => !HEX_ALLOWLIST.includes(file)), /rgba?\(\s*\d/)).toEqual([]);
  });

  it("globals.css has no raw colour literals (only token references)", () => {
    expect(findMatches(styles.filter(({ file }) => file.endsWith("globals.css")), /#[0-9a-fA-F]{3,6}\b|rgba?\(\s*\d{2,}/)).toEqual([]);
  });

  it("no old one-off palette classes (fuchsia/cyan/amber/moss/slate…)", () => {
    expect(findMatches(code, /(?<![\w-])(?:[a-z-]+:)*(?:bg|text|border|from|via|to|ring|fill|stroke)-(fuchsia|cyan|amber|slate|moss|teal|violet)(-\d{2,3})?(?![\w-])/)).toEqual([]);
  });
});
