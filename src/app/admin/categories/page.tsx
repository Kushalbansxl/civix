import type { Metadata } from "next";
import { ActiveToggle } from "@/components/admin/active-toggle";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { requirePermission } from "@/server/auth/session";
import { listCategories } from "@/server/services/categories";
import { CategoryBadge } from "@/components/issues/category-badge";
import { setCategoryActiveAction } from "./actions";

export const metadata: Metadata = { title: "Categories" };

/** Every Category, its detail, and count. */
export default async function CategoriesPage() {
  await requirePermission("categories:manage");
  const categories = await listCategories();

  return (
    <div className="space-y-6">
      <PageHeader title="Categories" description="This is what citizens can classify their reports" />
      <ul className="space-y-3">
        {categories.map((category) => (
          <li key={category.id} className="rounded-xl border bg-surface p-4">
            <div className="flex flex-wrap items-center gap-2">
              <CategoryBadge
                name={category.name}
                icon={category.icon}
                className="text-sm font-medium text-foreground"
              />
              {!category.isActive && <Badge variant="outline">Inactive</Badge>}
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              {category.description}
            </p>
            <p className="mt-1 text-sm">
              {category._count.issues}{" "}
              {category._count.issues === 1 ? "report" : "reports"}
            </p>
            <div className="mt-3">
              <ActiveToggle
                name={category.name}
                isActive={category.isActive}
                action={setCategoryActiveAction.bind(null, category.id)}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
