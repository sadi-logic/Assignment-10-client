import type { Metadata } from "next";
import { Package } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { DashboardHeader } from "@/components/dashboard/ui";
import { SellerOrdersManager } from "@/components/seller/seller-orders-manager";
import { SellerLockedPanel } from "@/components/seller/seller-locked-panel";
import { getMyApplicationForUser, requireRole } from "@/lib/dashboard";

export const metadata: Metadata = { title: "My Sales" };

export default async function SellerSalesPage() {
  const user = await requireRole("seller", "/dashboard/seller/sales");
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
            title="My Sales"
            description="Orders for your listings land here so you can review buyer details and confirm each handover."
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
