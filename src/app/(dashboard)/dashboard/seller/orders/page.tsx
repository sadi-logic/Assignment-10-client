import type { Metadata } from "next";
import { ShoppingBag } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { DashboardHeader } from "@/components/dashboard/ui";
import { OrdersEmpty } from "@/components/dashboard/orders-empty";
import { requireRole } from "@/lib/dashboard";

export const metadata: Metadata = { title: "Seller Orders" };

export default async function SellerOrdersPage() {
  const user = await requireRole("seller", "/dashboard/seller/orders");

  return (
    <DashboardShell role="seller" user={user}>
      <div className="space-y-6">
        <DashboardHeader
          eyebrow={
            <>
              <ShoppingBag className="size-3.5" aria-hidden />
              Seller dashboard
            </>
          }
          title="My orders"
          description="Orders for your listings will appear here once checkout is live."
        />
        <OrdersEmpty audience="seller" />
      </div>
    </DashboardShell>
  );
}
