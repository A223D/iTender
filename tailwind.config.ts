import type { Config } from "tailwindcss";

/**
 * All colours come from CSS variables in src/styles/tokens.css.
 * To change the palette, edit that file — not this one.
 */
const token = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: { DEFAULT: token("canvas"), subtle: token("canvas-subtle") },
        surface: { DEFAULT: token("surface"), raised: token("surface-raised") },
        field: token("field"),
        tile: token("tile"),
        line: { DEFAULT: token("line"), strong: token("line-strong") },
        fg: {
          DEFAULT: token("fg"),
          muted: token("fg-muted"),
          subtle: token("fg-subtle"),
        },
        "on-fg": token("on-fg"),
        brand: { DEFAULT: token("brand"), fg: token("brand-fg") },
        "on-brand": token("on-brand"),
        accent: token("accent"),
        "on-accent": token("on-accent"),
        danger: { DEFAULT: token("danger"), strong: token("danger-strong") },
        success: token("success"),
        warning: token("warning"),
        scrim: token("scrim"),
        glow: { brand: token("glow-brand"), accent: token("glow-accent") },
      },
      // `h-screen` / `min-h-screen` use the dynamic viewport height so mobile
      // browser toolbars never hide the bottom of full-height layouts.
      height: { screen: "100dvh" },
      minHeight: { screen: "100dvh" },
      maxHeight: { screen: "100dvh" },
      borderColor: {
        DEFAULT: token("line"),
      },
      borderRadius: {
        field: "var(--radius-field)",
        card: "var(--radius-card)",
      },
      boxShadow: {
        card: "var(--shadow-card)",
        pop: "var(--shadow-pop)",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "-apple-system", "sans-serif"],
        display: ["var(--font-sans)", "system-ui", "-apple-system", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
