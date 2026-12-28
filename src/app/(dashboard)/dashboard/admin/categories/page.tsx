import type { Metadata } from "next";
import { AdminCategoriesManager } from "@/components/admin/admin-categories-manager";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { requireRole } from "@/lib/dashboard";

export const metadata: Metadata = { title: "Categories" };

export default async function AdminCategoriesPage() {
  const user = await requireRole("admin", "/dashboard/admin/categories");

  return (
    <DashboardShell role="admin" user={user}>
      <AdminCategoriesManager />
    </DashboardShell>
  );
}
