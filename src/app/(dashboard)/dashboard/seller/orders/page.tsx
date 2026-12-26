import type { Metadata } from "next";
import { Package } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { DashboardHeader } from "@/components/dashboard/ui";
import { SellerOrdersManager } from "@/components/seller/seller-orders-manager";
import { SellerLockedPanel } from "@/components/seller/seller-locked-panel";
import { getMyApplicationForUser, requireRole } from "@/lib/dashboard";

export const metadata: Metadata = { title: "Seller Orders" };

export default async function SellerOrdersPage() {
  const user = await requireRole("seller", "/dashboard/seller/orders");
  const sellerStatus = user.sellerStatus ?? "pending";
  const approved = sellerStatus === "approved";
  const application = approved ? null : await getMyApplicationForUser(user.id);

  return (
    <DashboardShell role="seller" user={user}>
      {approved ? (
        <SellerOrdersManager />
      ) : (
        <div className="space-y-6">
          <DashboardHeader
            eyebrow={
              <>
                <Package className="size-3.5" aria-hidden />
                Seller dashboard
              </>
            }
            title="My orders"
            description="Paid orders for your listings land here so you can confirm handover and mark each item delivered."
          />
          <SellerLockedPanel
            status={sellerStatus}
            rejectionReason={application?.rejectionReason}
          />
        </div>
      )}
    </DashboardShell>
  );
}
