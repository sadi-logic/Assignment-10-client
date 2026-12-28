import type { Metadata } from "next";
import { AdminUsersManager } from "@/components/admin/admin-users-manager";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { requireRole } from "@/lib/dashboard";

export const metadata: Metadata = { title: "Members" };

export default async function AdminUsersPage() {
  const user = await requireRole("admin", "/dashboard/admin/users");

  return (
    <DashboardShell role="admin" user={user}>
      <AdminUsersManager />
    </DashboardShell>
  );
}
