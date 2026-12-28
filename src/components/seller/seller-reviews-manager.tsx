"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  RefreshCw,
  Star,
  ThumbsUp,
  TriangleAlert,
} from "lucide-react";
import { Pagination } from "@/components/dashboard/pagination";
import {
  DashboardHeader,
  DashboardStatePanel,
  StatCard,
} from "@/components/dashboard/ui";
import { RatingSummaryPanel, ReviewCard } from "@/components/reviews/review-parts";
import { Button } from "@/components/ui/button";
import { authFetch, describeApiError } from "@/lib/dashboard-api";
import { formatCount } from "@/lib/format";
import { normalizeReviewListPayload, type ReviewListResult } from "@/lib/reviews";

const PAGE_LIMIT = 6;

const PRIMARY =
  "h-11 rounded-full bg-brand-plum px-5 text-sm font-semibold text-brand-cream hover:bg-brand-plum/90";
const OUTLINE =
  "h-11 rounded-full border-brand-border bg-brand-surface px-5 text-sm font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-cream hover:text-brand-plum";

interface ReviewsState {
  key: string;
  data: ReviewListResult | null;
  error: string | null;
}

/**
 * Seller reviews inbox backed by `/api/seller/reviews`: overall rating
 * breakdown, verified buyer feedback with the reviewed item, and paging.
 */
export function SellerReviewsManager({ sellerId }: { sellerId: string }) {
  const [page, setPage] = useState(1);
  const [reloadToken, setReloadToken] = useState(0);
  const [result, setResult] = useState<ReviewsState | null>(null);

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("limit", String(PAGE_LIMIT));
    return params.toString();
  }, [page]);

  const requestKey = `${queryString}#${reloadToken}`;

  useEffect(() => {
    let cancelled = false;
    authFetch<unknown>(`/seller/reviews?${queryString}`).then((res) => {
      if (cancelled) return;
      if (!res.ok) {
        setResult({
          key: requestKey,
          data: null,
          error:
            res.status === 403
              ? "Review insights are only available to approved seller accounts."
              : describeApiError(res, "We couldn't load your reviews right now."),
        });
        return;
      }
      const next = normalizeReviewListPayload(res.data, PAGE_LIMIT);
      const lastPage = next.pagination.totalPages;
      if (lastPage > 0 && page > lastPage) {
        // Requested page is past the end (e.g. after a refresh) - load the last valid page.
        setPage(lastPage);
        return;
      }
      setResult({ key: requestKey, data: next, error: null });
    });
    return () => {
      cancelled = true;
    };
  }, [page, queryString, requestKey]);

  const loading = result?.key !== requestKey;
  const data = result?.key === requestKey ? result.data : null;
  const error = result?.key === requestKey ? result.error : null;
  const summary = result?.data?.summary ?? null;

  const retry = () => setReloadToken((token) => token + 1);

  const lowRatings = summary ? summary.distribution["1"] + summary.distribution["2"] : 0;

  return (
    <div className="space-y-6">
      <DashboardHeader
        eyebrow={
          <>
            <Star className="size-3.5" aria-hidden />
            Seller dashboard
          </>
        }
        title="Reviews"
        description="Verified feedback from buyers whose paid orders you marked delivered. Reviews appear on your public shop page and on the listing they mention."
        actions={
          <Button asChild variant="outline" className={OUTLINE}>
            <Link href={`/sellers/${sellerId}`}>
              View public shop
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </Button>
        }
      />

      {/* Rating snapshot */}
      <section aria-label="Review summary" className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Average rating"
          value={summary && summary.count > 0 ? summary.average.toFixed(1) : "\u2014"}
          hint="Out of 5, from verified buyers only"
          icon={Star}
          accent="plum"
        />
        <StatCard
          label="Verified reviews"
          value={summary ? formatCount(summary.count) : "\u2014"}
          hint="One review per delivered, paid order"
          icon={BadgeCheck}
          accent="lime"
        />
        <StatCard
          label="5-star reviews"
          value={summary ? formatCount(summary.distribution["5"]) : "\u2014"}
          hint="Buyers who rated their purchase top marks"
          icon={ThumbsUp}
          accent="violet"
        />
        <StatCard
          label={"1\u20132 star reviews"}
          value={summary ? formatCount(lowRatings) : "\u2014"}
          hint="Read the feedback to see what to improve"
          icon={TriangleAlert}
          accent="cream"
        />
      </section>

      {loading ? (
        <ReviewsSkeleton />
      ) : error || !data ? (
        <DashboardStatePanel
          icon={TriangleAlert}
          tone="danger"
          title="We couldn't load your reviews"
          text={error || "Something went wrong while fetching your reviews."}
        >
          <Button type="button" onClick={retry} className={PRIMARY}>
            <RefreshCw className="size-4" aria-hidden />
            Try again
          </Button>
        </DashboardStatePanel>
      ) : data.summary.count === 0 ? (
        <DashboardStatePanel
          icon={Star}
          title="No reviews yet"
          text="When a buyer leaves a review for one of your delivered orders, it will show up here with their rating, comment and the item they bought. Clear handover notes and prompt delivery go a long way."
        >
          <Button asChild className={PRIMARY}>
            <Link href="/dashboard/seller/orders">
              View my orders
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </Button>
        </DashboardStatePanel>
      ) : (
        <>
          <div className="grid gap-5 lg:grid-cols-[320px_minmax(0,1fr)] lg:items-start">
            <RatingSummaryPanel
              summary={data.summary}
              title="Overall rating"
              className="lg:sticky lg:top-24"
            />

            <div className="min-w-0">
              {data.reviews.length === 0 ? (
                <DashboardStatePanel
                  icon={Star}
                  title="No reviews on this page"
                  text="This page is past the last review. Jump back to the first page to see your latest feedback."
                >
                  <Button type="button" onClick={() => setPage(1)} className={PRIMARY}>
                    Back to first page
                  </Button>
                </DashboardStatePanel>
              ) : (
                <ul aria-label="Your reviews" className="space-y-3.5">
                  {data.reviews.map((review) => (
                    <li key={review.id}>
                      <ReviewCard review={review} showListing />
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-4">
                <Pagination
                  page={data.pagination.page}
                  totalPages={data.pagination.totalPages}
                  total={data.pagination.total}
                  limit={data.pagination.limit}
                  shown={data.reviews.length}
                  onPage={(next) => setPage(next)}
                  noun="reviews"
                />
              </div>

              <p className="mt-3 px-1 text-xs leading-relaxed text-brand-muted">
                Reviews come from buyers whose paid orders you marked delivered, and they
                can&apos;t be edited or removed. Reply-worthy feedback? Check the order in{" "}
                <Link
                  href="/dashboard/seller/orders"
                  className="font-semibold text-brand-violet underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
                >
                  My orders
                </Link>
                .
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function ReviewsSkeleton() {
  return (
    <div aria-label="Loading your reviews" className="grid gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
      <div className="h-[220px] animate-pulse rounded-[1.5rem] border border-brand-border bg-brand-surface" />
      <div className="space-y-3.5">
        {[0, 1, 2].map((item) => (
          <div
            key={item}
            className="h-[148px] animate-pulse rounded-[1.4rem] border border-brand-border bg-brand-surface"
          />
        ))}
      </div>
    </div>
  );
}
