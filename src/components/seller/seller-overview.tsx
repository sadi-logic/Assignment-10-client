"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  Eye,
  ImageOff,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  ShieldCheck,
  Star,
  TriangleAlert,
  XCircle,
} from "lucide-react";
import {
  DashboardHeader,
  DashboardStatePanel,
  StatCard,
  StatusBadge,
} from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import {
  authFetch,
  describeApiError,
  normalizeMyListingsPayload,
  type MyListingsResult,
} from "@/lib/dashboard-api";
import { formatCount, formatListingDate, formatPrice } from "@/lib/format";
import { STAGGER, staggerContainer, staggerItem } from "@/lib/motion";

interface OverviewResult {
  key: string;
  data: MyListingsResult | null;
  error: string | null;
}

const PRIMARY =
  "group h-11 rounded-full bg-brand-plum px-5 text-sm font-semibold text-brand-cream hover:bg-brand-plum/90";
const OUTLINE =
  "h-11 rounded-full border-brand-border bg-brand-surface px-5 text-sm font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-cream hover:text-brand-plum";

const WAITING_TIPS = [
  {
    title: "Line up clear photos",
    text: "Natural light, plain backgrounds and a shot of any flaws help listings get approved faster.",
  },
  {
    title: "Write honest descriptions",
    text: "Mention age, wear and what's included. Buyers trust specifics more than superlatives.",
  },
  {
    title: "Plan your handover",
    text: "Decide a safe pickup spot and realistic price before you list your first item.",
  },
];

export function SellerOverview({
  sellerStatus,
  name,
  businessName,
  rejectionReason,
}: {
  sellerStatus: string;
  name: string;
  businessName: string;
  rejectionReason: string;
}) {
  const [reloadToken, setReloadToken] = useState(0);
  const [result, setResult] = useState<OverviewResult | null>(null);
  const requestKey = `overview#${reloadToken}`;
  const approved = sellerStatus === "approved";
  const firstName = name.trim().split(/\s+/)[0] ?? "";

  useEffect(() => {
    if (!approved) return;
    let cancelled = false;
    authFetch<unknown>("/listings/mine?limit=5&sort=newest").then((res) => {
      if (cancelled) return;
      if (!res.ok) {
        setResult({
          key: requestKey,
          data: null,
          error:
            res.status === 403
              ? "Your seller account isn't approved yet."
              : describeApiError(res, "We couldn't load your listings right now."),
        });
        return;
      }
      setResult({ key: requestKey, data: normalizeMyListingsPayload(res.data), error: null });
    });
    return () => {
      cancelled = true;
    };
  }, [approved, requestKey]);

  const loading = approved && result?.key !== requestKey;
  const data = result?.key === requestKey ? result.data : null;
  const error = result?.key === requestKey ? result.error : null;
  const counts = data?.counts;
  const liveCount = counts ? counts.approved + counts.active : 0;

  return (
    <div className="space-y-6">
      <DashboardHeader
        eyebrow={
          <>
            <ShieldCheck className="size-3.5" aria-hidden />
            Seller dashboard
          </>
        }
        title={firstName ? `Welcome back, ${firstName}` : "Welcome back"}
        description={
          approved
            ? "Here's how your shop is doing and what needs your attention."
            : "Track your seller application and get ready for your first listing."
        }
        actions={
          approved ? (
            <>
              <Button asChild variant="outline" className={OUTLINE}>
                <Link href="/dashboard/seller/listings">Manage listings</Link>
              </Button>
              <Button asChild className={PRIMARY}>
                <Link href="/dashboard/seller/listings/new">
                  <Plus className="size-4" aria-hidden />
                  New listing
                </Link>
              </Button>
            </>
          ) : undefined
        }
      />

      {!approved ? (
        sellerStatus === "rejected" ? (
          <>
            <DashboardStatePanel
              icon={XCircle}
              tone="danger"
              title="Your seller application needs changes"
              text={
                rejectionReason
                  ? `Our reviewers asked for a change: “${rejectionReason}” Update your details and resubmit — most sellers are approved after one revision.`
                  : "Update your shop details and resubmit your application to unlock listing tools."
              }
            >
              <Button asChild className={PRIMARY}>
                <Link href="/become-seller">
                  <RefreshCw className="size-4" aria-hidden />
                  Update &amp; reapply
                </Link>
              </Button>
            </DashboardStatePanel>
          </>
        ) : (
          <>
            <DashboardStatePanel
              icon={Clock3}
              tone="warning"
              title="Your seller account is pending approval"
              text={
                businessName
                  ? `An admin is reviewing ${businessName}. Once approved, this dashboard unlocks listing tools and your shop goes live on the marketplace.`
                  : "An admin is reviewing your seller account. Once approved, this dashboard unlocks listing tools and your shop goes live on the marketplace."
              }
            >
              <Button asChild className={PRIMARY}>
                <Link href="/become-seller">
                  View application status
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
              </Button>
            </DashboardStatePanel>

            <section className="rounded-[1.5rem] border border-brand-border bg-brand-surface p-5 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_24px_56px_-36px_rgba(36,19,47,0.4)] sm:p-6">
              <div className="flex items-center gap-2.5">
                <span className="grid size-9 place-items-center rounded-xl bg-brand-cream text-brand-violet" aria-hidden>
                  <CheckCircle2 className="size-[18px]" />
                </span>
                <h2 className="font-display text-lg font-semibold tracking-[-0.02em] text-brand-plum">
                  While you wait
                </h2>
              </div>
              <ul className="mt-5 grid gap-4 sm:grid-cols-3">
                {WAITING_TIPS.map((tip, index) => (
                  <li key={tip.title} className="rounded-2xl bg-brand-cream/70 p-4">
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-violet">
                      Tip {index + 1}
                    </p>
                    <h3 className="mt-2 font-display text-[15px] font-semibold tracking-[-0.01em] text-brand-plum">
                      {tip.title}
                    </h3>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-brand-muted">{tip.text}</p>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )
      ) : loading ? (
        <OverviewSkeleton />
      ) : error || !data || !counts ? (
        <DashboardStatePanel
          icon={TriangleAlert}
          tone="danger"
          title="We couldn't load your shop overview"
          text={error || "Something went wrong while fetching your listings."}
        >
          <Button
            type="button"
            onClick={() => setReloadToken((token) => token + 1)}
            className={PRIMARY}
          >
            <RefreshCw className="size-4" aria-hidden />
            Try again
          </Button>
        </DashboardStatePanel>
      ) : (
        <>
          <motion.div
            variants={staggerContainer(STAGGER.tight)}
            initial="hidden"
            animate="visible"
            className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4"
          >
            <motion.div variants={staggerItem}>
              <StatCard
                label="Live listings"
                value={formatCount(liveCount)}
                hint="Visible to buyers right now"
                icon={Package}
                accent="plum"
              />
            </motion.div>
            <motion.div variants={staggerItem}>
              <StatCard
                label="Pending review"
                value={formatCount(counts.pending)}
                hint="Waiting for an admin check"
                icon={Clock3}
                accent="violet"
              />
            </motion.div>
            <motion.div variants={staggerItem}>
              <StatCard
                label="Rejected"
                value={formatCount(counts.rejected)}
                hint="Edit and resubmit to fix"
                icon={XCircle}
                accent="cream"
              />
            </motion.div>
            <motion.div variants={staggerItem}>
              <StatCard
                label="Sold"
                value={formatCount(counts.sold)}
                hint="Completed listings"
                icon={Star}
                accent="lime"
              />
            </motion.div>
          </motion.div>

          <section className="rounded-[1.5rem] border border-brand-border bg-brand-surface p-4 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_24px_56px_-36px_rgba(36,19,47,0.4)] sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 px-1.5 pb-4 pt-1">
              <div>
                <h2 className="font-display text-xl font-semibold tracking-[-0.025em] text-brand-plum">
                  Latest listings
                </h2>
                <p className="mt-1 text-sm text-brand-muted">
                  Your five most recent items and where each one stands.
                </p>
              </div>
              <Button asChild variant="outline" className={`${OUTLINE} h-10 px-4 text-[13px]`}>
                <Link href="/dashboard/seller/listings">
                  View all
                  <ArrowRight className="size-3.5" aria-hidden />
                </Link>
              </Button>
            </div>

            {data.listings.length === 0 ? (
              <div className="rounded-[1.25rem] border border-dashed border-brand-border bg-brand-cream/50 p-6 text-center sm:p-8">
                <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-brand-cream text-brand-violet" aria-hidden>
                  <Package className="size-5" />
                </span>
                <h3 className="mt-4 font-display text-lg font-semibold tracking-[-0.02em] text-brand-plum">
                  Your shop is ready for its first listing
                </h3>
                <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-brand-muted">
                  Add a few photos, a price and an honest description. New listings are
                  checked by an admin before buyers can see them.
                </p>
                <Button asChild className={`${PRIMARY} mt-5`}>
                  <Link href="/dashboard/seller/listings/new">
                    <Plus className="size-4" aria-hidden />
                    Create your first listing
                  </Link>
                </Button>
              </div>
            ) : (
              <ul className="divide-y divide-brand-border">
                {data.listings.map((listing) => (
                  <li
                    key={listing.id}
                    className="flex flex-col gap-3 py-4 first:pt-2 last:pb-1 sm:flex-row sm:items-center"
                  >
                    <div className="relative h-20 w-full shrink-0 overflow-hidden rounded-[1rem] bg-[#efeaf2] sm:size-[72px]">
                      {listing.images[0] ? (
                        <Image
                          src={listing.images[0]}
                          alt=""
                          fill
                          sizes="72px"
                          unoptimized
                          className="object-cover"
                        />
                      ) : (
                        <div className="grid size-full place-items-center text-brand-muted">
                          <ImageOff className="size-5" aria-hidden />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={listing.status} />
                        {listing.isFeatured ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-brand-lime/50 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-brand-plum">
                            <Star className="size-3 fill-current" aria-hidden />
                            Featured
                          </span>
                        ) : null}
                      </div>
                      <h3 className="mt-1.5 line-clamp-2 font-display text-[1.02rem] font-semibold leading-snug tracking-[-0.015em] text-brand-plum sm:line-clamp-1">
                        {listing.title}
                      </h3>
                      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-brand-muted">
                        <span className="font-semibold text-brand-plum">{formatPrice(listing.price)}</span>
                        <span>{listing.categoryName || "Uncategorised"}</span>
                        <span className="inline-flex items-center gap-1">
                          <Eye className="size-3.5" aria-hidden />
                          {formatCount(listing.views)} views
                        </span>
                        {listing.createdAt ? <span>{formatListingDate(listing.createdAt)}</span> : null}
                      </p>
                    </div>
                    <Button
                      asChild
                      variant="outline"
                      className="h-9 w-fit rounded-full border-brand-border bg-brand-surface px-3.5 text-xs font-semibold text-brand-plum hover:bg-brand-cream hover:text-brand-plum"
                    >
                      <Link href={`/dashboard/seller/listings/${listing.id}/edit`}>
                        <Pencil className="size-3.5" aria-hidden />
                        Edit
                      </Link>
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function OverviewSkeleton() {
  return (
    <div aria-label="Loading shop overview" className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-[124px] animate-pulse rounded-[1.35rem] border border-brand-border bg-brand-surface"
          />
        ))}
      </div>
      <div className="h-[340px] animate-pulse rounded-[1.5rem] border border-brand-border bg-brand-surface" />
    </div>
  );
}
