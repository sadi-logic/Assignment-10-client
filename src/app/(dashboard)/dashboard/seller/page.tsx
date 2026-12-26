import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { SellerOverview } from "@/components/seller/seller-overview";
import { getMyApplicationForUser, requireRole } from "@/lib/dashboard";

export const metadata: Metadata = { title: "Seller Dashboard" };

export default async function SellerDashboardPage() {
  const user = await requireRole("seller", "/dashboard/seller");
  const sellerStatus = user.sellerStatus ?? "pending";
  const application =
    sellerStatus === "approved" ? null : await getMyApplicationForUser(user.id);

  return (
    <DashboardShell role="seller" user={user}>
      <SellerOverview
        sellerStatus={sellerStatus}
        name={user.name}
        businessName={user.businessName || application?.businessName || ""}
        rejectionReason={application?.rejectionReason ?? ""}
      />
    </DashboardShell>
  );
}
