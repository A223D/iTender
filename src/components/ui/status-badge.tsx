import { STATUS_LABELS, STATUS_STYLES } from "@/lib/campaign-constants";
import { cn } from "@/lib/utils";

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", STATUS_STYLES[status] ?? "bg-tile text-fg-muted")}>
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}
