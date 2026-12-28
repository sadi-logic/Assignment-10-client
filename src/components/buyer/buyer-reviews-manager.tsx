"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  ImageOff,
  MessageSquareText,
  RefreshCw,
  Search,
  Star,
  TriangleAlert,
} from "lucide-react";
import { Pagination } from "@/components/dashboard/pagination";
import {
  DashboardHeader,
  DashboardStatePanel,
  StatCard,
} from "@/components/dashboard/ui";
import { StarRating } from "@/components/reviews/star-rating";
import { Button } from "@/components/ui/button";
import { authFetch, describeApiError } from "@/lib/dashboard-api";
import { formatDateTime } from "@/lib/format";
import {
  isLiveReviewListing,
  normalizeReviewListPayload,
  type ReviewListResult,
} from "@/lib/reviews";

const PAGE_LIMIT = 6;

interface ReviewsState {
  key: string;
  data: ReviewListResult | null;
  error: string | null;
}

/** Signed-in member's verified reviews loaded from `/api/reviews/mine`. */
export function BuyerReviewsManager() {
  const [page, setPage] = useState(1);
  const [reloadToken, setReloadToken] = useState(0);
  const [state, setState] = useState<ReviewsState | null>(null);
  const requestKey = `${page}#${reloadToken}`;

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({ page: String(page), limit: String(PAGE_LIMIT) });
    authFetch<unknown>(`/reviews/mine?${params.toString()}`).then((res) => {
      if (cancelled) return;
      if (!res.ok) {
        setState({
          key: requestKey,
          data: null,
          error: describeApiError(res, "We couldn't load your reviews right now."),
        });
        return;
      }
      setState({
        key: requestKey,
        data: normalizeReviewListPayload(res.data, PAGE_LIMIT),
        error: null,
      });
    });
    return () => {
      cancelled = true;
    };
  }, [page, requestKey]);

  const loading = state?.key !== requestKey;
  const data = state?.key === requestKey ? state.data : null;
  const error = state?.key === requestKey ? state.error : null;

  return (
    <div className="space-y-6">
      <DashboardHeader
        eyebrow={
          <>
            <Star className="size-3.5" aria-hidden />
            Buyer dashboard
          </>
        }
        title="My reviews"
        description="Every verified review you've left after a paid, delivered order — see your ratings and revisit the listings you reviewed."
        actions={
          <Button
            asChild
            variant="outline"
            className="h-11 rounded-full border-brand-border bg-brand-surface px-5 text-sm font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-cream hover:text-brand-plum"
          >
            <Link href="/dashboard/user/orders">
              <Search className="size-4" aria-hidden />
              My orders
            </Link>
          </Button>
        }
      />

      {loading ? (
        <div aria-label="Loading your reviews" className="space-y-4">
          <div className="grid gap-3.5 sm:grid-cols-2">
            {[0, 1].map((item) => (
              <div
                key={item}
                className="h-[132px] animate-pulse rounded-[1.35rem] border border-brand-border bg-brand-surface"
              />
            ))}
          </div>
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className="h-[148px] animate-pulse rounded-[1.4rem] border border-brand-border bg-brand-surface"
            />
          ))}
        </div>
      ) : error || !data ? (
        <DashboardStatePanel
          icon={TriangleAlert}
          tone="danger"
          title="We couldn't load your reviews"
          text={error || "Something went wrong while fetching your reviews."}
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
      ) : (
        <>
          <section aria-label="Review summary" className="grid gap-3.5 sm:grid-cols-2">
            <StatCard
              label="Average rating given"
              value={data.summary.count > 0 ? data.summary.average.toFixed(1) : "—"}
              hint={`Across ${data.summary.count} verified ${data.summary.count === 1 ? "review" : "reviews"}`}
              icon={Star}
              accent="lime"
            />
            <StatCard
              label="Reviews published"
              value={data.summary.count}
              hint="Visible on listing and shop pages"
              icon={BadgeCheck}
              accent="plum"
            />
          </section>

          {data.reviews.length === 0 ? (
            <DashboardStatePanel
              icon={MessageSquareText}
              title="No reviews yet"
              text="Once a paid order is marked as delivered, you can leave a verified review from the order details page. Your reviews will be collected here."
            >
              <Button
                asChild
                className="group h-11 rounded-full bg-brand-plum px-5 text-sm font-semibold text-brand-cream hover:bg-brand-plum/90"
              >
                <Link href="/dashboard/user/orders">
                  Go to my orders
                  <ArrowRight
                    className="size-4 transition-transform duration-300 group-hover:translate-x-0.5"
                    aria-hidden
                  />
                </Link>
              </Button>
            </DashboardStatePanel>
          ) : (
            <>
              <ul aria-label="Your reviews" className="space-y-3.5">
                {data.reviews.map((review) => {
                  const listing = review.listing;
                  const live = isLiveReviewListing(listing);
                  return (
                    <li
                      key={review.id}
                      className="rounded-[1.4rem] border border-brand-border bg-brand-surface p-3.5 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_20px_44px_-34px_rgba(36,19,47,0.4)] sm:p-4"
                    >
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                        <div className="relative h-32 w-full shrink-0 overflow-hidden rounded-[1.05rem] bg-[#efeaf2] sm:h-[88px] sm:w-[108px]">
                          {listing?.image ? (
                            <Image
                              src={listing.image}
                              alt=""
                              fill
                              sizes="(min-width: 640px) 108px, 100vw"
                              unoptimized
                              className="object-cover"
                            />
                          ) : (
                            <div className="grid size-full place-items-center text-brand-muted">
                              <ImageOff className="size-6" aria-hidden />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <StarRating
                              value={review.rating}
                              size="sm"
                              label={`You rated this order ${review.rating} out of 5 stars`}
                            />
                            <span className="inline-flex items-center gap-1 rounded-full bg-brand-lime/55 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-brand-plum">
                              <BadgeCheck className="size-3" aria-hidden />
                              Verified purchase
                            </span>
                            <span className="text-xs text-brand-muted">
                              {formatDateTime(review.createdAt)}
                            </span>
                          </div>
                          <h2 className="mt-2 font-display text-[1.08rem] font-semibold leading-snug tracking-[-0.015em] text-brand-plum">
                            {listing?.title || "Bechedaw listing"}
                          </h2>
                          <p className="mt-2 whitespace-pre-line break-words text-[13px] leading-relaxed text-brand-plum/85">
                            {review.comment}
                          </p>
                          {live && listing ? (
                            <Link
                              href={`/listings/${listing.id}`}
                              className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-brand-violet underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
                            >
                              View listing
                              <ArrowRight className="size-3.5" aria-hidden />
                            </Link>
                          ) : (
                            <p className="mt-2.5 text-xs text-brand-muted">
                              This listing is no longer publicly available.
                            </p>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
              <Pagination
                page={data.pagination.page}
                totalPages={data.pagination.totalPages}
                total={data.pagination.total}
                limit={data.pagination.limit}
                shown={data.reviews.length}
                onPage={setPage}
                noun="reviews"
              />
            </>
          )}
        </>
      )}
    </div>
  );
}
