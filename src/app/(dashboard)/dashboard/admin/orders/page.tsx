import type { Metadata } from "next";
import { AdminOrdersManager } from "@/components/admin/admin-orders-manager";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import {
  parseOrderPaymentFilter,
  parseOrderStatusFilter,
} from "@/lib/dashboard-api";
import { requireRole } from "@/lib/dashboard";

export const metadata: Metadata = { title: "Order Oversight" };

interface AdminOrdersPageProps {
  searchParams: Promise<{ status?: string | string[]; paymentStatus?: string | string[] }>;
}

export default async function AdminOrdersPage({ searchParams }: AdminOrdersPageProps) {
  const user = await requireRole("admin", "/dashboard/admin/orders");
  const params = await searchParams;
  const rawStatus = Array.isArray(params.status) ? params.status[0] : params.status;
  const rawPaymentStatus = Array.isArray(params.paymentStatus)
    ? params.paymentStatus[0]
    : params.paymentStatus;
  const initialStatus = parseOrderStatusFilter(rawStatus);
  const initialPaymentStatus = parseOrderPaymentFilter(rawPaymentStatus);

  return (
    <DashboardShell role="admin" user={user}>
      <AdminOrdersManager
        key={`${initialStatus}:${initialPaymentStatus}`}
        initialStatus={initialStatus}
        initialPaymentStatus={initialPaymentStatus}
      />
    </DashboardShell>
  );
}
