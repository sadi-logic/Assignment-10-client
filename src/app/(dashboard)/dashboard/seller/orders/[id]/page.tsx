import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { OrderDetail } from "@/components/orders/order-detail";
import { requireRole } from "@/lib/dashboard";

export const metadata: Metadata = { title: "Order Details" };

interface SellerOrderDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function SellerOrderDetailPage({ params }: SellerOrderDetailPageProps) {
  const user = await requireRole("seller", "/dashboard/seller/orders");
  const { id } = await params;

  return (
    <DashboardShell role="seller" user={user}>
      <OrderDetail
        orderId={id}
        backHref="/dashboard/seller/orders"
        backLabel="Back to my orders"
        eyebrow="Seller workspace"
      />
    </DashboardShell>
  );
}
