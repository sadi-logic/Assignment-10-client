"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  CreditCard,
  ImageOff,
  Package,
  Receipt,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Store,
  TrendingUp,
  TriangleAlert,
  Users,
  Wallet,
} from "lucide-react";
import { DistributionChart, TrendChart } from "@/components/dashboard/charts";
import {
  DashboardHeader,
  DashboardStatePanel,
  OrderStatusBadge,
  PaymentStatusBadge,
  StatCard,
  StatusBadge,
  getInitials,
} from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import {
  authFetch,
  describeApiError,
  normalizeAdminAnalytics,
  normalizeAdminListingsPayload,
  normalizeAdminSellersPayload,
  type AdminAnalytics,
  type AdminListingsResult,
  type AdminSellersResult,
  type StatusCount,
} from "@/lib/dashboard-api";
import { formatCount, formatDateTime, formatOrderRef, formatPrice } from "@/lib/format";
import { STAGGER, staggerContainer, staggerItem } from "@/lib/motion";

interface OverviewData {
  analytics: AdminAnalytics;
  pendingListings: AdminListingsResult;
  pendingSellers: AdminSellersResult;
}

interface OverviewState {
  key: string;
  data: OverviewData | null;
  error: string | null;
}

const PRIMARY =
  "group h-11 rounded-full bg-brand-plum px-5 text-sm font-semibold text-brand-cream hover:bg-brand-plum/90";
const OUTLINE =
  "h-11 rounded-full border-brand-border bg-brand-surface px-5 text-sm font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-cream hover:text-brand-plum";

const CARD =
  "min-w-0 rounded-[1.5rem] border border-brand-border bg-brand-surface shadow-[0_1px_2px_rgba(36,19,47,0.04),0_24px_56px_-36px_rgba(36,19,47,0.4)]";

const LISTING_STATUS_LABELS: Record<string, string> = {
  approved: "Live",
  active: "Live",
  pending: "Pending review",
  sold: "Sold",
  rejected: "Rejected",
  removed: "Removed",
};

const ORDER_STATUS_LABELS: Record<string, string> = {
  pending: "Awaiting payment",
  confirmed: "Confirmed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

const PAYMENT_STATUS_LABELS: Record<string, string> = {
  paid: "Paid",
  pending: "Pending",
  failed: "Failed",
  refunded: "Refunded",
};

function plural(count: number, singular: string, pluralForm = `${singular}s`): string {
  return `${formatCount(count)} ${count === 1 ? singular : pluralForm}`;
}

/** Merge duplicate statuses (e.g. approved + active both mean "Live"). */
function mergeStatuses(
  rows: StatusCount[],
  labels: Record<string, string>
): { label: string; value: number }[] {
  const merged = new Map<string, number>();
  for (const row of rows) {
    const label = labels[row.status] ?? row.status;
    merged.set(label, (merged.get(label) ?? 0) + row.count);
  }
  return Array.from(merged.entries())
    .filter(([, value]) => value > 0)
    .map(([label, value]) => ({ label, value }));
}

export function AdminOverview({ name }: { name: string }) {
  const [reloadToken, setReloadToken] = useState(0);
  const [state, setState] = useState<OverviewState | null>(null);
  const requestKey = `admin-overview#${reloadToken}`;
  const firstName = name.trim().split(/\s+/)[0] ?? "";

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      authFetch<unknown>("/analytics/admin"),
      authFetch<unknown>("/admin/listings?status=pending&limit=5&sort=newest"),
      authFetch<unknown>("/admin/sellers?status=pending&limit=5"),
    ]).then(([analyticsRes, listingsRes, sellersRes]) => {
      if (cancelled) return;

      const failed = [analyticsRes, listingsRes, sellersRes].find((res) => !res.ok);
      if (failed) {
        setState({
          key: requestKey,
          data: null,
          error:
            failed.status === 403
              ? "Admin access is required to view the marketplace overview."
              : describeApiError(failed, "We couldn't load the admin overview right now."),
        });
        return;
      }

      setState({
        key: requestKey,
        data: {
          analytics: normalizeAdminAnalytics(analyticsRes.data),
          pendingListings: normalizeAdminListingsPayload(listingsRes.data),
          pendingSellers: normalizeAdminSellersPayload(sellersRes.data),
        },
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
  const retry = () => setReloadToken((token) => token + 1);

  return (
    <div className="space-y-6">
      <DashboardHeader
        eyebrow={
          <>
            <ShieldCheck className="size-3.5" aria-hidden />
            Admin console
          </>
        }
        title={firstName ? `Marketplace overview, ${firstName}` : "Marketplace overview"}
        description="Keep the community trusted — review seller applications, moderate new listings and watch the marketplace at a glance."
        actions={
          <>
            <Button asChild variant="outline" className={OUTLINE}>
              <Link href="/dashboard/admin/sellers?status=pending">Review sellers</Link>
            </Button>
            <Button asChild className={PRIMARY}>
              <Link href="/dashboard/admin/listings?status=pending">
                Moderate listings
                <ArrowRight
                  className="size-4 transition-transform duration-300 group-hover:translate-x-0.5"
                  aria-hidden
                />
              </Link>
            </Button>
          </>
        }
      />

      {loading ? (
        <OverviewSkeleton />
      ) : error || !data ? (
        <DashboardStatePanel
          icon={TriangleAlert}
          tone="danger"
          title="We couldn't load the admin overview"
          text={error || "Something went wrong while fetching the marketplace stats."}
        >
          <Button type="button" onClick={retry} className={PRIMARY}>
            <RefreshCw className="size-4" aria-hidden />
            Try again
          </Button>
        </DashboardStatePanel>
      ) : (
        <AdminOverviewBody data={data} />
      )}
    </div>
  );
}

function AdminOverviewBody({ data }: { data: OverviewData }) {
  const { analytics, pendingListings, pendingSellers } = data;
  const { stats } = analytics;

  const listingDistribution = mergeStatuses(analytics.listingStatus, LISTING_STATUS_LABELS);
  const orderDistribution = mergeStatuses(analytics.orderStatus, ORDER_STATUS_LABELS);
  const categoryData = analytics.popularCategories
    .filter((row) => row.listings > 0)
    .map((row) => ({ label: row.name, value: row.listings }));
  const paymentData = analytics.paymentStatus
    .filter((row) => row.count > 0)
    .map((row) => ({
      label: PAYMENT_STATUS_LABELS[row.status] ?? row.status,
      value: row.count,
    }));

  return (
    <div className="space-y-5">
      {/* Headline stats */}
      <motion.div
        variants={staggerContainer(STAGGER.tight)}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4"
      >
        <motion.div variants={staggerItem}>
          <StatCard
            label="Members"
            value={formatCount(stats.users.total)}
            hint={`${formatCount(stats.users.buyers)} buyers · ${formatCount(
              stats.users.sellers
            )} sellers · ${formatCount(stats.users.admins)} admin${
              stats.users.admins === 1 ? "" : "s"
            }`}
            icon={Users}
            accent="cream"
          />
        </motion.div>
        <motion.div variants={staggerItem}>
          <StatCard
            label="Total revenue"
            value={formatPrice(stats.orders.revenue)}
            hint={`${formatCount(stats.orders.paidOrders)} paid ${
              stats.orders.paidOrders === 1 ? "order" : "orders"
            }, refunds excluded`}
            icon={Wallet}
            accent="lime"
          />
        </motion.div>
        <motion.div variants={staggerItem}>
          <StatCard
            label="Total orders"
            value={formatCount(stats.orders.total)}
            hint={`${formatCount(stats.orders.delivered)} delivered · ${formatCount(
              stats.orders.confirmed + stats.orders.shipped
            )} in fulfilment`}
            icon={ShoppingBag}
            accent="plum"
          />
        </motion.div>
        <motion.div variants={staggerItem}>
          <StatCard
            label="Pending seller applications"
            value={formatCount(stats.pendingSellerApplications)}
            hint={`${formatCount(stats.users.sellersApproved)} approved · ${formatCount(
              stats.users.sellersRejected
            )} rejected · ${formatCount(stats.users.banned)} banned`}
            icon={Store}
            accent="violet"
          />
        </motion.div>
      </motion.div>

      {/* Trend charts */}
      <section className="grid gap-4 xl:grid-cols-3">
        <article className={`${CARD} p-4 sm:p-5`}>
          <div className="mb-2">
            <h2 className="font-display text-lg font-semibold tracking-[-0.02em] text-brand-plum">
              Monthly revenue trend
            </h2>
            <p className="mt-0.5 text-xs text-brand-muted">
              Paid order value, refunds excluded, last six months.
            </p>
          </div>
          <TrendChart
            data={analytics.monthlyRevenue}
            series={[{ key: "revenue", label: "Revenue (BDT)" }]}
            ariaLabel="Platform monthly revenue chart"
          />
        </article>

        <article className={`${CARD} p-4 sm:p-5`}>
          <div className="mb-2">
            <h2 className="font-display text-lg font-semibold tracking-[-0.02em] text-brand-plum">
              Monthly order trend
            </h2>
            <p className="mt-0.5 text-xs text-brand-muted">
              Orders placed and paid orders across the platform.
            </p>
          </div>
          <TrendChart
            data={analytics.monthlyOrders}
            series={[
              { key: "orders", label: "Orders" },
              { key: "paidOrders", label: "Paid orders" },
            ]}
            variant="bar"
            ariaLabel="Platform monthly orders chart"
          />
        </article>

        <article className={`${CARD} p-4 sm:p-5`}>
          <div className="mb-2">
            <h2 className="font-display text-lg font-semibold tracking-[-0.02em] text-brand-plum">
              Listings submitted per month
            </h2>
            <p className="mt-0.5 text-xs text-brand-muted">
              New listings created on Bechedaw each month.
            </p>
          </div>
          <TrendChart
            data={analytics.monthlyListings}
            series={[{ key: "count", label: "Listings" }]}
            variant="bar"
            ariaLabel="Monthly listings submitted chart"
          />
        </article>
      </section>

      {/* Distributions */}
      <section className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <article className={`${CARD} p-4 sm:p-5`}>
          <div className="mb-2">
            <h2 className="font-display text-lg font-semibold tracking-[-0.02em] text-brand-plum">
              Listing status distribution
            </h2>
            <p className="mt-0.5 text-xs text-brand-muted">
              Where every listing on the marketplace stands.
            </p>
          </div>
          {listingDistribution.length === 0 ? (
            <ChartEmpty text="No listings yet. Status insights will appear here." />
          ) : (
            <DistributionChart
              data={listingDistribution}
              seriesLabel="Listings"
              color="var(--chart-1)"
              ariaLabel="Listing status distribution chart"
            />
          )}
        </article>

        <article className={`${CARD} p-4 sm:p-5`}>
          <div className="mb-2">
            <h2 className="font-display text-lg font-semibold tracking-[-0.02em] text-brand-plum">
              Order status distribution
            </h2>
            <p className="mt-0.5 text-xs text-brand-muted">
              Fulfilment progress across all marketplace orders.
            </p>
          </div>
          {orderDistribution.length === 0 ? (
            <ChartEmpty text="No orders yet. Order progress will appear here." />
          ) : (
            <DistributionChart
              data={orderDistribution}
              seriesLabel="Orders"
              color="var(--chart-2)"
              ariaLabel="Order status distribution chart"
            />
          )}
        </article>

        <article className={`${CARD} p-4 sm:p-5 lg:col-span-2 xl:col-span-1`}>
          <div className="mb-2">
            <h2 className="font-display text-lg font-semibold tracking-[-0.02em] text-brand-plum">
              Popular categories
            </h2>
            <p className="mt-0.5 text-xs text-brand-muted">
              Categories ranked by number of listings.
            </p>
          </div>
          {categoryData.length === 0 ? (
            <ChartEmpty text="No categorised listings yet." />
          ) : (
            <DistributionChart
              data={categoryData}
              seriesLabel="Listings"
              color="var(--chart-3)"
              ariaLabel="Popular categories chart"
            />
          )}
        </article>
      </section>

      {/* Seller applications + top sellers */}
      <section className="grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <article className={`${CARD} p-4 sm:p-5`}>
          <div className="mb-2 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold tracking-[-0.02em] text-brand-plum">
                Seller application trends
              </h2>
              <p className="mt-0.5 text-xs text-brand-muted">
                {plural(analytics.sellerApplications.total, "application")} in total:{" "}
                {formatCount(analytics.sellerApplications.pending)} pending ·{" "}
                {formatCount(analytics.sellerApplications.approved)} approved ·{" "}
                {formatCount(analytics.sellerApplications.rejected)} rejected.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-cream px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-brand-violet">
              <TrendingUp className="size-3" aria-hidden />
              Approvals
            </span>
          </div>
          <TrendChart
            data={analytics.sellerApplications.monthly}
            series={[
              { key: "submitted", label: "Submitted" },
              { key: "approved", label: "Approved" },
              { key: "rejected", label: "Rejected" },
            ]}
            variant="bar"
            heightClassName="h-[260px]"
            ariaLabel="Seller application approval trends chart"
          />
        </article>

        <article className={`${CARD} p-4 sm:p-5`}>
          <div className="mb-3 flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold tracking-[-0.02em] text-brand-plum">
                Top sellers
              </h2>
              <p className="mt-0.5 text-xs text-brand-muted">
                Ranked by paid sales revenue on Bechedaw.
              </p>
            </div>
            <Button asChild variant="outline" className={`${OUTLINE} h-9 px-3.5 text-xs`}>
              <Link href="/dashboard/admin/sellers">All sellers</Link>
            </Button>
          </div>
          {analytics.topSellers.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-brand-border bg-brand-cream/50 p-5 text-center text-sm leading-relaxed text-brand-muted">
              No seller revenue yet. Once buyers pay for listings, the top shops will be ranked
              here.
            </div>
          ) : (
            <ol className="space-y-2">
              {analytics.topSellers.slice(0, 6).map((seller, index) => (
                <li
                  key={`${seller.sellerId}-${index}`}
                  className="flex items-center gap-3 rounded-2xl bg-brand-cream/60 px-3 py-2.5"
                >
                  <span
                    className="grid size-7 shrink-0 place-items-center rounded-full bg-brand-plum font-mono text-[11px] font-semibold text-brand-lime"
                    aria-hidden
                  >
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-brand-plum">
                      {seller.businessName || seller.name}
                    </p>
                    <p className="truncate text-xs text-brand-muted">
                      {seller.businessName && seller.name !== seller.businessName ? `${seller.name} · ` : ""}
                      {plural(seller.sales, "paid sale")}
                    </p>
                  </div>
                  <span className="shrink-0 font-display text-sm font-bold tracking-[-0.02em] text-brand-plum">
                    {formatPrice(seller.revenue)}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </article>
      </section>

      {/* Payment status + pending queues */}
      <section className={CARD}>
        <div className="grid gap-0 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.4fr)_minmax(0,1.4fr)] lg:divide-x lg:divide-brand-border">
          {/* Payments */}
          <div className="p-5">
            <div className="flex items-center gap-2.5">
              <span
                className="grid size-9 place-items-center rounded-xl bg-brand-cream text-brand-violet"
                aria-hidden
              >
                <CreditCard className="size-[18px]" />
              </span>
              <h2 className="font-display text-lg font-semibold tracking-[-0.02em] text-brand-plum">
                Payments
              </h2>
            </div>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-brand-muted">Payment records</dt>
                <dd className="font-semibold text-brand-plum">
                  {formatCount(stats.payments.total)}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-brand-muted">Paid transactions</dt>
                <dd className="font-semibold text-brand-plum">
                  {formatCount(stats.payments.paidCount)}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-brand-muted">Paid volume</dt>
                <dd className="font-semibold text-brand-plum">
                  {formatPrice(stats.payments.paidVolume)}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-brand-muted">Refunded orders</dt>
                <dd className="font-semibold text-brand-plum">
                  {formatCount(stats.orders.refunded)}
                </dd>
              </div>
            </dl>
            {paymentData.length > 0 ? (
              <div className="mt-4 flex flex-wrap gap-1.5">
                {paymentData.map((item) => (
                  <span
                    key={item.label}
                    className="rounded-full bg-brand-cream px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-brand-muted"
                  >
                    {item.label}: {formatCount(item.value)}
                  </span>
                ))}
              </div>
            ) : null}
            <Button asChild variant="outline" className={`${OUTLINE} mt-5 h-9 px-3.5 text-xs`}>
              <Link href="/dashboard/admin/transactions">
                View transactions
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </Button>
          </div>

          {/* Seller applications queue */}
          <div className="border-t border-brand-border p-5 lg:border-t-0">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span
                  className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-cream text-brand-violet"
                  aria-hidden
                >
                  <Store className="size-[18px]" />
                </span>
                <div>
                  <h2 className="font-display text-lg font-semibold tracking-[-0.02em] text-brand-plum">
                    Seller applications
                  </h2>
                  <p className="mt-0.5 text-xs text-brand-muted">
                    New shops need your review before they can list.
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded-full bg-brand-violet/10 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-brand-violet">
                {formatCount(pendingSellers.pagination.total)} pending
              </span>
            </div>

            {pendingSellers.sellers.length === 0 ? (
              <div className="mt-4 flex flex-col items-center gap-1.5 rounded-2xl bg-brand-cream/50 px-4 py-7 text-center">
                <span
                  className="grid size-10 place-items-center rounded-2xl bg-brand-lime/55 text-brand-plum"
                  aria-hidden
                >
                  <CheckCircle2 className="size-5" />
                </span>
                <h3 className="font-display text-[16px] font-semibold tracking-[-0.015em] text-brand-plum">
                  Queue is clear
                </h3>
                <p className="max-w-xs text-xs leading-relaxed text-brand-muted">
                  No seller applications are waiting. New applicants will show up here.
                </p>
              </div>
            ) : (
              <ul className="mt-3 divide-y divide-brand-border/70">
                {pendingSellers.sellers.map((seller) => (
                  <li key={seller.id}>
                    <Link
                      href="/dashboard/admin/sellers?status=pending"
                      className="group flex items-center gap-3 rounded-2xl px-2 py-2.5 transition-colors hover:bg-brand-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
                    >
                      <span
                        className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-full bg-brand-violet/10 font-display text-xs font-semibold text-brand-violet"
                        aria-hidden
                      >
                        {seller.profileImage ? (
                          <Image
                            src={seller.profileImage}
                            alt=""
                            width={36}
                            height={36}
                            unoptimized
                            className="size-full object-cover"
                          />
                        ) : (
                          getInitials(seller.name)
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="truncate text-sm font-semibold text-brand-plum">
                            {seller.name}
                          </span>
                          <StatusBadge status="pending" />
                        </span>
                        <span className="mt-0.5 block truncate text-xs text-brand-muted">
                          {seller.businessName || seller.application?.businessName || "Unnamed shop"}
                          {seller.email ? ` · ${seller.email}` : ""}
                        </span>
                      </span>
                      <ArrowUpRight
                        className="size-4 shrink-0 text-brand-muted transition-colors group-hover:text-brand-violet"
                        aria-hidden
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            )}

            <Link
              href="/dashboard/admin/sellers?status=pending"
              className="group mt-3 inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand-violet underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
            >
              Open the seller review queue
              <ArrowRight
                className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5"
                aria-hidden
              />
            </Link>
          </div>

          {/* Listing moderation queue */}
          <div className="border-t border-brand-border p-5 lg:border-t-0">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span
                  className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-lime/55 text-brand-plum"
                  aria-hidden
                >
                  <Package className="size-[18px]" />
                </span>
                <div>
                  <h2 className="font-display text-lg font-semibold tracking-[-0.02em] text-brand-plum">
                    Listings waiting for review
                  </h2>
                  <p className="mt-0.5 text-xs text-brand-muted">
                    New and edited listings stay hidden until you approve them.
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded-full bg-brand-lime/55 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-brand-plum">
                {formatCount(pendingListings.pagination.total)} pending
              </span>
            </div>

            {pendingListings.listings.length === 0 ? (
              <div className="mt-4 flex flex-col items-center gap-1.5 rounded-2xl bg-brand-cream/50 px-4 py-7 text-center">
                <span
                  className="grid size-10 place-items-center rounded-2xl bg-brand-lime/55 text-brand-plum"
                  aria-hidden
                >
                  <CheckCircle2 className="size-5" />
                </span>
                <h3 className="font-display text-[16px] font-semibold tracking-[-0.015em] text-brand-plum">
                  Nothing to moderate
                </h3>
                <p className="max-w-xs text-xs leading-relaxed text-brand-muted">
                  Every listing has been reviewed. New submissions will land here for a check.
                </p>
              </div>
            ) : (
              <ul className="mt-3 divide-y divide-brand-border/70">
                {pendingListings.listings.map((listing) => (
                  <li key={listing.id}>
                    <Link
                      href="/dashboard/admin/listings?status=pending"
                      className="group flex items-center gap-3 rounded-2xl px-2 py-2.5 transition-colors hover:bg-brand-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
                    >
                      <span
                        className="relative grid size-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-[#efeaf2] text-brand-muted"
                        aria-hidden
                      >
                        {listing.images[0] ? (
                          <Image
                            src={listing.images[0]}
                            alt=""
                            fill
                            sizes="44px"
                            unoptimized
                            className="object-cover"
                          />
                        ) : (
                          <ImageOff className="size-4" />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-brand-plum">
                          {listing.title}
                        </span>
                        <span className="mt-0.5 block truncate text-xs text-brand-muted">
                          <span className="font-semibold text-brand-plum">
                            {formatPrice(listing.price)}
                          </span>
                          {listing.categoryName ? ` · ${listing.categoryName}` : ""}
                          {listing.sellerName ? ` · ${listing.sellerName}` : ""}
                        </span>
                      </span>
                      <ArrowUpRight
                        className="size-4 shrink-0 text-brand-muted transition-colors group-hover:text-brand-violet"
                        aria-hidden
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            )}

            <Link
              href="/dashboard/admin/listings?status=pending"
              className="group mt-3 inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand-violet underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
            >
              Open the moderation queue
              <ArrowRight
                className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5"
                aria-hidden
              />
            </Link>
          </div>
        </div>
      </section>

      {/* Recent orders */}
      <section className={`${CARD} p-4 sm:p-5`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span
              className="grid size-10 shrink-0 place-items-center rounded-2xl bg-brand-plum text-brand-lime"
              aria-hidden
            >
              <Receipt className="size-[18px]" />
            </span>
            <div>
              <h2 className="font-display text-lg font-semibold tracking-[-0.02em] text-brand-plum">
                Recent orders
              </h2>
              <p className="mt-0.5 text-xs text-brand-muted">
                The latest purchases across the marketplace.
              </p>
            </div>
          </div>
          <Button asChild variant="outline" className={`${OUTLINE} h-10 px-4 text-[13px]`}>
            <Link href="/dashboard/admin/orders">
              View all orders
              <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </Button>
        </div>

        {analytics.recentOrders.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-brand-border bg-brand-cream/50 p-6 text-center text-sm leading-relaxed text-brand-muted">
            No orders yet. When buyers check out with Stripe, recent orders and their payment
            status will appear here.
          </div>
        ) : (
          <ul className="mt-3 divide-y divide-brand-border">
            {analytics.recentOrders.map((order) => (
              <li
                key={order.id}
                className="flex flex-col gap-3 py-3.5 first:pt-2 last:pb-1 sm:flex-row sm:items-center"
              >
                <div className="relative h-16 w-full shrink-0 overflow-hidden rounded-[1rem] bg-[#efeaf2] sm:size-[56px]">
                  {order.listingImage ? (
                    <Image
                      src={order.listingImage}
                      alt=""
                      fill
                      sizes="56px"
                      unoptimized
                      className="object-cover"
                    />
                  ) : (
                    <div className="grid size-full place-items-center text-brand-muted">
                      <ImageOff className="size-4" aria-hidden />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <OrderStatusBadge status={order.status} />
                    <PaymentStatusBadge status={order.paymentStatus} />
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-brand-muted">
                      {formatOrderRef(order.id)}
                    </span>
                  </div>
                  <p className="mt-1.5 truncate text-sm font-semibold text-brand-plum">
                    {order.listingTitle}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-brand-muted">
                    {order.buyerName} bought from {order.sellerName} · {formatDateTime(order.createdAt)}
                  </p>
                </div>
                <span className="shrink-0 font-display text-[1.05rem] font-bold tracking-[-0.02em] text-brand-plum">
                  {formatPrice(order.amount)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="px-1 text-xs text-brand-muted">
        All figures are computed live from the marketplace database with MongoDB aggregation
        pipelines — refresh the page to pull the latest numbers.
      </p>
    </div>
  );
}

function ChartEmpty({ text }: { text: string }) {
  return (
    <div className="grid h-[240px] place-items-center rounded-2xl bg-brand-cream/60 px-5 text-center text-sm text-brand-muted">
      {text}
    </div>
  );
}

function OverviewSkeleton() {
  return (
    <div aria-label="Loading admin overview" className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-[124px] animate-pulse rounded-[1.35rem] border border-brand-border bg-brand-surface"
          />
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <div
            key={item}
            className="h-[340px] animate-pulse rounded-[1.5rem] border border-brand-border bg-brand-surface"
          />
        ))}
      </div>
      <div className="h-[300px] animate-pulse rounded-[1.5rem] border border-brand-border bg-brand-surface" />
      <div className="h-[360px] animate-pulse rounded-[1.5rem] border border-brand-border bg-brand-surface" />
    </div>
  );
}
