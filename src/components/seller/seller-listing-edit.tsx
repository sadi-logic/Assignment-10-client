"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Clock3, PackageSearch, RefreshCw, TriangleAlert } from "lucide-react";
import {
  DashboardHeader,
  DashboardStatePanel,
  StatusBadge,
} from "@/components/dashboard/ui";
import { ListingForm, type ListingFormDefaults } from "@/components/seller/listing-form";
import { Button } from "@/components/ui/button";
import type { MarketplaceCategory } from "@/lib/api";
import {
  authFetch,
  describeApiError,
  normalizeManagedListing,
  type ManagedListing,
} from "@/lib/dashboard-api";

interface LoadState {
  key: string;
  listing: ManagedListing | null;
  error: string | null;
  notFound: boolean;
}

const PRIMARY =
  "h-11 rounded-full bg-brand-plum px-5 text-sm font-semibold text-brand-cream hover:bg-brand-plum/90";
const OUTLINE =
  "h-11 rounded-full border-brand-border bg-brand-surface px-5 text-sm font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-cream hover:text-brand-plum";

function toFormDefaults(listing: ManagedListing): ListingFormDefaults {
  const condition = (["new", "like-new", "used", "refurbished"] as const).includes(
    listing.condition as ListingFormDefaults["condition"]
  )
    ? (listing.condition as ListingFormDefaults["condition"])
    : "used";

  return {
    title: listing.title,
    categoryId: listing.categoryId,
    condition,
    price: String(listing.price),
    location: listing.location,
    description: listing.description,
    images: listing.images.length > 0 ? listing.images.map((url) => ({ url })) : [{ url: "" }],
  };
}

export function SellerListingEdit({
  id,
  categories,
}: {
  id: string;
  categories: MarketplaceCategory[];
}) {
  const [reloadToken, setReloadToken] = useState(0);
  const [state, setState] = useState<LoadState | null>(null);
  const requestKey = `${id}#${reloadToken}`;

  useEffect(() => {
    let cancelled = false;
    authFetch<{ listing?: unknown }>(`/listings/mine/${encodeURIComponent(id)}`).then((res) => {
      if (cancelled) return;

      if (!res.ok) {
        const missing = res.status === 404 || res.status === 400;
        setState({
          key: requestKey,
          listing: null,
          error: missing ? null : describeApiError(res, "We couldn't load this listing right now."),
          notFound: missing,
        });
        return;
      }

      const listing = normalizeManagedListing(res.data?.listing);
      setState(
        listing
          ? { key: requestKey, listing, error: null, notFound: false }
          : {
              key: requestKey,
              listing: null,
              error: "We couldn't read this listing's details.",
              notFound: false,
            }
      );
    });
    return () => {
      cancelled = true;
    };
  }, [id, requestKey]);

  const loading = state?.key !== requestKey;
  const listing = !loading && state?.notFound === false ? state?.listing ?? null : null;
  const error = !loading ? state?.error ?? null : null;
  const notFound = !loading && Boolean(state?.notFound);

  if (loading) {
    return (
      <div aria-label="Loading listing" className="space-y-6">
        <div className="h-24 animate-pulse rounded-[1.4rem] border border-brand-border bg-brand-surface" />
        <div className="h-[560px] animate-pulse rounded-[1.6rem] border border-brand-border bg-brand-surface" />
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="space-y-6">
        <DashboardHeader
          eyebrow="Seller dashboard"
          title="Listing not found"
          description="This listing doesn't exist, was removed, or belongs to another seller."
        />
        <DashboardStatePanel
          icon={PackageSearch}
          title="We couldn't find that listing"
          text="Head back to your listings to pick another item to edit."
        >
          <Button asChild className={PRIMARY}>
            <Link href="/dashboard/seller/listings">
              <ArrowLeft className="size-4" aria-hidden />
              Back to my listings
            </Link>
          </Button>
        </DashboardStatePanel>
      </div>
    );
  }

  if (error || !listing) {
    return (
      <div className="space-y-6">
        <DashboardHeader eyebrow="Seller dashboard" title="Edit listing" />
        <DashboardStatePanel
          icon={TriangleAlert}
          tone="danger"
          title="We couldn't load this listing"
          text={error || "Something went wrong while fetching the listing."}
        >
          <Button type="button" onClick={() => setReloadToken((t) => t + 1)} className={PRIMARY}>
            <RefreshCw className="size-4" aria-hidden />
            Try again
          </Button>
          <Button asChild variant="outline" className={OUTLINE}>
            <Link href="/dashboard/seller/listings">Back to my listings</Link>
          </Button>
        </DashboardStatePanel>
      </div>
    );
  }

  if (listing.status === "sold") {
    return (
      <div className="space-y-6">
        <DashboardHeader
          eyebrow="Seller dashboard"
          title="Edit listing"
          description="Sold listings are kept as a record of the sale."
        />
        <DashboardStatePanel
          icon={Clock3}
          tone="warning"
          title="Sold listings can no longer be edited"
          text="This item has been marked as sold, so its details are locked. You can still create a new listing for anything else you'd like to sell."
        >
          <Button asChild className={PRIMARY}>
            <Link href="/dashboard/seller/listings">
              <ArrowLeft className="size-4" aria-hidden />
              Back to my listings
            </Link>
          </Button>
        </DashboardStatePanel>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <DashboardHeader
        eyebrow="Seller dashboard"
        title="Edit listing"
        description="Update your item's details below. Your shop name and profile stay the same."
      />

      <div className="rounded-[1.4rem] border border-brand-border bg-brand-surface p-4 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_20px_44px_-34px_rgba(36,19,47,0.4)] sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
              Editing
            </p>
            <h2 className="mt-1 line-clamp-2 font-display text-lg font-semibold leading-snug tracking-[-0.02em] text-brand-plum">
              {listing.title}
            </h2>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <StatusBadge status={listing.status} />
            {listing.isFeatured ? (
              <span className="rounded-full bg-brand-lime/50 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-brand-plum">
                Featured
              </span>
            ) : null}
          </div>
        </div>

        {listing.status === "approved" || listing.status === "active" ? (
          <p className="mt-3.5 flex items-start gap-2 rounded-2xl border border-brand-violet/20 bg-brand-violet/8 px-3.5 py-2.5 text-[13px] leading-relaxed text-brand-plum">
            <Clock3 className="mt-0.5 size-4 shrink-0 text-brand-violet" aria-hidden />
            <span>
              <strong className="font-semibold">Heads up:</strong> saving changes resets this
              listing to <strong className="font-semibold">Pending review</strong>. It stays
              hidden from buyers until an admin approves it again.
            </span>
          </p>
        ) : listing.status === "rejected" ? (
          <p className="mt-3.5 flex items-start gap-2 rounded-2xl border border-[#fecdca] bg-[#fef3f2]/70 px-3.5 py-2.5 text-[13px] leading-relaxed text-[#7a271a]">
            <TriangleAlert className="mt-0.5 size-4 shrink-0 text-[#b42318]" aria-hidden />
            <span>
              <strong className="font-semibold">Reviewer note:</strong>{" "}
              {listing.rejectionReason ||
                "No reason was provided. Fix the details and resubmit for review."}{" "}
              Saving sends it back to the review queue.
            </span>
          </p>
        ) : (
          <p className="mt-3.5 flex items-start gap-2 rounded-2xl bg-brand-cream px-3.5 py-2.5 text-[13px] leading-relaxed text-brand-muted">
            <Clock3 className="mt-0.5 size-4 shrink-0 text-brand-violet" aria-hidden />
            <span>This listing is waiting for admin review. Saving keeps it pending.</span>
          </p>
        )}
      </div>

      <div className="rounded-[1.6rem] border border-brand-border bg-brand-surface p-5 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_24px_56px_-36px_rgba(36,19,47,0.4)] sm:p-7">
        <ListingForm
          mode="edit"
          listingId={listing.id}
          categories={categories}
          defaultValues={toFormDefaults(listing)}
        />
      </div>
    </div>
  );
}
