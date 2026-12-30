"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowUpRight, ImageOff, MapPin } from "lucide-react";
import type { ListingCardData } from "@/components/listings/listing-card";
import { conditionMeta } from "@/lib/api";
import { hangDrop } from "@/lib/motion";
import { cn } from "@/lib/utils";

const priceFormatter = new Intl.NumberFormat("en-BD", { maximumFractionDigits: 0 });

interface AssistantListingCardProps {
  listing: ListingCardData;
  onNavigate?: () => void;
}

/**
 * Compact version of the marketplace ListingCard for the floating assistant.
 * Shows only fields returned by the API — no invented ratings or badges.
 */
export function AssistantListingCard({ listing, onNavigate }: AssistantListingCardProps) {
  const meta = listing.condition ? conditionMeta(listing.condition) : null;

  return (
    <motion.div variants={hangDrop}>
      <Link
        href={`/listings/${listing.id}`}
        onClick={onNavigate}
        aria-label={`View ${listing.title}`}
        className="group flex items-center gap-2.5 rounded-[1.1rem] border border-brand-border bg-brand-surface p-2 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_14px_28px_-24px_rgba(36,19,47,0.4)] outline-none transition-[border-color,box-shadow,background-color] duration-200 hover:border-brand-violet/35 hover:bg-brand-cream/30 hover:shadow-[0_2px_4px_rgba(36,19,47,0.05),0_20px_36px_-24px_rgba(36,19,47,0.5)] focus-visible:ring-3 focus-visible:ring-brand-violet/35"
      >
        <div className="relative size-[68px] shrink-0 overflow-hidden rounded-[0.85rem] bg-[#efeaf2] sm:size-[72px]">
          {listing.image ? (
            <Image
              src={listing.image}
              alt={listing.title}
              fill
              sizes="72px"
              loading="lazy"
              className="object-cover transition-transform duration-300 group-hover:scale-[1.04]"
            />
          ) : (
            <div className="grid size-full place-items-center bg-brand-cream text-brand-muted">
              <ImageOff className="size-5" aria-hidden />
            </div>
          )}

          {meta?.label ? (
            <span className="absolute bottom-1 left-1 inline-flex max-w-[calc(100%-0.5rem)] items-center gap-1 truncate rounded-full bg-brand-cream/95 px-1.5 py-0.5 font-mono text-[8px] font-semibold uppercase tracking-[0.1em] text-brand-plum shadow-[0_2px_8px_-4px_rgba(36,19,47,0.45)] backdrop-blur">
              <span className={cn("size-1 shrink-0 rounded-full", meta.dot)} aria-hidden />
              {meta.label}
            </span>
          ) : null}
        </div>

        <div className="min-w-0 flex-1 py-0.5 pr-0.5">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-brand-violet">
              {listing.category ?? "Marketplace"}
            </span>
            <span
              className="grid size-6 shrink-0 place-items-center rounded-full border border-brand-border bg-brand-cream text-brand-plum transition-colors duration-200 group-hover:border-brand-plum group-hover:bg-brand-plum group-hover:text-brand-lime"
              aria-hidden
            >
              <ArrowUpRight className="size-3" />
            </span>
          </div>

          <h4 className="mt-0.5 line-clamp-2 font-display text-[13.5px] font-semibold leading-[1.22] tracking-[-0.015em] text-brand-plum transition-colors duration-200 group-hover:text-brand-violet">
            {listing.title}
          </h4>

          <div className="mt-1.5 flex items-end justify-between gap-2">
            <p className="shrink-0 font-display text-[15px] font-bold leading-none tracking-[-0.025em] text-brand-plum">
              <span className="mr-0.5 text-[11px] font-semibold text-brand-violet">৳</span>
              {priceFormatter.format(listing.price)}
            </p>
            <span className="inline-flex min-w-0 items-center gap-0.5 text-[10px] font-medium text-brand-muted">
              <MapPin className="size-3 shrink-0" aria-hidden />
              <span className="truncate">{listing.location}</span>
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
