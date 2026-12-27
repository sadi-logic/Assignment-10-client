"use client";

import { useState } from "react";
import { LoaderCircle, RefreshCw, Star } from "lucide-react";
import {
  RatingSummaryPanel,
  ReviewCard,
  ReviewsEmptyNote,
} from "@/components/reviews/review-parts";
import { Button } from "@/components/ui/button";
import { API_URL, type Pagination } from "@/lib/api";
import { pluralize } from "@/lib/format";
import {
  emptyRatingSummary,
  normalizeListingReviewsPayload,
  type ListingReviewsResult,
  type MarketplaceReview,
  type RatingSummary,
} from "@/lib/reviews";

interface ListingReviewsProps {
  listingId: string;
  /** First page fetched on the server; `null` when reviews could not be loaded. */
  initial: ListingReviewsResult | null;
}

/**
 * Listing detail reviews: server-rendered first page with a "show more" button
 * that pages through `/api/listings/:id/reviews` without reloading the page.
 */
export function ListingReviews({ listingId, initial }: ListingReviewsProps) {
  const [reviews, setReviews] = useState<MarketplaceReview[]>(initial?.reviews ?? []);
  const [summary, setSummary] = useState<RatingSummary>(initial?.summary ?? emptyRatingSummary());
  const [pagination, setPagination] = useState<Pagination | null>(initial?.pagination ?? null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const unavailable = initial === null;
  const hasMore =
    pagination !== null && pagination.totalPages > 1 && pagination.page < pagination.totalPages;
  const remaining = pagination ? Math.max(0, pagination.total - reviews.length) : 0;

  const loadMore = async () => {
    if (!pagination || loadingMore || !hasMore) return;
    setLoadingMore(true);
    setError(null);
    try {
      const page = pagination.page + 1;
      const params = new URLSearchParams({ page: String(page), limit: String(pagination.limit) });
      const response = await fetch(`${API_URL}/listings/${listingId}/reviews?${params.toString()}`, {
        headers: { Accept: "application/json" },
        cache: "no-store",
      });
      const body: unknown = await response.json().catch(() => null);
      if (!response.ok) throw new Error("Could not load more reviews");

      const next = normalizeListingReviewsPayload(body, pagination.limit);
      setReviews((current) => {
        const seen = new Set(current.map((review) => review.id));
        return [...current, ...next.reviews.filter((review) => !seen.has(review.id))];
      });
      setSummary(next.summary);
      setPagination(next.pagination);
    } catch {
      setError("We couldn't load more reviews just now. Please try again.");
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <section id="reviews" aria-labelledby="reviews-heading" className="scroll-mt-24">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="eyebrow">
            <Star className="size-3.5" aria-hidden />
            Buyer reviews
          </span>
          <h2
            id="reviews-heading"
            className="mt-4 font-display text-2xl font-bold leading-[1.08] tracking-[-0.03em] text-brand-plum sm:text-[1.9rem]"
          >
            What buyers say
          </h2>
        </div>
        {summary.count > 0 ? (
          <p className="text-sm text-brand-muted">
            {pluralize(summary.count, "verified review")} from delivered orders
          </p>
        ) : null}
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[320px_minmax(0,1fr)] lg:items-start">
        {summary.count > 0 ? (
          <RatingSummaryPanel
            summary={summary}
            title="This listing"
            className="lg:sticky lg:top-24"
          />
        ) : null}

        <div className="min-w-0 space-y-3.5">
          {summary.count === 0 && reviews.length === 0 ? (
            unavailable ? (
              <ReviewsEmptyNote
                title="Reviews are taking a moment"
                text="We couldn't load reviews for this listing just now. Refresh the page to try again."
              />
            ) : (
              <ReviewsEmptyNote
                title="No reviews yet"
                text="Reviews come from buyers whose paid orders were marked delivered. If you buy this item, you'll be able to share your experience here."
              />
            )
          ) : (
            <ul aria-label="Reviews for this listing" className="space-y-3.5">
              {reviews.map((review) => (
                <li key={review.id}>
                  <ReviewCard review={review} />
                </li>
              ))}
            </ul>
          )}

          {error ? (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-2xl border border-[#fecdca] bg-[#fef3f2] px-3.5 py-2.5 text-xs leading-relaxed text-[#b42318]"
            >
              <RefreshCw className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              {error}
            </p>
          ) : null}

          {hasMore ? (
            <div className="pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={loadMore}
                disabled={loadingMore}
                className="h-11 rounded-full border-brand-border bg-brand-surface px-5 text-sm font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-cream hover:text-brand-plum"
              >
                {loadingMore ? (
                  <LoaderCircle className="size-4 animate-spin" aria-hidden />
                ) : (
                  <Star className="size-4" aria-hidden />
                )}
                {loadingMore ? "Loading reviews\u2026" : `Show more reviews (${remaining})`}
              </Button>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
