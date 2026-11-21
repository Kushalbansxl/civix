import type { Priority } from "@/generated/prisma/enums";
import { PRIORITY_META, UNASSESSED_PRIORITY } from "@/lib/issues/display";
import { cn } from "@/lib/utils";

type PriorityBadgeProps = {
  /** NULL means an official hasn't assessed the issue yet. */
  priority: Priority | null;
  size?: "sm" | "md";
  /** "Red alert" vs "Red". */
  variant?: "full" | "short";
  className?: string;
};

export function PriorityBadge({ priority, size = "md", variant = "full", className }: PriorityBadgeProps) {
  const meta = priority ? PRIORITY_META[priority] : UNASSESSED_PRIORITY;
  const label = variant === "full" ? meta.label : meta.shortLabel;
  return (
    <span
      className={cn(
        "inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full border font-medium whitespace-nowrap",
        size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-0.5 text-xs",
        meta.className,
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", meta.dotClassName)} aria-hidden />
      {label}
    </span>
  );
}
