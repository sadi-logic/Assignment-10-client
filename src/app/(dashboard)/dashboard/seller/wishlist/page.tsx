import type { Metadata } from "next";
import { BuyerWishlistManager } from "@/components/buyer/buyer-wishlist-manager";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { requireRole } from "@/lib/dashboard";

export const metadata: Metadata = { title: "My Wishlist" };

/**
 * Sellers keep their buyer capabilities, so saved listings are available from
 * the seller workspace as well (pending, rejected and approved sellers alike).
 */
export default async function SellerWishlistPage() {
  const user = await requireRole("seller", "/dashboard/seller/wishlist");

  return (
    <DashboardShell role="seller" user={user}>
      <BuyerWishlistManager variant="seller" />
    </DashboardShell>
  );
}
