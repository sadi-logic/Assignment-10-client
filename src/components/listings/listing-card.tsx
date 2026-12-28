"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "motion/react";
import { ArrowUpRight, Heart, ImageOff, MapPin } from "lucide-react";
import { toast } from "sonner";
import { cardLift, heartPop, imageZoom, staggerItem } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { ensureWishlist, useWishlist } from "@/lib/wishlist";

export interface ListingCardData {
  id: string;
  title: string;
  price: number;
  image: string | null;
  location: string;
  condition: string | null;
  category: string | null;
}

const CONDITION_LABELS: Record<string, string> = {
  new: "New",
  "like-new": "Like new",
  used: "Used",
  refurbished: "Refurbished",
};

const CONDITION_DOTS: Record<string, string> = {
  new: "bg-brand-violet",
  "like-new": "bg-brand-lime",
  used: "bg-[#b5a6be]",
  refurbished: "bg-brand-violet/70",
};

const priceFormatter = new Intl.NumberFormat("en-BD", { maximumFractionDigits: 0 });

function normalizeCondition(value: string) {
  return value.toLowerCase().replace(/[\s_]+/g, "-");
}

interface ListingCardProps {
  listing: ListingCardData;
  /** Set for cards in the first row so above-the-fold images load eagerly. */
  priority?: boolean;
}

export function ListingCard({ listing, priority = false }: ListingCardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const wishlist = useWishlist();
  const [pending, setPending] = useState(false);
  const wished = wishlist.isSaved(listing.id);

  useEffect(() => {
    void ensureWishlist();
  }, []);

  const handleWishlist = async () => {
    if (pending) return;
    setPending(true);
    const outcome = await wishlist.toggle(listing.id);
    setPending(false);
    if (!outcome.ok) {
      if (outcome.status === 401) {
        toast.error("Log in to save listings to your wishlist.");
        router.push(`/login?next=${encodeURIComponent(pathname || "/")}`);
        return;
      }
      toast.error(outcome.message);
      return;
    }
    toast.success(outcome.message);
  };

  const href = `/listings/${listing.id}`;
  const conditionKey = listing.condition ? normalizeCondition(listing.condition) : "";
  const conditionLabel = CONDITION_LABELS[conditionKey];
  const conditionDot = CONDITION_DOTS[conditionKey] ?? "bg-brand-lime";

  return (
    <motion.div variants={staggerItem} className="h-full">
      <motion.article
        initial="rest"
        animate="rest"
        whileHover="hover"
        variants={cardLift}
        className="group/card relative flex h-full flex-col rounded-[1.6rem] border border-brand-border bg-brand-surface p-2.5 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_18px_40px_-30px_rgba(36,19,47,0.35)] transition-[box-shadow,border-color] duration-300 hover:border-brand-plum/15 hover:shadow-[0_2px_4px_rgba(36,19,47,0.05),0_34px_64px_-32px_rgba(36,19,47,0.5)]"
      >
        <Link
          href={href}
          className="flex flex-1 flex-col rounded-[1.25rem] outline-none focus-visible:ring-3 focus-visible:ring-brand-violet/40"
          aria-label={`View details for ${listing.title}`}
        >
          {/* Image */}
          <div className="relative aspect-[4/3] overflow-hidden rounded-[1.15rem] bg-[#efeaf2]">
            <motion.div variants={imageZoom} className="absolute inset-0">
              {listing.image ? (
                <Image
                  src={listing.image}
                  alt={listing.title}
                  fill
                  sizes="(min-width: 1024px) 290px, (min-width: 640px) 46vw, 92vw"
                  loading={priority ? "eager" : "lazy"}
                  className="object-cover"
                />
              ) : (
                <div className="grid size-full place-items-center bg-brand-cream text-brand-muted">
                  <ImageOff className="size-8" aria-hidden />
                </div>
              )}
            </motion.div>

            {conditionLabel && (
              <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-brand-cream/95 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-plum shadow-[0_4px_12px_-6px_rgba(36,19,47,0.45)] backdrop-blur">
                <span className={cn("size-1.5 rounded-full", conditionDot)} aria-hidden />
                {conditionLabel}
              </span>
            )}
          </div>

          {/* Body */}
          <div className="flex flex-1 flex-col px-2 pb-2 pt-4">
            <div className="flex items-center justify-between gap-3">
              <span className="truncate font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-violet">
                {listing.category ?? "Marketplace"}
              </span>
              <span className="inline-flex min-w-0 items-center gap-1 text-xs font-medium text-brand-muted">
                <MapPin className="size-3.5 shrink-0" aria-hidden />
                <span className="truncate">{listing.location}</span>
              </span>
            </div>

            <h3 className="mt-2.5 line-clamp-2 font-display text-[1.18rem] font-semibold leading-[1.24] tracking-[-0.02em] text-brand-plum transition-colors duration-200 group-hover/card:text-brand-violet">
              {listing.title}
            </h3>

            <div className="mt-auto flex items-end justify-between gap-3 pt-5">
              <p className="font-display text-[1.45rem] font-bold leading-none tracking-[-0.03em] text-brand-plum">
                <span className="mr-0.5 text-[0.95rem] font-semibold text-brand-violet">৳</span>
                {priceFormatter.format(listing.price)}
              </p>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-plum">
                View
                <span className="grid size-9 place-items-center rounded-full border border-brand-border bg-brand-cream text-brand-plum transition-colors duration-300 group-hover/card:border-brand-plum group-hover/card:bg-brand-plum group-hover/card:text-brand-lime">
                  <ArrowUpRight
                    className="size-4 transition-transform duration-300 group-hover/card:translate-x-0.5 group-hover/card:-translate-y-0.5"
                    aria-hidden
                  />
                </span>
              </span>
            </div>
          </div>
        </Link>

        {/* Wishlist toggle persisted through /api/wishlist */}
        <motion.button
          type="button"
          onClick={handleWishlist}
          disabled={pending}
          aria-pressed={wished}
          aria-busy={pending}
          aria-label={
            wished
              ? `Remove ${listing.title} from wishlist`
              : `Add ${listing.title} to wishlist`
          }
          className={cn(
            "absolute right-4 top-4 z-10 grid size-9 place-items-center rounded-full border shadow-[0_8px_20px_-10px_rgba(36,19,47,0.55)] backdrop-blur transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet",
            wished
              ? "border-brand-violet/30 bg-brand-surface text-brand-violet"
              : "border-brand-border/80 bg-brand-surface/95 text-brand-plum hover:text-brand-violet"
          )}
        >
          <motion.span
            variants={heartPop}
            initial={false}
            animate={wished ? "on" : "off"}
            className="grid place-items-center"
          >
            <Heart
              className={cn("size-[18px]", wished && "fill-current")}
              strokeWidth={wished ? 2.2 : 2}
              aria-hidden
            />
          </motion.span>
        </motion.button>
      </motion.article>
    </motion.div>
  );
}
