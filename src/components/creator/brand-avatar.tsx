import { logoInitial } from "@/lib/formatters";
import { cn } from "@/lib/utils";

/** Business logo, or its initial on a brand gradient when there is no logo. */
export function BrandAvatar({ name, logoUrl, size = 36, className }: { name: string; logoUrl: string | null; size?: number; className?: string }) {
  const style = { width: size, height: size };
  if (logoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={logoUrl} alt="" style={style} className={cn("shrink-0 rounded-xl object-cover", className)} loading="lazy" />
    );
  }
  return (
    <span
      aria-hidden
      style={{ ...style, fontSize: Math.round(size * 0.42) }}
      className={cn("flex shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-fg to-brand font-bold text-white", className)}
    >
      {logoInitial(name)}
    </span>
  );
}
