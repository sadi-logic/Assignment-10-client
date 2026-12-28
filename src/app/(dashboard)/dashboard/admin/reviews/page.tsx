import type { Metadata } from "next";
import { AdminReviewsManager } from "@/components/admin/admin-reviews-manager";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { requireRole } from "@/lib/dashboard";

export const metadata: Metadata = { title: "Reviews" };

export default async function AdminReviewsPage() {
  const user = await requireRole("admin", "/dashboard/admin/reviews");

  return (
    <DashboardShell role="admin" user={user}>
      <AdminReviewsManager />
    </DashboardShell>
  );
}
