import type { Metadata } from "next";
import { AdminListingsManager } from "@/components/admin/admin-listings-manager";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { getCategories } from "@/lib/api-server";
import { parseAdminListingStatus } from "@/lib/dashboard-api";
import { requireRole } from "@/lib/dashboard";

export const metadata: Metadata = { title: "Moderate Listings" };

interface AdminListingsPageProps {
  searchParams: Promise<{ status?: string | string[] }>;
}

export default async function AdminListingsPage({ searchParams }: AdminListingsPageProps) {
  const user = await requireRole("admin", "/dashboard/admin/listings");
  const params = await searchParams;
  const rawStatus = Array.isArray(params.status) ? params.status[0] : params.status;
  const initialStatus = parseAdminListingStatus(rawStatus);
  const categories = (await getCategories()) ?? [];

  return (
    <DashboardShell role="admin" user={user}>
      <AdminListingsManager
        key={initialStatus}
        initialStatus={initialStatus}
        categories={categories}
      />
    </DashboardShell>
  );
}
