"use client";

import { motion } from "motion/react";
import { ListingCard, type ListingCardData } from "@/components/listings/listing-card";
import { STAGGER, VIEWPORT_EARLY, staggerContainer } from "@/lib/motion";
import { cn } from "@/lib/utils";

interface ListingGridProps {
  listings: ListingCardData[];
  className?: string;
  /** Number of leading cards whose images should load eagerly (above-the-fold rows). */
  eagerCount?: number;
}

/**
 * Staggered card grid. Remount (via `key`) to replay the entrance animation
 * when the underlying results change.
 */
export function ListingGrid({ listings, className, eagerCount = 0 }: ListingGridProps) {
  return (
    <motion.div
      variants={staggerContainer(STAGGER.base)}
      initial="hidden"
      whileInView="visible"
      viewport={VIEWPORT_EARLY}
      className={cn("grid grid-cols-1 gap-5 sm:grid-cols-2 lg:gap-6", className)}
    >
      {listings.map((listing, index) => (
        <ListingCard key={listing.id} listing={listing} priority={index < eagerCount} />
      ))}
    </motion.div>
  );
}
