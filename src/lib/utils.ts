import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/**
 * tailwind-merge needs to know about the custom radius/shadow names from
 * tailwind.config.ts so that e.g. `cn("rounded-card", "rounded-none")`
 * keeps only the last one. Colours are detected automatically.
 */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      radius: ["field", "card"],
      shadow: ["card", "pop"],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
