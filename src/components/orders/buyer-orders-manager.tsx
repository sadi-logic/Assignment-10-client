"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CreditCard,
  ImageOff,
  LoaderCircle,
  Package,
  PackageCheck,
  Receipt,
  RefreshCw,
  Search,
  ShoppingBag,
  Star,
  TriangleAlert,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Pagination } from "@/components/dashboard/pagination";
import {
  DashboardHeader,
  DashboardStatePanel,
  OrderStatusBadge,
  PaymentStatusBadge,
} from "@/components/dashboard/ui";
import { ReviewDialog, type ReviewOutcome } from "@/components/orders/review-dialog";
import { StarRating } from "@/components/reviews/star-rating";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  authFetch,
  describeApiError,
  normalizeOrdersPayload,
  type MarketplaceOrder,
  type OrderStatusFilter,
  type OrdersResult,
} from "@/lib/dashboard-api";
import { formatDateTime, formatOrderRef, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

const PAGE_LIMIT = 6;

const TABS: { value: OrderStatusFilter; label: string }[] = [
  { value: "all", label: "All orders" },
  { value: "pending", label: "Awaiting payment" },
  { value: "confirmed", label: "Confirmed" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
  { value: "refunded", label: "Refunded" },
];

const OUTLINE =
  "h-11 rounded-full border-brand-border bg-brand-surface px-5 text-sm font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-cream hover:text-brand-plum";

interface OrdersState {
  key: string;
  data: OrdersResult | null;
  error: string | null;
}

function methodLabel(method: string): string {
  const key = method.trim().toLowerCase();
  if (!key || key === "card") return "card";
  return key.replace(/[_-]+/g, " ");
}

function paymentSummary(order: MarketplaceOrder): string {
  if (order.paymentStatus === "paid") {
    const amount = order.payment?.amount ?? order.amount;
    const paidOn = order.paidAt ? ` \u00b7 ${formatDateTime(order.paidAt)}` : "";
    return `${formatPrice(amount)} paid by ${methodLabel(order.payment?.method ?? "card")}${paidOn}`;
  }
  if (order.paymentStatus === "refunded") return "Refunded in full to your original payment method";
  if (order.paymentStatus === "failed") return "Payment failed \u2014 no money was taken";
  return "Not paid yet \u2014 complete payment to confirm this order";
}

function statusCopy(order: MarketplaceOrder): string {
  switch (order.status) {
    case "pending":
      return "Checkout was started but payment hasn't been completed. Finish payment to confirm this order.";
    case "confirmed":
      return "Payment received. The seller is preparing your item for handover.";
    case "shipped":
      return order.shippedAt
        ? `On its way \u2014 handed over on ${formatDateTime(order.shippedAt)}.`
        : "On its way \u2014 the seller has handed your item over.";
    case "delivered":
      return order.deliveredAt
        ? `Delivered on ${formatDateTime(order.deliveredAt)}. Thanks for shopping second-hand.`
        : "Delivered. Thanks for shopping second-hand.";
    case "cancelled":
      return order.paymentStatus === "refunded"
        ? "This item was bought by someone else before your payment arrived. Your payment has been refunded in full."
        : "This order was cancelled before payment. No money was taken.";
    case "refunded":
      return "This order was refunded in full to your original payment method.";
    default:
      return "";
  }
}

/**
 * Order history for the signed-in buyer: status tabs with live counts,
 * pagination, unpaid-order cancellation and resume-checkout for pending orders.
 * Sellers use the same experience under their workspace (`variant="seller"`).
 * All data is loaded from `/api/orders` - no placeholder rows.
 */
export function BuyerOrdersManager({
  variant = "orders",
}: {
  variant?: "orders" | "seller";
} = {}) {
  const isSeller = variant === "seller";
  const basePath = isSeller ? "/dashboard/seller/orders" : "/dashboard/user/orders";
  const [status, setStatus] = useState<OrderStatusFilter>("all");
  const [page, setPage] = useState(1);
  const [reloadToken, setReloadToken] = useState(0);
  const [result, setResult] = useState<OrdersState | null>(null);
  const [cancelTarget, setCancelTarget] = useState<MarketplaceOrder | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [resumingId, setResumingId] = useState<string | null>(null);
  const [deliverTarget, setDeliverTarget] = useState<MarketplaceOrder | null>(null);
  const [delivering, setDelivering] = useState(false);
  const [reviewTarget, setReviewTarget] = useState<MarketplaceOrder | null>(null);

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("limit", String(PAGE_LIMIT));
    if (status !== "all") params.set("status", status);
    return params.toString();
  }, [page, status]);

  const requestKey = `${queryString}#${reloadToken}`;

  useEffect(() => {
    let cancelled = false;
    authFetch<unknown>(`/orders?${queryString}`).then((res) => {
      if (cancelled) return;
      if (!res.ok) {
        setResult({
          key: requestKey,
          data: null,
          error:
            res.status === 403
              ? "Order history isn't available for this account."
              : describeApiError(res, "We couldn't load your orders right now."),
        });
        return;
      }
      setResult({ key: requestKey, data: normalizeOrdersPayload(res.data), error: null });
    });
    return () => {
      cancelled = true;
    };
  }, [queryString, requestKey]);

  const loading = result?.key !== requestKey;
  const data = result?.key === requestKey ? result.data : null;
  const error = result?.key === requestKey ? result.error : null;
  const counts = result?.data?.counts ?? null;

  const retry = () => setReloadToken((token) => token + 1);

  const changeStatus = (next: OrderStatusFilter) => {
    if (next === status) return;
    setStatus(next);
    setPage(1);
  };

  const resumeCheckout = async (order: MarketplaceOrder) => {
    if (resumingId) return;
    setResumingId(order.id);
    const res = await authFetch<{ checkoutUrl?: string }>("/orders", {
      method: "POST",
      body: JSON.stringify({
        listingId: order.listingId,
        shippingAddress: order.shippingAddress,
      }),
    });

    if (!res.ok || !res.data?.checkoutUrl) {
      setResumingId(null);
      if (res.errors.length > 0) {
        toast.error(res.errors[0].message);
      } else {
        toast.error(describeApiError(res, "We couldn't reopen checkout for this order."));
      }
      retry();
      return;
    }

    toast.loading("Opening Stripe secure checkout\u2026", {
      id: "checkout-redirect",
      description: "Complete payment on Stripe to confirm your order.",
    });
    window.location.assign(res.data.checkoutUrl);
  };

  const confirmCancel = async () => {
    if (!cancelTarget || cancelling) return;
    setCancelling(true);
    const res = await authFetch<{ order?: unknown }>(`/orders/${cancelTarget.id}/cancel`, {
      method: "POST",
    });
    setCancelling(false);

    if (!res.ok) {
      toast.error(describeApiError(res, "We couldn't cancel this order."));
      return;
    }

    toast.success(res.message || "Order cancelled. No payment was taken.");
    const wasLastItemOnPage = data !== null && data.orders.length === 1 && page > 1;
    setCancelTarget(null);
    if (wasLastItemOnPage) {
      setPage((current) => Math.max(1, current - 1));
    } else {
      retry();
    }
  };

  const confirmDeliver = async () => {
    if (!deliverTarget || delivering) return;
    setDelivering(true);
    const res = await authFetch<{ order?: unknown }>(`/orders/${deliverTarget.id}/deliver`, {
      method: "PATCH",
      body: JSON.stringify({}),
    });
    setDelivering(false);

    if (!res.ok) {
      toast.error(describeApiError(res, "We couldn't mark this order as delivered."));
      retry();
      return;
    }

    toast.success(res.message || "Order marked as delivered. You can now leave a review.");
    setDeliverTarget(null);
    // Refresh so status tabs, counts and the review prompt all update together.
    retry();
  };

  const completeReview = (outcome: ReviewOutcome) => {
    setReviewTarget(null);
    if (outcome.kind === "created") {
      toast.success(outcome.message || "Thanks! Your review is live.", {
        description: "It now appears on the listing and the seller's shop page.",
      });
    } else {
      toast.error(outcome.message || "You've already reviewed this order.");
    }
    retry();
  };

  return (
    <div className="space-y-6">
      <DashboardHeader
        eyebrow={
          <>
            <ShoppingBag className="size-3.5" aria-hidden />
            {isSeller ? "Seller workspace" : "Buyer dashboard"}
          </>
        }
        title="My orders"
        description={
          isSeller
            ? "Items you bought from other sellers while running your shop — delivery updates, receipts and verified reviews in one place."
            : "Track every purchase from secure payment to delivery — receipts, seller handover notes and delivery progress in one place."
        }
        actions={
          <Button asChild variant="outline" className={OUTLINE}>
            <Link href="/listings">
              <Search className="size-4" aria-hidden />
              Browse listings
            </Link>
          </Button>
        }
      />

      {/* Status tabs */}
      <section className="rounded-[1.5rem] border border-brand-border bg-brand-surface p-4 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_24px_56px_-36px_rgba(36,19,47,0.4)] sm:p-5">
        <div
          role="group"
          aria-label="Filter orders by status"
          className="flex flex-wrap gap-2"
        >
          {TABS.map((tab) => {
            const active = status === tab.value;
            const count = counts ? counts[tab.value] : null;
            return (
              <button
                key={tab.value}
                type="button"
                aria-pressed={active}
                onClick={() => changeStatus(tab.value)}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-[13px] font-semibold transition-[background-color,border-color,color] duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet",
                  active
                    ? "border-brand-plum bg-brand-plum text-brand-cream"
                    : "border-brand-border bg-brand-surface text-brand-plum hover:border-brand-violet/40 hover:bg-brand-cream"
                )}
              >
                {tab.label}
                {count !== null ? (
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold leading-none",
                      active ? "bg-brand-lime text-brand-plum" : "bg-brand-cream text-brand-muted"
                    )}
                  >
                    {count}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
        <p className="mt-3.5 text-xs leading-relaxed text-brand-muted">
          Unpaid checkouts can be completed or cancelled below. Paid orders move from confirmed to
          shipped as the seller fulfils them, then you mark the shipped order as delivered once it
          arrives to unlock your review.
        </p>
      </section>

      {/* Results */}
      {loading ? (
        <OrdersSkeleton />
      ) : error || !data ? (
        <DashboardStatePanel
          icon={TriangleAlert}
          tone="danger"
          title="We couldn't load your orders"
          text={error || "Something went wrong while fetching your orders."}
        >
          <Button
            type="button"
            onClick={retry}
            className="h-11 rounded-full bg-brand-plum px-5 text-sm font-semibold text-brand-cream hover:bg-brand-plum/90"
          >
            <RefreshCw className="size-4" aria-hidden />
            Try again
          </Button>
        </DashboardStatePanel>
      ) : data.orders.length === 0 ? (
        status === "all" ? (
          <DashboardStatePanel
            icon={ShoppingBag}
            title="No orders yet"
            text={
              isSeller
                ? "When you buy something from another seller, it will show up here with payment status, handover notes and delivery progress."
                : "When you buy something on Bechedaw, it will show up here — payment status, seller handover notes and delivery progress all in one place."
            }
          >
            <Button
              asChild
              className="group h-11 rounded-full bg-brand-plum px-5 text-sm font-semibold text-brand-cream hover:bg-brand-plum/90"
            >
              <Link href="/listings">
                Find something you love
                <ArrowRight
                  className="size-4 transition-transform duration-300 group-hover:translate-x-0.5"
                  aria-hidden
                />
              </Link>
            </Button>
          </DashboardStatePanel>
        ) : (
          <DashboardStatePanel
            icon={Receipt}
            title="No orders in this tab"
            text="Nothing here right now. Switch back to all orders to see your other purchases."
          >
            <Button
              type="button"
              onClick={() => changeStatus("all")}
              className="h-11 rounded-full bg-brand-plum px-5 text-sm font-semibold text-brand-cream hover:bg-brand-plum/90"
            >
              View all orders
            </Button>
          </DashboardStatePanel>
        )
      ) : (
        <>
          <ul aria-label="Your orders" className="space-y-3.5">
            {data.orders.map((order) => {
              const listing = order.listing;
              const canManage = order.status === "pending" && order.paymentStatus === "unpaid";
              const canReview =
                order.status === "delivered" && order.paymentStatus === "paid" && !order.review;
              const canDeliver = order.status === "shipped" && order.paymentStatus === "paid";
              const isResuming = resumingId === order.id;
              return (
                <li
                  key={order.id}
                  className="rounded-[1.4rem] border border-brand-border bg-brand-surface p-3.5 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_20px_44px_-34px_rgba(36,19,47,0.4)] sm:p-4"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                    <div className="relative h-36 w-full shrink-0 overflow-hidden rounded-[1.05rem] bg-[#efeaf2] sm:h-[92px] sm:w-[112px]">
                      {listing?.image ? (
                        <Image
                          src={listing.image}
                          alt=""
                          fill
                          sizes="(min-width: 640px) 112px, 100vw"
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
                      <div className="flex flex-wrap items-center gap-1.5">
                        <OrderStatusBadge status={order.status} />
                        <PaymentStatusBadge status={order.paymentStatus} />
                        <span className="ml-0.5 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-brand-muted">
                          {formatOrderRef(order.id)}
                        </span>
                      </div>

                      <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                        <h2 className="font-display text-[1.08rem] font-semibold leading-snug tracking-[-0.015em] text-brand-plum">
                          {listing?.title || "Bechedaw order"}
                        </h2>
                        <span className="font-display text-lg font-bold tracking-[-0.02em] text-brand-plum">
                          {formatPrice(order.amount)}
                        </span>
                      </div>

                      <p className="mt-1 text-xs text-brand-muted">
                        Placed {formatDateTime(order.createdAt) || "just now"}
                        {order.seller
                          ? ` \u00b7 Sold by ${
                              order.seller.businessName || order.seller.name || "Bechedaw seller"
                            }`
                          : ""}
                      </p>

                      <p className="mt-2.5 text-[13px] leading-relaxed text-brand-plum/85">
                        {statusCopy(order)}
                      </p>

                      {order.trackingNote && (order.status === "shipped" || order.status === "delivered") ? (
                        <p className="mt-2.5 flex items-start gap-2 rounded-xl border border-brand-violet/20 bg-brand-violet/5 px-3 py-2 text-xs leading-relaxed text-brand-plum">
                          <Package className="mt-0.5 size-3.5 shrink-0 text-brand-violet" aria-hidden />
                          <span>
                            <strong className="font-semibold">Seller&apos;s handover note:</strong>{" "}
                            {order.trackingNote}
                          </span>
                        </p>
                      ) : null}

                      <Link
                        href={`${basePath}/${order.id}`}
                        className="mt-3 inline-flex items-center gap-1.5 rounded-full text-xs font-semibold text-brand-violet underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
                      >
                        View order details, timeline &amp; receipt
                        <ArrowRight className="size-3.5" aria-hidden />
                      </Link>

                      <dl className="mt-3 grid gap-2.5 rounded-2xl bg-brand-cream/70 p-3.5 text-[13px] leading-relaxed sm:grid-cols-2">
                        <div>
                          <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
                            Delivering to
                          </dt>
                          <dd className="mt-1 whitespace-pre-line text-brand-plum">
                            {order.shippingAddress || "Not provided"}
                          </dd>
                        </div>
                        <div>
                          <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
                            Payment
                          </dt>
                          <dd className="mt-1 text-brand-plum">{paymentSummary(order)}</dd>
                        </div>
                      </dl>

                      {order.review ? (
                        <div className="mt-3 rounded-2xl border border-brand-plum/10 bg-brand-lime/25 px-3.5 py-3">
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-plum">
                              <BadgeCheck className="size-3.5" aria-hidden />
                              Your review
                            </span>
                            <StarRating
                              value={order.review.rating}
                              size="sm"
                              label={`You rated this order ${order.review.rating} out of 5 stars`}
                            />
                            {order.review.createdAt ? (
                              <span className="text-xs text-brand-muted">
                                {formatDateTime(order.review.createdAt)}
                              </span>
                            ) : null}
                          </div>
                          <p className="mt-2 whitespace-pre-line break-words text-[13px] leading-relaxed text-brand-plum/90">
                            {order.review.comment}
                          </p>
                          <p className="mt-1.5 text-[11px] text-brand-muted">
                            Published with a verified purchase badge on the listing and shop page.
                          </p>
                        </div>
                      ) : canReview ? (
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-border bg-brand-cream/60 px-3.5 py-3">
                          <div className="min-w-0">
                            <p className="text-[13px] font-semibold text-brand-plum">
                              How did it go?
                            </p>
                            <p className="mt-0.5 text-xs leading-relaxed text-brand-muted">
                              This order was paid and delivered. Leave a verified review to help
                              other buyers.
                            </p>
                          </div>
                          <Button
                            type="button"
                            onClick={() => setReviewTarget(order)}
                            className="h-10 shrink-0 rounded-full bg-brand-plum px-4 text-[13px] font-semibold text-brand-cream hover:bg-brand-plum/90"
                          >
                            <Star className="size-4" aria-hidden />
                            Leave a review
                          </Button>
                        </div>
                      ) : null}
                    </div>

                    {canManage ? (
                      <div className="flex shrink-0 flex-col gap-2 sm:w-[176px]">
                        <Button
                          type="button"
                          onClick={() => resumeCheckout(order)}
                          disabled={isResuming || resumingId !== null || cancelling}
                          className="h-10 w-full rounded-full bg-brand-plum px-4 text-[13px] font-semibold text-brand-cream hover:bg-brand-plum/90"
                        >
                          {isResuming ? (
                            <LoaderCircle className="size-4 animate-spin" aria-hidden />
                          ) : (
                            <CreditCard className="size-4" aria-hidden />
                          )}
                          {isResuming ? "Opening checkout\u2026" : "Complete payment"}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setCancelTarget(order)}
                          disabled={isResuming || cancelling || resumingId !== null}
                          className="h-10 w-full rounded-full border-[#fecdca] bg-brand-surface px-4 text-[13px] font-semibold text-[#b42318] hover:bg-[#fef3f2] hover:text-[#912018]"
                        >
                          <X className="size-4" aria-hidden />
                          Cancel order
                        </Button>
                      </div>
                    ) : canDeliver ? (
                      <div className="flex shrink-0 flex-col gap-2 sm:w-[176px]">
                        <Button
                          type="button"
                          onClick={() => setDeliverTarget(order)}
                          disabled={delivering && deliverTarget?.id === order.id}
                          className="h-10 w-full rounded-full bg-brand-plum px-4 text-[13px] font-semibold text-brand-cream hover:bg-brand-plum/90"
                        >
                          {delivering && deliverTarget?.id === order.id ? (
                            <LoaderCircle className="size-4 animate-spin" aria-hidden />
                          ) : (
                            <PackageCheck className="size-4" aria-hidden />
                          )}
                          Mark as delivered
                        </Button>
                      </div>
                    ) : null}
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
            shown={data.orders.length}
            onPage={(next) => setPage(next)}
            noun="orders"
          />
        </>
      )}

      {/* Cancel confirmation */}
      <Dialog
        open={cancelTarget !== null}
        onOpenChange={(open) => {
          if (!open && !cancelling) setCancelTarget(null);
        }}
      >
        <DialogContent className="rounded-[1.5rem] border border-brand-border bg-brand-surface p-6 text-brand-plum shadow-[0_32px_64px_-24px_rgba(36,19,47,0.5)] sm:max-w-md">
          <DialogHeader className="text-left">
            <DialogTitle className="font-display text-xl font-semibold tracking-[-0.02em] text-brand-plum">
              Cancel this order?
            </DialogTitle>
            <DialogDescription className="text-sm leading-relaxed text-brand-muted">
              {cancelTarget ? (
                <>
                  &ldquo;{cancelTarget.listing?.title || "This item"}&rdquo; won&apos;t be
                  purchased. We&apos;ll close its unpaid Stripe checkout so no payment can be
                  taken, and the listing stays available for other buyers.
                </>
              ) : null}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-2 flex-row justify-end gap-2 border-0 bg-transparent p-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setCancelTarget(null)}
              disabled={cancelling}
              className="h-10 rounded-full border-brand-border bg-brand-surface px-4 text-[13px] font-semibold text-brand-plum hover:bg-brand-cream hover:text-brand-plum"
            >
              Keep order
            </Button>
            <Button
              type="button"
              onClick={confirmCancel}
              disabled={cancelling}
              className="h-10 rounded-full bg-[#b42318] px-4 text-[13px] font-semibold text-white hover:bg-[#912018]"
            >
              {cancelling ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden />
              ) : (
                <X className="size-4" aria-hidden />
              )}
              {cancelling ? "Cancelling\u2026" : "Yes, cancel order"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Buyer delivery confirmation */}
      <Dialog
        open={deliverTarget !== null}
        onOpenChange={(open) => {
          if (!open && !delivering) setDeliverTarget(null);
        }}
      >
        <DialogContent className="rounded-[1.5rem] border border-brand-border bg-brand-surface p-6 text-brand-plum shadow-[0_32px_64px_-24px_rgba(36,19,47,0.5)] sm:max-w-md">
          <DialogHeader className="text-left">
            <DialogTitle className="font-display text-xl font-semibold tracking-[-0.02em] text-brand-plum">
              Confirm delivery?
            </DialogTitle>
            <DialogDescription className="text-sm leading-relaxed text-brand-muted">
              {deliverTarget ? (
                <>
                  Confirm that &ldquo;{deliverTarget.listing?.title || "this item"}&rdquo; has
                  arrived. This marks the order as delivered and lets you leave a verified review.
                </>
              ) : null}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-2 flex-row justify-end gap-2 border-0 bg-transparent p-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeliverTarget(null)}
              disabled={delivering}
              className="h-10 rounded-full border-brand-border bg-brand-surface px-4 text-[13px] font-semibold text-brand-plum hover:bg-brand-cream hover:text-brand-plum"
            >
              Not yet
            </Button>
            <Button
              type="button"
              onClick={confirmDeliver}
              disabled={delivering}
              className="h-10 rounded-full bg-brand-plum px-4 text-[13px] font-semibold text-brand-cream hover:bg-brand-plum/90"
            >
              {delivering ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden />
              ) : (
                <PackageCheck className="size-4" aria-hidden />
              )}
              {delivering ? "Saving\u2026" : "Yes, it arrived"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Verified-purchase review dialog (remounts fresh per order) */}
      <ReviewDialog
        key={reviewTarget?.id ?? "review-closed"}
        order={reviewTarget}
        onClose={() => setReviewTarget(null)}
        onCompleted={completeReview}
      />
    </div>
  );
}

function OrdersSkeleton() {
  return (
    <div aria-label="Loading your orders" className="space-y-3.5">
      {[0, 1, 2].map((item) => (
        <div
          key={item}
          className="h-[210px] animate-pulse rounded-[1.4rem] border border-brand-border bg-brand-surface sm:h-[176px]"
        />
      ))}
    </div>
  );
}
