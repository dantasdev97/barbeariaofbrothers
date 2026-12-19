import { createAdminClient } from "@/lib/supabase/admin";
import { requireRole } from "@/lib/admin-auth";
import { CategoriesManager } from "./categories-manager";

export default async function CategoriesPage() {
  await requireRole(["super_admin", "manager"]);
  const sb = createAdminClient();
  const [{ data: categories }, { data: units }] = await Promise.all([
    sb.from("product_categories").select("*").order("display_order"),
    sb.from("units").select("id, name").order("name"),
  ]);

  return (
    <CategoriesManager initialCategories={categories ?? []} units={units ?? []} />
  );
}
