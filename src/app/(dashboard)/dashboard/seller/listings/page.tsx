import type { Metadata } from "next";
import { Package } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { DashboardHeader } from "@/components/dashboard/ui";
import { SellerListingsManager } from "@/components/seller/seller-listings-manager";
import { SellerLockedPanel } from "@/components/seller/seller-locked-panel";
import { getMyApplicationForUser, requireRole } from "@/lib/dashboard";

export const metadata: Metadata = { title: "My Listings" };

export default async function SellerListingsPage() {
  const user = await requireRole("seller", "/dashboard/seller/listings");
  const sellerStatus = user.sellerStatus ?? "pending";
  const approved = sellerStatus === "approved";
  const application = approved ? null : await getMyApplicationForUser(user.id);

  return (
    <DashboardShell role="seller" user={user}>
      {approved ? (
        <SellerListingsManager />
      ) : (
        <div className="space-y-6">
          <DashboardHeader
            eyebrow={
              <>
                <Package className="size-3.5" aria-hidden />
                Seller dashboard
              </>
            }
            title="My listings"
            description="Create, edit and track every item in your shop."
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
