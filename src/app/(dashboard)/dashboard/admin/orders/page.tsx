import type { Metadata } from "next";
import { Receipt } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { DashboardHeader } from "@/components/dashboard/ui";
import { OrdersEmpty } from "@/components/dashboard/orders-empty";
import { requireRole } from "@/lib/dashboard";

export const metadata: Metadata = { title: "Order Oversight" };

export default async function AdminOrdersPage() {
  const user = await requireRole("admin", "/dashboard/admin/orders");

  return (
    <DashboardShell role="admin" user={user}>
      <div className="space-y-6">
        <DashboardHeader
          eyebrow={
            <>
              <Receipt className="size-3.5" aria-hidden />
              Admin console
            </>
          }
          title="Orders"
          description="Monitor payments and step into disputes once secure checkout goes live."
        />
        <OrdersEmpty audience="admin" />
      </div>
    </DashboardShell>
  );
}
