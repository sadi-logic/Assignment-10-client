import type { Metadata } from "next";
import { Star } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { DashboardHeader } from "@/components/dashboard/ui";
import { SellerLockedPanel } from "@/components/seller/seller-locked-panel";
import { SellerReviewsManager } from "@/components/seller/seller-reviews-manager";
import { getMyApplicationForUser, requireRole } from "@/lib/dashboard";

export const metadata: Metadata = { title: "Seller Reviews" };

export default async function SellerReviewsPage() {
  const user = await requireRole("seller", "/dashboard/seller/reviews");
  const sellerStatus = user.sellerStatus ?? "pending";
  const approved = sellerStatus === "approved";
  const application = approved ? null : await getMyApplicationForUser(user.id);

  return (
    <DashboardShell role="seller" user={user}>
      {approved ? (
        <SellerReviewsManager sellerId={user.id} />
      ) : (
        <div className="space-y-6">
          <DashboardHeader
            eyebrow={
              <>
                <Star className="size-3.5" aria-hidden />
                Seller dashboard
              </>
            }
            title="Reviews"
            description="Buyer reviews for your delivered orders land here once your shop is approved and you start completing sales."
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
