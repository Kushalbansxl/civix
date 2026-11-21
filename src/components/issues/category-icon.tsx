import { createElement, type ComponentProps } from "react";
import type { Construction } from "lucide-react";
import { categoryIcon } from "@/lib/issues/category-icons";

type CategoryIconProps = { name: string | null | undefined } & Omit<ComponentProps<typeof Construction>, "name">;

/** Renders a category's Lucide icon from the icon name stored in the database. */
export function CategoryIcon({ name, ...props }: CategoryIconProps) {
  return createElement(categoryIcon(name), { "aria-hidden": true, ...props });
}
