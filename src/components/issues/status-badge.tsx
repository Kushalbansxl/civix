import type { IssueStatus } from "@/generated/prisma/enums";
import { STATUS_META } from "@/lib/issues/display";
import { cn } from "@/lib/utils";

type StatusBadgeProps = {
  status: IssueStatus;
  size?: "sm" | "md";
  className?: string;
};

export function StatusBadge({ status, size = "md", className }: StatusBadgeProps) {
  const meta = STATUS_META[status];
  const Icon = meta.icon;
  return (
    <span
      title={meta.description}
      className={cn(
        "inline-flex w-fit shrink-0 items-center gap-1 rounded-full border font-medium whitespace-nowrap",
        size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-0.5 text-xs",
        meta.className,
        className,
      )}
    >
      <Icon className={size === "sm" ? "size-3" : "size-3.5"} aria-hidden />
      {meta.label}
    </span>
  );
}
