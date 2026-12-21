import { cn } from "@/lib/utils";

/**
 * Static brand glow for dark brand panels (onboarding, campaign builder).
 * Two radial gradients painted once — replaces the old animated WebGL/Pixi
 * "showlight", which ran a 60fps render loop behind the form.
 * Place inside a `relative overflow-hidden` parent.
 */
export function BrandGlow({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0",
        "bg-[radial-gradient(60%_45%_at_20%_15%,rgb(var(--glow-brand)/0.22),transparent_70%),radial-gradient(55%_40%_at_90%_85%,rgb(var(--glow-accent)/0.12),transparent_70%)]",
        className,
      )}
    />
  );
}
