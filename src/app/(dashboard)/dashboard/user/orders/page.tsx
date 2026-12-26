import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { BuyerOrdersManager } from "@/components/orders/buyer-orders-manager";
import { requireRole } from "@/lib/dashboard";

export const metadata: Metadata = { title: "My Orders" };

export default async function BuyerOrdersPage() {
  const user = await requireRole("user", "/dashboard/user/orders");

  return (
    <DashboardShell role="user" user={user}>
      <BuyerOrdersManager />
    </DashboardShell>
  );
}
