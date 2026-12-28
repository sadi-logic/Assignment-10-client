import type { Metadata } from "next";
import { AdminTransactionsManager } from "@/components/admin/admin-transactions-manager";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { requireRole } from "@/lib/dashboard";

export const metadata: Metadata = { title: "Transactions" };

export default async function AdminTransactionsPage() {
  const user = await requireRole("admin", "/dashboard/admin/transactions");

  return (
    <DashboardShell role="admin" user={user}>
      <AdminTransactionsManager />
    </DashboardShell>
  );
}
