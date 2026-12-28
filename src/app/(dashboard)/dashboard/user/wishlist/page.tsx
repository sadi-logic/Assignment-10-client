import type { Metadata } from "next";
import { BuyerWishlistManager } from "@/components/buyer/buyer-wishlist-manager";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { requireRole } from "@/lib/dashboard";

export const metadata: Metadata = { title: "My Wishlist" };

export default async function BuyerWishlistPage() {
  const user = await requireRole("user", "/dashboard/user/wishlist");

  return (
    <DashboardShell role="user" user={user}>
      <BuyerWishlistManager />
    </DashboardShell>
  );
}
