import type { Metadata } from "next";
import { ShoppingBag } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { DashboardHeader } from "@/components/dashboard/ui";
import { OrdersEmpty } from "@/components/dashboard/orders-empty";
import { requireRole } from "@/lib/dashboard";

export const metadata: Metadata = { title: "My Orders" };

export default async function BuyerOrdersPage() {
  const user = await requireRole("user", "/dashboard/user/orders");

  return (
    <DashboardShell role="user" user={user}>
      <div className="space-y-6">
        <DashboardHeader
          eyebrow={
            <>
              <ShoppingBag className="size-3.5" aria-hidden />
              Buyer dashboard
            </>
          }
          title="My orders"
          description="Every purchase you make on Bechedaw will be tracked here."
        />
        <OrdersEmpty audience="buyer" />
      </div>
    </DashboardShell>
  );
}
