import { Badge } from "@/components/ui/badge";
import { UNREAD_BADGE_MAX } from "@/lib/app-config";
import { cn } from "@/lib/utils";

export function UnreadBadge({ count, className }: { count: number; className?: string }) {
  if (count === 0) return null;
  return (
    <Badge tone="count" className={cn("h-5 min-w-5 px-1 text-[10px] font-bold", className)}>
      {count > UNREAD_BADGE_MAX ? `${UNREAD_BADGE_MAX}+` : count}
    </Badge>
  );
}
