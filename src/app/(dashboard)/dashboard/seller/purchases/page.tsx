import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { BuyerOrdersManager } from "@/components/orders/buyer-orders-manager";
import { requireRole } from "@/lib/dashboard";

export const metadata: Metadata = { title: "My Purchases" };

/**
 * Seller-as-buyer orders. Sellers keep their buyer capabilities, so this works
 * for pending, rejected and approved seller accounts alike.
 */
export default async function SellerPurchasesPage() {
  const user = await requireRole("seller", "/dashboard/seller/purchases");

  return (
    <DashboardShell role="seller" user={user}>
      <BuyerOrdersManager variant="purchases" />
    </DashboardShell>
  );
}
