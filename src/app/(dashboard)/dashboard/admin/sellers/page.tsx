import type { Metadata } from "next";
import { AdminSellersManager } from "@/components/admin/admin-sellers-manager";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { parseAdminSellerStatus } from "@/lib/dashboard-api";
import { requireRole } from "@/lib/dashboard";

export const metadata: Metadata = { title: "Seller Applications" };

interface AdminSellersPageProps {
  searchParams: Promise<{ status?: string | string[] }>;
}

export default async function AdminSellersPage({ searchParams }: AdminSellersPageProps) {
  const user = await requireRole("admin", "/dashboard/admin/sellers");
  const params = await searchParams;
  const rawStatus = Array.isArray(params.status) ? params.status[0] : params.status;
  const initialStatus = parseAdminSellerStatus(rawStatus);

  return (
    <DashboardShell role="admin" user={user}>
      <AdminSellersManager key={initialStatus} initialStatus={initialStatus} />
    </DashboardShell>
  );
}
