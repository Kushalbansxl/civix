"use client";

import { CategoryIcon } from "@/components/issues/category-icon";
import { cn } from "@/lib/utils";

export type CategoryOption = {
  id: string;
  name: string;
  description: string | null;
  icon: string | null;
};

type CategoryPickerProps = {
  categories: CategoryOption[];
  value: string;
  onChange: (id: string) => void;
  invalid?: boolean;
  disabled?: boolean;
};

/** Native radio buttons styled as cards: keyboard and screen-reader friendly. */
export function CategoryPicker({ categories, value, onChange, invalid, disabled }: CategoryPickerProps) {
  return (
    <div
      role="radiogroup"
      aria-label="Issue category"
      aria-invalid={invalid || undefined}
      className="grid grid-cols-2 gap-2 sm:grid-cols-4"
    >
      {categories.map((category) => {
        const checked = value === category.id;
        return (
          <label
            key={category.id}
            title={category.description ?? undefined}
            className={cn(
              "relative flex cursor-pointer flex-col items-start gap-2 rounded-xl border bg-surface p-3 text-sm transition-colors hover:border-primary/40",
              "has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50",
              checked && "border-primary bg-primary/5 ring-1 ring-primary",
              invalid && !checked && "border-destructive/60",
              disabled && "pointer-events-none opacity-60",
            )}
          >
            <input
              type="radio"
              name="categoryId"
              value={category.id}
              checked={checked}
              onChange={() => onChange(category.id)}
              disabled={disabled}
              className="sr-only"
            />
            <span
              className={cn(
                "grid size-8 place-items-center rounded-lg",
                checked ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
              )}
            >
              <CategoryIcon name={category.icon} className="size-4" />
            </span>
            <span className="leading-tight font-medium">{category.name}</span>
          </label>
        );
      })}
    </div>
  );
}
