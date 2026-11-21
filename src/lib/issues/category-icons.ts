import {
  ArrowDownToLine,
  CircleDot,
  CircleOff,
  Construction,
  Droplets,
  Layers,
  TriangleAlert,
  Zap,
  type LucideIcon,
} from "lucide-react";

/**
 * Categories are stored in the database with a Lucide icon *name*, so admins
 * can manage them. This maps those names to components (explicit list, so the
 * bundle doesn't include every Lucide icon).
 */
const CATEGORY_ICONS: Record<string, LucideIcon> = {
  "circle-dot": CircleDot,
  zap: Zap,
  layers: Layers,
  "arrow-down-to-line": ArrowDownToLine,
  droplets: Droplets,
  "circle-off": CircleOff,
  "triangle-alert": TriangleAlert,
  construction: Construction,
};

export function categoryIcon(name: string | null | undefined): LucideIcon {
  return (name && CATEGORY_ICONS[name]) || Construction;
}
