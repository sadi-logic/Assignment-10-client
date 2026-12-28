import type { Metadata } from "next";
import { BuyerReviewsManager } from "@/components/buyer/buyer-reviews-manager";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { requireRole } from "@/lib/dashboard";

export const metadata: Metadata = { title: "My Reviews" };

export default async function BuyerReviewsPage() {
  const user = await requireRole("user", "/dashboard/user/reviews");

  return (
    <DashboardShell role="user" user={user}>
      <BuyerReviewsManager />
    </DashboardShell>
  );
}
