import type { Metadata } from "next";
import { Wallet } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { DashboardHeader } from "@/components/dashboard/ui";
import { PaymentHistory } from "@/components/payments/payment-history";
import { SellerLockedPanel } from "@/components/seller/seller-locked-panel";
import { getMyApplicationForUser, requireRole } from "@/lib/dashboard";

export const metadata: Metadata = { title: "Seller Payments" };

export default async function SellerPaymentsPage() {
  const user = await requireRole("seller", "/dashboard/seller/payments");
  const sellerStatus = user.sellerStatus ?? "pending";
  const approved = sellerStatus === "approved";
  const application = approved ? null : await getMyApplicationForUser(user.id);

  return (
    <DashboardShell role="seller" user={user}>
      {approved ? (
        <PaymentHistory variant="seller" />
      ) : (
        <div className="space-y-6">
          <DashboardHeader
            eyebrow={
              <>
                <Wallet className="size-3.5" aria-hidden />
                Seller dashboard
              </>
            }
            title="Payment history"
            description="Incoming payments for your sales appear here once your shop is approved."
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
