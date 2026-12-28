import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { OrderDetail } from "@/components/orders/order-detail";
import { requireRole } from "@/lib/dashboard";

export const metadata: Metadata = { title: "Purchase Details" };

interface PurchaseDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function SellerPurchaseDetailPage({ params }: PurchaseDetailPageProps) {
  const user = await requireRole("seller", "/dashboard/seller/purchases");
  const { id } = await params;

  return (
    <DashboardShell role="seller" user={user}>
      <OrderDetail
        orderId={id}
        backHref="/dashboard/seller/purchases"
        backLabel="Back to my purchases"
        eyebrow="Seller workspace"
      />
    </DashboardShell>
  );
}
