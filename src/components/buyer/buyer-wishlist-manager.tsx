"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Heart, RefreshCw, TriangleAlert } from "lucide-react";
import { motion } from "motion/react";
import { DashboardHeader, DashboardStatePanel } from "@/components/dashboard/ui";
import { ListingCard, type ListingCardData } from "@/components/listings/listing-card";
import { Button } from "@/components/ui/button";
import { toCardData, type MarketplaceListing } from "@/lib/api";
import { staggerContainer } from "@/lib/motion";
import { refreshWishlist, useWishlist } from "@/lib/wishlist";

interface WishlistState {
  key: string;
  items: MarketplaceListing[];
  error: string | null;
}

/** Persisted wishlist (`/api/wishlist`) with live heart syncing. */
export function BuyerWishlistManager({
  variant = "buyer",
}: {
  variant?: "buyer" | "seller";
} = {}) {
  const isSeller = variant === "seller";
  const [reloadToken, setReloadToken] = useState(0);
  const [state, setState] = useState<WishlistState | null>(null);
  const wishlist = useWishlist();
  const requestKey = `wishlist#${reloadToken}`;

  useEffect(() => {
    let cancelled = false;
    refreshWishlist().then((result) => {
      if (cancelled) return;
      setState({
        key: `wishlist#${reloadToken}`,
        items: result.items,
        error: result.ok ? null : result.message,
      });
    });
    return () => {
      cancelled = true;
    };
  }, [reloadToken]);

  const loading = state?.key !== requestKey;
  const error = state?.key === requestKey ? state.error : null;
  const allItems = state?.key === requestKey ? state.items : [];
  const savedIds = new Set(wishlist.ids);
  const items = allItems.filter((item) => savedIds.has(item.id));
  const cards: ListingCardData[] = items.map((item) => toCardData(item));

  return (
    <div className="space-y-6">
      <DashboardHeader
        eyebrow={
          <>
            <Heart className="size-3.5" aria-hidden />
            {isSeller ? "Seller workspace" : "Buyer dashboard"}
          </>
        }
        title="My wishlist"
        description="Pre-loved finds you've saved for later. Your wishlist is stored on your account, so it follows you across devices."
        actions={
          <Button
            asChild
            variant="outline"
            className="h-11 rounded-full border-brand-border bg-brand-surface px-5 text-sm font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-cream hover:text-brand-plum"
          >
            <Link href="/listings">Browse listings</Link>
          </Button>
        }
      />

      {loading ? (
        <div aria-label="Loading your wishlist" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className="h-[340px] animate-pulse rounded-[1.6rem] border border-brand-border bg-brand-surface"
            />
          ))}
        </div>
      ) : error ? (
        <DashboardStatePanel
          icon={TriangleAlert}
          tone="danger"
          title="We couldn't load your wishlist"
          text={error}
        >
          <Button
            type="button"
            onClick={() => setReloadToken((token) => token + 1)}
            className="h-11 rounded-full bg-brand-plum px-5 text-sm font-semibold text-brand-cream hover:bg-brand-plum/90"
          >
            <RefreshCw className="size-4" aria-hidden />
            Try again
          </Button>
        </DashboardStatePanel>
      ) : cards.length === 0 ? (
        <DashboardStatePanel
          icon={Heart}
          title="Your wishlist is empty"
          text="Tap the heart on any listing to save it here. Saved items stay on your account until you remove them or they are taken down."
        >
          <Button
            asChild
            className="group h-11 rounded-full bg-brand-plum px-5 text-sm font-semibold text-brand-cream hover:bg-brand-plum/90"
          >
            <Link href="/listings">
              Find something you love
              <ArrowRight
                className="size-4 transition-transform duration-300 group-hover:translate-x-0.5"
                aria-hidden
              />
            </Link>
          </Button>
        </DashboardStatePanel>
      ) : (
        <>
          <p className="px-1 text-xs text-brand-muted">
            {wishlist.count === 1 ? "1 saved listing" : `${wishlist.count} saved listings`} on your
            account.
          </p>
          <motion.ul
            variants={staggerContainer()}
            initial="hidden"
            animate="visible"
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
            aria-label="Saved listings"
          >
            {cards.map((listing) => (
              <li key={listing.id} className="h-full">
                <ListingCard listing={listing} />
              </li>
            ))}
          </motion.ul>
        </>
      )}
    </div>
  );
}
