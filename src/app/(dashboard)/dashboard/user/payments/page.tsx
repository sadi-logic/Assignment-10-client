import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { PaymentHistory } from "@/components/payments/payment-history";
import { requireRole } from "@/lib/dashboard";

export const metadata: Metadata = { title: "Payment History" };

export default async function BuyerPaymentsPage() {
  const user = await requireRole("user", "/dashboard/user/payments");

  return (
    <DashboardShell role="user" user={user}>
      <PaymentHistory variant="buyer" />
    </DashboardShell>
  );
}
