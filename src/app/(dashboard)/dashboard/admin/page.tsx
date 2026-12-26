import type { Metadata } from "next";
import { AdminOverview } from "@/components/admin/admin-overview";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { requireRole } from "@/lib/dashboard";

export const metadata: Metadata = { title: "Admin Overview" };

export default async function AdminDashboardPage() {
  const user = await requireRole("admin", "/dashboard/admin");

  return (
    <DashboardShell role="admin" user={user}>
      <AdminOverview name={user.name} />
    </DashboardShell>
  );
}
