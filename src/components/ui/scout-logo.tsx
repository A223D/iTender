import Image from "next/image";

import { cn } from "@/lib/utils";

/** Scout logo mark (white, for the dark theme), optionally with the wordmark. */
export function ScoutMark({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <Image
      src="/logo-mark-white.png"
      width={size}
      height={size}
      alt="Scout"
      className={cn("shrink-0 rounded-full", className)}
    />
  );
}

export function ScoutLogo({
  size = 28,
  showWordmark = true,
  className,
  wordmarkClassName,
}: {
  size?: number;
  showWordmark?: boolean;
  className?: string;
  wordmarkClassName?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 text-fg", className)}>
      <ScoutMark size={size} />
      {showWordmark ? (
        <span className={cn("text-[17px] font-black leading-none tracking-tight", wordmarkClassName)}>Scout</span>
      ) : null}
    </span>
  );
}
