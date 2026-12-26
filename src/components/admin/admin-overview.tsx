"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  ImageOff,
  Package,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Store,
  TriangleAlert,
  Users,
} from "lucide-react";
import {
  DashboardHeader,
  DashboardStatePanel,
  StatCard,
  StatusBadge,
  getInitials,
} from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import {
  authFetch,
  describeApiError,
  normalizeAdminListingsPayload,
  normalizeAdminSellersPayload,
  normalizeAdminStats,
  type AdminListingsResult,
  type AdminSellersResult,
  type AdminStats,
} from "@/lib/dashboard-api";
import { formatCount, formatListingDate, formatPrice } from "@/lib/format";
import { STAGGER, staggerContainer, staggerItem } from "@/lib/motion";

interface OverviewData {
  stats: AdminStats;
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
  "rounded-[1.5rem] border border-brand-border bg-brand-surface shadow-[0_1px_2px_rgba(36,19,47,0.04),0_24px_56px_-36px_rgba(36,19,47,0.4)]";

function plural(count: number, singular: string, pluralForm = `${singular}s`): string {
  return `${formatCount(count)} ${count === 1 ? singular : pluralForm}`;
}

export function AdminOverview({ name }: { name: string }) {
  const [reloadToken, setReloadToken] = useState(0);
  const [state, setState] = useState<OverviewState | null>(null);
  const requestKey = `admin-overview#${reloadToken}`;
  const firstName = name.trim().split(/\s+/)[0] ?? "";

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      authFetch<unknown>("/admin/stats"),
      authFetch<unknown>("/admin/listings?status=pending&limit=5&sort=newest"),
      authFetch<unknown>("/admin/sellers?status=pending&limit=5"),
    ]).then(([statsRes, listingsRes, sellersRes]) => {
      if (cancelled) return;

      const failed = [statsRes, listingsRes, sellersRes].find((res) => !res.ok);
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

      const stats = normalizeAdminStats(statsRes.data);
      if (!stats) {
        setState({
          key: requestKey,
          data: null,
          error: "We couldn't read the marketplace stats. Please try again.",
        });
        return;
      }

      setState({
        key: requestKey,
        data: {
          stats,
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
        <>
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
                value={formatCount(data.stats.users.total)}
                hint={`${formatCount(data.stats.users.buyers)} buyers · ${formatCount(
                  data.stats.users.sellers.total
                )} sellers · ${formatCount(data.stats.users.admins)} admin${
                  data.stats.users.admins === 1 ? "" : "s"
                }`}
                icon={Users}
                accent="cream"
              />
            </motion.div>
            <motion.div variants={staggerItem}>
              <StatCard
                label="Listings"
                value={formatCount(data.stats.listings.total)}
                hint={`${formatCount(data.stats.listings.featured)} featured on the homepage`}
                icon={Package}
                accent="violet"
              />
            </motion.div>
            <motion.div variants={staggerItem}>
              <StatCard
                label="Listings to review"
                value={formatCount(data.stats.listings.pending)}
                hint={`${formatCount(data.stats.listings.approved)} approved · ${formatCount(
                  data.stats.listings.rejected
                )} rejected`}
                icon={Clock3}
                accent="plum"
              />
            </motion.div>
            <motion.div variants={staggerItem}>
              <StatCard
                label="Seller applications"
                value={formatCount(data.stats.users.sellers.pending)}
                hint={`${formatCount(data.stats.users.sellers.approved)} approved · ${formatCount(
                  data.stats.users.sellers.rejected
                )} rejected`}
                icon={Store}
                accent="lime"
              />
            </motion.div>
          </motion.div>

          {/* Pending queues */}
          <div className="grid gap-4 xl:grid-cols-2">
            {/* Seller applications queue */}
            <section className={CARD} aria-labelledby="admin-sellers-queue-title">
              <div className="flex items-start justify-between gap-3 border-b border-brand-border px-5 py-4 sm:px-6">
                <div className="flex items-center gap-3">
                  <span
                    className="grid size-10 shrink-0 place-items-center rounded-2xl bg-brand-cream text-brand-violet"
                    aria-hidden
                  >
                    <Store className="size-[18px]" />
                  </span>
                  <div>
                    <h2
                      id="admin-sellers-queue-title"
                      className="font-display text-lg font-semibold tracking-[-0.02em] text-brand-plum"
                    >
                      Seller applications waiting
                    </h2>
                    <p className="mt-0.5 text-xs text-brand-muted">
                      New shops need your review before they can list.
                    </p>
                  </div>
                </div>
                <span className="shrink-0 rounded-full bg-brand-violet/10 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-brand-violet">
                  {formatCount(data.pendingSellers.pagination.total)} pending
                </span>
              </div>

              {data.pendingSellers.sellers.length === 0 ? (
                <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
                  <span
                    className="grid size-11 place-items-center rounded-2xl bg-brand-lime/55 text-brand-plum"
                    aria-hidden
                  >
                    <CheckCircle2 className="size-5" />
                  </span>
                  <h3 className="font-display text-[17px] font-semibold tracking-[-0.015em] text-brand-plum">
                    Queue is clear
                  </h3>
                  <p className="max-w-xs text-sm leading-relaxed text-brand-muted">
                    No seller applications are waiting. New applicants will show up here.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-brand-border/70 p-2 sm:p-2.5">
                  {data.pendingSellers.sellers.map((seller) => (
                    <li key={seller.id}>
                      <Link
                        href="/dashboard/admin/sellers?status=pending"
                        className="group flex items-center gap-3 rounded-2xl px-2.5 py-2.5 transition-colors hover:bg-brand-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet sm:px-3.5"
                      >
                        <span
                          className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-brand-violet/10 font-display text-xs font-semibold text-brand-violet"
                          aria-hidden
                        >
                          {seller.profileImage ? (
                            <Image
                              src={seller.profileImage}
                              alt=""
                              width={40}
                              height={40}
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

              <div className="border-t border-brand-border px-5 py-3.5 sm:px-6">
                <Link
                  href="/dashboard/admin/sellers?status=pending"
                  className="group inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand-violet underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
                >
                  Open the seller review queue
                  <ArrowRight
                    className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5"
                    aria-hidden
                  />
                </Link>
              </div>
            </section>

            {/* Listing moderation queue */}
            <section className={CARD} aria-labelledby="admin-listings-queue-title">
              <div className="flex items-start justify-between gap-3 border-b border-brand-border px-5 py-4 sm:px-6">
                <div className="flex items-center gap-3">
                  <span
                    className="grid size-10 shrink-0 place-items-center rounded-2xl bg-brand-lime/55 text-brand-plum"
                    aria-hidden
                  >
                    <Package className="size-[18px]" />
                  </span>
                  <div>
                    <h2
                      id="admin-listings-queue-title"
                      className="font-display text-lg font-semibold tracking-[-0.02em] text-brand-plum"
                    >
                      Listings waiting for review
                    </h2>
                    <p className="mt-0.5 text-xs text-brand-muted">
                      New and edited listings stay hidden until you approve them.
                    </p>
                  </div>
                </div>
                <span className="shrink-0 rounded-full bg-brand-lime/55 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-brand-plum">
                  {formatCount(data.pendingListings.counts.pending)} pending
                </span>
              </div>

              {data.pendingListings.listings.length === 0 ? (
                <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
                  <span
                    className="grid size-11 place-items-center rounded-2xl bg-brand-lime/55 text-brand-plum"
                    aria-hidden
                  >
                    <CheckCircle2 className="size-5" />
                  </span>
                  <h3 className="font-display text-[17px] font-semibold tracking-[-0.015em] text-brand-plum">
                    Nothing to moderate
                  </h3>
                  <p className="max-w-xs text-sm leading-relaxed text-brand-muted">
                    Every listing has been reviewed. New submissions will land here for a check.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-brand-border/70 p-2 sm:p-2.5">
                  {data.pendingListings.listings.map((listing) => (
                    <li key={listing.id}>
                      <Link
                        href="/dashboard/admin/listings?status=pending"
                        className="group flex items-center gap-3 rounded-2xl px-2.5 py-2.5 transition-colors hover:bg-brand-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet sm:px-3.5"
                      >
                        <span
                          className="relative grid size-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-[#efeaf2] text-brand-muted"
                          aria-hidden
                        >
                          {listing.images[0] ? (
                            <Image
                              src={listing.images[0]}
                              alt=""
                              fill
                              sizes="48px"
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

              <div className="border-t border-brand-border px-5 py-3.5 sm:px-6">
                <Link
                  href="/dashboard/admin/listings?status=pending"
                  className="group inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand-violet underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
                >
                  Open the moderation queue
                  <ArrowRight
                    className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5"
                    aria-hidden
                  />
                </Link>
              </div>
            </section>
          </div>

          {/* Orders snapshot */}
          <section className={`${CARD} flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6`}>
            <div className="flex items-start gap-3.5">
              <span
                className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-plum text-brand-lime"
                aria-hidden
              >
                <Receipt className="size-5" />
              </span>
              <div>
                <h2 className="font-display text-lg font-semibold tracking-[-0.02em] text-brand-plum">
                  Orders oversight
                </h2>
                <p className="mt-1 max-w-xl text-sm leading-relaxed text-brand-muted">
                  {data.stats.orders.total === 0
                    ? "No orders yet. When buyers check out with Stripe, paid orders, handovers and refunds will be tracked here."
                    : `${plural(data.stats.orders.total, "order")} so far: ${formatCount(
                        data.stats.orders.paid
                      )} paid (${formatPrice(data.stats.orders.paidVolume)}), ${formatCount(
                        data.stats.orders.delivered
                      )} delivered and ${formatCount(
                        data.stats.orders.confirmed + data.stats.orders.shipped
                      )} still awaiting delivery.`}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2.5">
              <span className="rounded-full bg-brand-cream px-3.5 py-2 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-violet">
                {formatCount(data.stats.orders.total)} total {"\u00b7"}{" "}
                {formatPrice(data.stats.orders.paidVolume)} collected
              </span>
              <Button asChild variant="outline" className={`${OUTLINE} h-10 px-4 text-[13px]`}>
                <Link href="/dashboard/admin/orders">View orders</Link>
              </Button>
            </div>
          </section>

          <p className="px-1 text-xs text-brand-muted">
            Snapshot updated{" "}
            {formatListingDate(new Date().toISOString()) || "today"} — refresh the page to pull the
            latest numbers.
          </p>
        </>
      )}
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
      <div className="grid gap-4 xl:grid-cols-2">
        {[0, 1].map((item) => (
          <div
            key={item}
            className="h-[330px] animate-pulse rounded-[1.5rem] border border-brand-border bg-brand-surface"
          />
        ))}
      </div>
      <div className="h-[112px] animate-pulse rounded-[1.5rem] border border-brand-border bg-brand-surface" />
    </div>
  );
}
