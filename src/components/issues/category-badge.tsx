import { cn } from "@/lib/utils";
import { CategoryIcon } from "./category-icon";

type CategoryBadgeProps = {
  name: string;
  icon?: string | null;
  className?: string;
};

export function CategoryBadge({ name, icon, className }: CategoryBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 text-xs text-muted-foreground",
        className,
      )}
    >
      <CategoryIcon name={icon} className="size-3.5" />
      {name}
    </span>
  );
}
