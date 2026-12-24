"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowRight,
  PackageSearch,
  RefreshCw,
  Sparkles,
  TriangleAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ListingCard, type ListingCardData } from "@/components/listings/listing-card";
import {
  STAGGER,
  VIEWPORT_EARLY,
  fadeUp,
  staggerContainer,
} from "@/lib/motion";

const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api").replace(
  /\/+$/,
  ""
);
const FEATURED_ENDPOINT = `${API_URL}/listings?featured=true&limit=4&status=approved`;
const CARD_COUNT = 4;

type FetchStatus = "loading" | "ready" | "empty" | "error";

function firstString(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}

/** Maps an API listing document into the minimal card shape. Returns null if unusable. */
function normalizeListing(raw: unknown): ListingCardData | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Record<string, unknown>;

  const id = firstString(item._id, item.id, item.listingId);
  const title = firstString(item.title, item.name);
  const rawPrice = item.price;
  const price = typeof rawPrice === "number" ? rawPrice : Number(rawPrice);

  if (!id || !title || !Number.isFinite(price)) return null;

  let image = "";
  const images = item.images;
  if (Array.isArray(images)) {
    image = firstString(images[0]);
  } else if (typeof images === "string") {
    image = firstString(images.split(",")[0]);
  }
  if (!image) {
    image = firstString(item.image, item.coverImage, item.thumbnail);
  }

  const categoryRaw = item.category ?? item.categoryId;
  let category = "";
  if (typeof categoryRaw === "string") {
    category = categoryRaw.trim();
  } else if (categoryRaw && typeof categoryRaw === "object") {
    const categoryObj = categoryRaw as Record<string, unknown>;
    category = firstString(categoryObj.name, categoryObj.title);
  }

  return {
    id,
    title,
    price,
    image: image || null,
    location: firstString(item.location, item.city) || "Location not shared",
    condition: firstString(item.condition) || null,
    category: category || null,
  };
}

/** Accepts the common `{ data: { listings } }`, `{ listings }`, `{ data }` and bare-array shapes. */
function extractListings(payload: unknown): ListingCardData[] {
  const candidates: unknown[] = [];

  if (Array.isArray(payload)) {
    candidates.push(...payload);
  } else if (payload && typeof payload === "object") {
    const root = payload as Record<string, unknown>;
    const data = root.data;

    if (Array.isArray(root.listings)) {
      candidates.push(...root.listings);
    } else if (Array.isArray(root.items)) {
      candidates.push(...root.items);
    } else if (Array.isArray(data)) {
      candidates.push(...data);
    } else if (data && typeof data === "object") {
      const nested = data as Record<string, unknown>;
      const list = nested.listings ?? nested.items ?? nested.results ?? nested.data;
      if (Array.isArray(list)) candidates.push(...list);
    } else if (Array.isArray(root.results)) {
      candidates.push(...root.results);
    }
  }

  return candidates
    .map(normalizeListing)
    .filter((listing): listing is ListingCardData => listing !== null)
    .slice(0, CARD_COUNT);
}

export function FeaturedListings() {
  const [status, setStatus] = useState<FetchStatus>("loading");
  const [listings, setListings] = useState<ListingCardData[]>([]);
  const [attempt, setAttempt] = useState(0);

  const retry = useCallback(() => {
    setListings([]);
    setStatus("loading");
    setAttempt((value) => value + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function load() {
      try {
        const response = await fetch(FEATURED_ENDPOINT, {
          signal: controller.signal,
          cache: "no-store",
          headers: { Accept: "application/json" },
        });

        if (!response.ok) {
          throw new Error(`Featured listings request failed with ${response.status}`);
        }

        const payload: unknown = await response.json();
        if (!active) return;

        const next = extractListings(payload);
        setListings(next);
        setStatus(next.length > 0 ? "ready" : "empty");
      } catch (error) {
        if (!active || controller.signal.aborted) return;
        if (error instanceof DOMException && error.name === "AbortError") return;
        setListings([]);
        setStatus("error");
      }
    }

    void load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [attempt]);

  return (
    <section
      id="featured"
      aria-labelledby="featured-heading"
      className="relative scroll-mt-24 bg-brand-cream pb-20 pt-2 sm:pb-24 lg:pb-28"
    >
      <div className="container-page">
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={VIEWPORT_EARLY}
          className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between"
        >
          <div className="max-w-2xl">
            <span className="eyebrow">
              <Sparkles className="size-3.5" aria-hidden />
              Fresh on Bechedaw
            </span>
            <h2
              id="featured-heading"
              className="mt-5 font-display text-3xl font-bold leading-[1.05] tracking-[-0.035em] text-brand-plum sm:text-4xl lg:text-[2.9rem]"
            >
              Featured listings
            </h2>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-brand-muted">
              Hand-picked pre-loved finds from verified sellers — reviewed and approved
              before they land here.
            </p>
          </div>

          <Button
            asChild
            variant="outline"
            className="group h-11 w-fit shrink-0 rounded-full border-brand-border bg-brand-surface px-5 text-sm font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-surface hover:text-brand-plum"
          >
            <Link href="/listings">
              Browse all listings
              <ArrowRight
                className="size-4 transition-transform duration-300 group-hover:translate-x-0.5"
                aria-hidden
              />
            </Link>
          </Button>
        </motion.div>

        <div className="mt-10 sm:mt-12" aria-live="polite" aria-busy={status === "loading"}>
          {status === "loading" && <FeaturedSkeleton />}

          {status === "error" && <FeaturedError onRetry={retry} />}

          {status === "empty" && <FeaturedEmpty />}

          {status === "ready" && (
            <motion.div
              key={attempt}
              variants={staggerContainer(STAGGER.base)}
              initial="hidden"
              whileInView="visible"
              viewport={VIEWPORT_EARLY}
              className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6"
            >
              {listings.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </motion.div>
          )}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* States                                                              */
/* ------------------------------------------------------------------ */

function SkeletonCard() {
  return (
    <div className="rounded-[1.6rem] border border-brand-border bg-brand-surface p-2.5 shadow-[0_18px_40px_-32px_rgba(36,19,47,0.35)]">
      <div className="shimmer aspect-[4/3] rounded-[1.15rem] bg-[#efeaf2]" />
      <div className="px-2 pb-3 pt-4">
        <div className="flex items-center justify-between gap-3">
          <div className="shimmer h-3 w-20 rounded-full bg-[#efeaf2]" />
          <div className="shimmer h-3 w-16 rounded-full bg-[#efeaf2]" />
        </div>
        <div className="shimmer mt-4 h-4 w-11/12 rounded-full bg-[#efeaf2]" />
        <div className="shimmer mt-2 h-4 w-2/3 rounded-full bg-[#efeaf2]" />
        <div className="mt-7 flex items-center justify-between">
          <div className="shimmer h-6 w-24 rounded-full bg-[#efeaf2]" />
          <div className="shimmer size-9 rounded-full bg-[#efeaf2]" />
        </div>
      </div>
    </div>
  );
}

function FeaturedSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading featured listings"
      className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6"
    >
      {Array.from({ length: CARD_COUNT }).map((_, index) => (
        <SkeletonCard key={index} />
      ))}
      <span className="sr-only">Loading featured listings…</span>
    </div>
  );
}

function StatePanel({ children }: { children: ReactNode }) {
  return (
    <div className="relative overflow-hidden rounded-[1.8rem] border border-brand-border bg-brand-surface p-6 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_24px_56px_-36px_rgba(36,19,47,0.4)] sm:p-9">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-12 -top-16 size-44 rounded-full border-[22px] border-brand-lime/35"
      />
      <div className="relative flex flex-col gap-7 lg:flex-row lg:items-center lg:justify-between">
        {children}
      </div>
    </div>
  );
}

function FeaturedError({ onRetry }: { onRetry: () => void }) {
  return (
    <StatePanel>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
        <span
          className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-cream text-brand-violet"
          aria-hidden
        >
          <TriangleAlert className="size-5" />
        </span>
        <div className="max-w-xl">
          <h3 className="font-display text-xl font-semibold tracking-[-0.02em] text-brand-plum sm:text-2xl">
            Featured listings are taking a moment
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-brand-muted sm:text-[0.95rem]">
            We couldn&apos;t reach the marketplace just now. Check your connection and try
            again — or keep browsing everything else on Bechedaw.
          </p>
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-3">
        <Button
          type="button"
          onClick={onRetry}
          className="h-11 rounded-full bg-brand-plum px-5 text-sm font-semibold text-brand-cream hover:bg-brand-plum/90"
        >
          <RefreshCw className="size-4" aria-hidden />
          Try again
        </Button>
        <Button
          asChild
          variant="outline"
          className="h-11 rounded-full border-brand-border bg-brand-surface px-5 text-sm font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-surface hover:text-brand-plum"
        >
          <Link href="/listings">Browse listings</Link>
        </Button>
      </div>
    </StatePanel>
  );
}

function FeaturedEmpty() {
  return (
    <StatePanel>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
        <span
          className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-lime text-brand-plum"
          aria-hidden
        >
          <PackageSearch className="size-5" />
        </span>
        <div className="max-w-xl">
          <h3 className="font-display text-xl font-semibold tracking-[-0.02em] text-brand-plum sm:text-2xl">
            No featured listings just yet
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-brand-muted sm:text-[0.95rem]">
            Verified sellers are still stocking the shelves. Be the first to list
            something — your pre-loved find could be featured right here.
          </p>
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-3">
        <Button
          asChild
          className="h-11 rounded-full bg-brand-plum px-5 text-sm font-semibold text-brand-cream hover:bg-brand-plum/90"
        >
          <Link href="/register">Start selling</Link>
        </Button>
        <Button
          asChild
          variant="outline"
          className="h-11 rounded-full border-brand-border bg-brand-surface px-5 text-sm font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-surface hover:text-brand-plum"
        >
          <Link href="/listings">Browse listings</Link>
        </Button>
      </div>
    </StatePanel>
  );
}
