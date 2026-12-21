import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

/**
 * Solid surface for grouping content. Use `raised` for floating layers
 * (menus, dialogs, toasts). Padding is opt-in so media can bleed to the edge.
 */
export const cardVariants = cva("", {
  variants: {
    variant: {
      default: "surface shadow-card",
      raised: "surface-raised",
      /** Inset area inside a card (e.g. stats strip). */
      inset: "rounded-xl border border-line bg-canvas-subtle",
    },
    padding: {
      none: "",
      sm: "p-4",
      md: "p-5 sm:p-6",
      lg: "p-6 sm:p-8",
    },
    radius: {
      default: "",
      card: "rounded-card",
      xl: "rounded-xl",
    },
  },
  defaultVariants: {
    variant: "default",
    padding: "none",
    radius: "default",
  },
});

export type CardProps = React.HTMLAttributes<HTMLDivElement> & VariantProps<typeof cardVariants>;

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, variant, padding, radius, ...props }, ref) => (
    <div ref={ref} className={cn(cardVariants({ variant, padding, radius }), className)} {...props} />
  ),
);
Card.displayName = "Card";
