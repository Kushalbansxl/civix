import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type StatCardProps = {
  label: string;
  value: number;
  icon: LucideIcon;
  href: string;
  hint?: string;
  tone?: "default" | "danger";
};

export function StatCard({
  label,
  value,
  icon: Icon,
  href,
  hint,
  tone = "default",
}: StatCardProps) {
  return (
    <Link href={href} className={cn(
          "block rounded-xl border bg-surface p-4 transition-colors hover:bg-muted/50",
          tone === "danger" && "border-priority-red/40",
        )}>
      <div
        
      >
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">{label}</span>

          <Icon className="size-4 text-muted-foreground" aria-hidden />
        </div>

        <div className="mt-2 text-3xl font-semibold tabular-nums">{value}</div>

        {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}

      </div>
    </Link>
  );
}
