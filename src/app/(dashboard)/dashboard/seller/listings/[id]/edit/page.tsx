import type { Metadata } from "next";
import { Plus } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { DashboardHeader } from "@/components/dashboard/ui";
import { SellerListingEdit } from "@/components/seller/seller-listing-edit";
import { SellerLockedPanel } from "@/components/seller/seller-locked-panel";
import { getCategories } from "@/lib/api-server";
import { getMyApplicationForUser, requireRole } from "@/lib/dashboard";

export const metadata: Metadata = { title: "Edit Listing" };

interface EditListingPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditListingPage({ params }: EditListingPageProps) {
  const { id } = await params;
  const user = await requireRole("seller", `/dashboard/seller/listings/${id}/edit`);
  const sellerStatus = user.sellerStatus ?? "pending";
  const approved = sellerStatus === "approved";
  const categories = approved ? ((await getCategories()) ?? []) : [];
  const application = approved ? null : await getMyApplicationForUser(user.id);

  return (
    <DashboardShell role="seller" user={user}>
      {approved ? (
        <SellerListingEdit id={id} categories={categories} />
      ) : (
        <div className="space-y-6">
          <DashboardHeader
            eyebrow={
              <>
                <Plus className="size-3.5" aria-hidden />
                Seller dashboard
              </>
            }
            title="Edit listing"
            description="Update your item's details."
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
