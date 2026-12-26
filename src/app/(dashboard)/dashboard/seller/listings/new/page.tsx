import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Plus, TriangleAlert } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { DashboardHeader } from "@/components/dashboard/ui";
import { ListingForm } from "@/components/seller/listing-form";
import { SellerLockedPanel } from "@/components/seller/seller-locked-panel";
import { Button } from "@/components/ui/button";
import { getCategories } from "@/lib/api-server";
import { getMyApplicationForUser, requireRole } from "@/lib/dashboard";

export const metadata: Metadata = { title: "New Listing" };

export default async function NewListingPage() {
  const user = await requireRole("seller", "/dashboard/seller/listings/new");
  const sellerStatus = user.sellerStatus ?? "pending";
  const approved = sellerStatus === "approved";
  const categories = approved ? ((await getCategories()) ?? []) : [];
  const application = approved ? null : await getMyApplicationForUser(user.id);

  return (
    <DashboardShell role="seller" user={user}>
      {!approved ? (
        <div className="space-y-6">
          <DashboardHeader
            eyebrow={
              <>
                <Plus className="size-3.5" aria-hidden />
                Seller dashboard
              </>
            }
            title="New listing"
            description="Create a listing for your shop."
          />
          <SellerLockedPanel
            status={sellerStatus}
            rejectionReason={application?.rejectionReason}
          />
        </div>
      ) : (
        <div className="space-y-6">
          <DashboardHeader
            eyebrow={
              <>
                <Plus className="size-3.5" aria-hidden />
                Seller dashboard
              </>
            }
            title="Create a listing"
            description="Add a few photos and honest details. New listings are reviewed by an admin before buyers can see them."
            actions={
              <Button
                asChild
                variant="outline"
                className="h-11 rounded-full border-brand-border bg-brand-surface px-5 text-sm font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-cream hover:text-brand-plum"
              >
                <Link href="/dashboard/seller/listings">
                  <ArrowLeft className="size-4" aria-hidden />
                  All listings
                </Link>
              </Button>
            }
          />

          {categories.length === 0 ? (
            <p className="flex items-start gap-2.5 rounded-2xl border border-[#fecdca] bg-[#fef3f2]/70 px-4 py-3 text-sm leading-relaxed text-[#7a271a]">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
              Categories couldn&apos;t be loaded from the marketplace API. Refresh the page
              once the server is reachable to pick a category.
            </p>
          ) : null}

          <div className="rounded-[1.6rem] border border-brand-border bg-brand-surface p-5 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_24px_56px_-36px_rgba(36,19,47,0.4)] sm:p-7">
            <ListingForm mode="create" categories={categories} />
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
