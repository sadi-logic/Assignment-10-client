import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { OrderDetail } from "@/components/orders/order-detail";
import { requireRole } from "@/lib/dashboard";

export const metadata: Metadata = { title: "Order Details" };

interface OrderDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function BuyerOrderDetailPage({ params }: OrderDetailPageProps) {
  const user = await requireRole("user", "/dashboard/user/orders");
  const { id } = await params;

  return (
    <DashboardShell role="user" user={user}>
      <OrderDetail
        orderId={id}
        backHref="/dashboard/user/orders"
        backLabel="Back to my orders"
        eyebrow="Buyer dashboard"
      />
    </DashboardShell>
  );
}
