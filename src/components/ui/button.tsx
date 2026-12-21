import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

/**
 * The one button for the whole app. Pick a `variant` for intent and a `size`;
 * use `asChild` to style a <Link> or <a> as a button.
 *
 *   <Button>Save</Button>
 *   <Button variant="secondary" size="sm">Cancel</Button>
 *   <Button asChild variant="brand"><Link href="/waitlist">Join</Link></Button>
 */
export const buttonVariants = cva(
  [
    "inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap font-semibold",
    "transition-[background-color,border-color,color,opacity,transform] duration-150",
    "active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50",
    "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
  ],
  {
    variants: {
      variant: {
        /** Main call to action: white pill, dark text. */
        primary: "bg-fg text-on-fg hover:bg-fg/90",
        /** Brand-coloured call to action (hero, marketing). */
        brand: "bg-brand text-on-brand hover:bg-brand/90",
        /** Neutral bordered button. */
        secondary: "border border-line bg-surface text-fg hover:border-line-strong hover:bg-surface-raised",
        /** Text-only button for low-emphasis actions. */
        ghost: "text-fg-muted hover:bg-tile hover:text-fg",
        /** Outline on dark imagery or for secondary marketing actions. */
        outline: "border border-line-strong bg-transparent text-fg hover:border-fg-subtle hover:bg-tile/60",
        /** Destructive action. */
        danger: "bg-danger-strong text-white hover:bg-danger-strong/90",
      },
      size: {
        sm: "h-9 px-4 text-[13px]",
        md: "h-11 px-5 text-sm",
        lg: "h-12 px-7 text-[15px]",
        icon: "h-10 w-10 p-0",
      },
      shape: {
        pill: "rounded-full",
        rounded: "rounded-field",
      },
      fullWidth: {
        true: "w-full",
        false: "",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
      shape: "pill",
      fullWidth: false,
    },
  },
);

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  };

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, shape, fullWidth, asChild = false, type, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        ref={ref}
        // Default to type="button" so buttons inside forms never submit by accident.
        type={asChild ? undefined : (type ?? "button")}
        className={cn(buttonVariants({ variant, size, shape, fullWidth }), className)}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";
