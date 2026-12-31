"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Heart,
  ImageOff,
  Receipt,
  RefreshCw,
  ShoppingBag,
  TriangleAlert,
  Wallet,
} from "lucide-react";
import { DistributionChart, TrendChart } from "@/components/dashboard/charts";
import {
  DashboardStatePanel,
  OrderStatusBadge,
  PaymentStatusBadge,
  StatCard,
} from "@/components/dashboard/ui";
import { StarRating } from "@/components/reviews/star-rating";
import { Button } from "@/components/ui/button";
import {
  authFetch,
  describeApiError,
  normalizeBuyerAnalytics,
  type BuyerAnalytics,
} from "@/lib/dashboard-api";
import {
  formatCount,
  formatDateTime,
  formatOrderRef,
  formatPrice,
} from "@/lib/format";

interface InsightsState {
  key: string;
  data: BuyerAnalytics | null;
  error: string | null;
}

const STATUS_LABELS: Record<string, string> = {
  pending: "Awaiting payment",
  confirmed: "Confirmed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

/**
 * Buyer overview analytics: every figure comes from the aggregation-backed
 * `/api/analytics/buyer` endpoint (orders, spend, wishlist, reviews + trends).
 */
export function BuyerDashboardInsights() {
  const [reloadToken, setReloadToken] = useState(0);
  const [state, setState] = useState<InsightsState | null>(null);
  const requestKey = `buyer-insights#${reloadToken}`;

  useEffect(() => {
    let cancelled = false;
    authFetch<unknown>("/analytics/buyer").then((res) => {
      if (cancelled) return;
      if (!res.ok) {
        setState({
          key: requestKey,
          data: null,
          error: describeApiError(res, "We couldn't load your dashboard insights."),
        });
        return;
      }
      setState({
        key: requestKey,
        data: normalizeBuyerAnalytics(res.data),
        error: null,
      });
    });
    return () => {
      cancelled = true;
    };
  }, [requestKey]);

  const loading = state?.key !== requestKey;
  const data = state?.key === requestKey ? state.data : null;
  const error = state?.key === requestKey ? state.error : null;

  if (loading) {
    return (
      <div aria-label="Loading buyer insights" className="space-y-4">
        <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-[132px] animate-pulse rounded-[1.35rem] border border-brand-border bg-brand-surface"
            />
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="h-[340px] animate-pulse rounded-[1.5rem] border border-brand-border bg-brand-surface" />
          <div className="h-[340px] animate-pulse rounded-[1.5rem] border border-brand-border bg-brand-surface" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <DashboardStatePanel
        icon={TriangleAlert}
        tone="danger"
        title="We couldn't load your overview"
        text={error || "Something went wrong while fetching your marketplace insights."}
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
    );
  }

  const { stats } = data;
  const statusDistribution = data.orderStatus
    .filter((row) => row.count > 0)
    .map((row) => ({
      label: STATUS_LABELS[row.status] ?? row.status,
      value: row.count,
    }));

  return (
    <div className="space-y-5">
      <section aria-label="Buyer statistics" className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total orders"
          value={formatCount(stats.totalOrders)}
          hint={`${formatCount(stats.paidOrders)} paid orders`}
          icon={ShoppingBag}
          accent="plum"
        />
        <StatCard
          label="Total spent"
          value={formatPrice(stats.totalSpent)}
          hint="Paid and not refunded"
          icon={Wallet}
          accent="lime"
        />
        <StatCard
          label="Wishlist items"
          value={formatCount(stats.wishlistCount)}
          hint="Saved listings ready to revisit"
          icon={Heart}
          accent="violet"
        />
        <StatCard
          label="Reviews written"
          value={formatCount(stats.totalReviews)}
          hint="Verified purchase reviews"
          icon={BadgeCheck}
          accent="cream"
        />
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <article className="min-w-0 rounded-[1.5rem] border border-brand-border bg-brand-surface p-4 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_24px_56px_-36px_rgba(36,19,47,0.4)] sm:p-5">
          <div className="mb-2">
            <h2 className="font-display text-lg font-semibold tracking-[-0.02em] text-brand-plum">
              Spending trend
            </h2>
            <p className="mt-0.5 text-xs text-brand-muted">
              Orders placed and paid spend over the last six months.
            </p>
          </div>
          <TrendChart
            data={data.monthly}
            series={[
              { key: "orders", label: "Orders" },
              { key: "spent", label: "Spent (BDT)" },
            ]}
            ariaLabel="Buyer monthly orders and spending chart"
          />
        </article>

        <article className="min-w-0 rounded-[1.5rem] border border-brand-border bg-brand-surface p-4 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_24px_56px_-36px_rgba(36,19,47,0.4)] sm:p-5">
          <div className="mb-2">
            <h2 className="font-display text-lg font-semibold tracking-[-0.02em] text-brand-plum">
              Order status mix
            </h2>
            <p className="mt-0.5 text-xs text-brand-muted">
              Where your purchases currently stand.
            </p>
          </div>
          {statusDistribution.length === 0 ? (
            <div className="grid h-[240px] place-items-center rounded-2xl bg-brand-cream/60 px-5 text-center text-sm text-brand-muted">
              No order status data yet. Your first purchase will appear here.
            </div>
          ) : (
            <DistributionChart
              data={statusDistribution}
              seriesLabel="Orders"
              color="var(--chart-1)"
              ariaLabel="Buyer order status distribution chart"
            />
          )}
        </article>
      </section>

      <section className="grid gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <article className="min-w-0 rounded-[1.5rem] border border-brand-border bg-brand-surface p-4 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_24px_56px_-36px_rgba(36,19,47,0.4)] sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold tracking-[-0.02em] text-brand-plum">
                Recent orders
              </h2>
              <p className="mt-0.5 text-xs text-brand-muted">
                Your five most recent purchases.
              </p>
            </div>
            <Link
              href="/dashboard/user/orders"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-violet underline-offset-4 hover:underline"
            >
              All orders
              <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </div>

          {data.recentOrders.length === 0 ? (
            <div className="mt-4 rounded-2xl bg-brand-cream/60 p-5 text-sm leading-relaxed text-brand-muted">
              No orders yet. When you buy something, your latest purchases and delivery progress
              will appear here.
            </div>
          ) : (
            <ul className="mt-3 divide-y divide-brand-border">
              {data.recentOrders.map((order) => (
                <li key={order.id}>
                  <Link
                    href={`/dashboard/user/orders/${order.id}`}
                    className="group flex items-center gap-3 rounded-2xl px-1 py-3 transition-colors hover:bg-brand-cream/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
                  >
                    <span className="relative grid size-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-[#efeaf2] text-brand-muted">
                      {order.listingImage ? (
                        <Image
                          src={order.listingImage}
                          alt=""
                          fill
                          sizes="48px"
                          unoptimized
                          className="object-cover"
                        />
                      ) : (
                        <ImageOff className="size-4" aria-hidden />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-1.5">
                        <OrderStatusBadge status={order.status} />
                        <PaymentStatusBadge status={order.paymentStatus} />
                      </span>
                      <span className="mt-1 block truncate text-sm font-semibold text-brand-plum group-hover:text-brand-violet">
                        {order.listingTitle}
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-brand-muted">
                        {formatOrderRef(order.id)} {"\u00b7"} {formatDateTime(order.createdAt)}
                        {order.sellerName ? ` \u00b7 ${order.sellerName}` : ""}
                      </span>
                    </span>
                    <span className="shrink-0 font-display text-[15px] font-bold tracking-[-0.02em] text-brand-plum">
                      {formatPrice(order.amount)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </article>

        <article className="min-w-0 rounded-[1.5rem] border border-brand-border bg-brand-surface p-4 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_24px_56px_-36px_rgba(36,19,47,0.4)] sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold tracking-[-0.02em] text-brand-plum">
                Recent reviews
              </h2>
              <p className="mt-0.5 text-xs text-brand-muted">Your latest verified feedback.</p>
            </div>
            <Link
              href="/dashboard/user/reviews"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-violet underline-offset-4 hover:underline"
            >
              All reviews
              <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </div>

          {data.recentReviews.length === 0 ? (
            <div className="mt-4 rounded-2xl bg-brand-cream/60 p-5 text-sm leading-relaxed text-brand-muted">
              You haven&apos;t reviewed a purchase yet. After a paid order is delivered, share your
              experience to help other buyers.
            </div>
          ) : (
            <ul className="mt-3 space-y-3">
              {data.recentReviews.map((review) => (
                <li key={review.id} className="rounded-2xl bg-brand-cream/60 p-3.5">
                  <div className="flex items-start gap-3">
                    <span className="relative grid size-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-[#efeaf2] text-brand-muted">
                      {review.listingImage ? (
                        <Image
                          src={review.listingImage}
                          alt=""
                          fill
                          sizes="44px"
                          unoptimized
                          className="object-cover"
                        />
                      ) : (
                        <ImageOff className="size-4" aria-hidden />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-brand-plum">
                        {review.listingTitle}
                      </p>
                      <StarRating
                        value={review.rating}
                        size="sm"
                        label={`Rated ${review.rating} out of 5`}
                      />
                    </div>
                  </div>
                  <p className="mt-2 line-clamp-3 whitespace-pre-line text-[13px] leading-relaxed text-brand-plum/85">
                    {review.comment}
                  </p>
                  <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-brand-muted">
                    <Receipt className="size-3" aria-hidden />
                    {formatDateTime(review.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </article>
      </section>
    </div>
  );
}
