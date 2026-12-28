"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  CreditCard,
  Download,
  ImageOff,
  LoaderCircle,
  Package,
  PackageCheck,
  RefreshCw,
  ShoppingBag,
  Star,
  TriangleAlert,
  Truck,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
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
  normalizeOrderPayload,
  type MarketplaceOrder,
} from "@/lib/dashboard-api";
import { formatDateTime, formatOrderRef, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

interface DetailState {
  key: string;
  order: MarketplaceOrder | null;
  error: string | null;
}

function paymentMethodLabel(method: string): string {
  const key = method.trim().toLowerCase();
  if (!key || key === "card") return "Card";
  return key.replace(/[_-]+/g, " ");
}

function buildReceiptText(order: MarketplaceOrder): string {
  const seller = order.seller?.businessName || order.seller?.name || "Bechedaw seller";
  const listing = order.listing?.title || "Bechedaw order";
  const lines = [
    "BECHEDAW - ORDER RECEIPT",
    "========================",
    `Order reference: ${formatOrderRef(order.id)}`,
    `Order ID: ${order.id}`,
    `Placed: ${formatDateTime(order.createdAt) || "Not recorded"}`,
    "",
    `Item: ${listing}`,
    `Seller: ${seller}`,
    `Amount: ${formatPrice(order.amount)} ${order.currency}`,
    `Order status: ${order.status}`,
    `Payment status: ${order.paymentStatus}`,
    "",
    `Payment method: ${paymentMethodLabel(order.payment?.method ?? "card")}`,
    `Transaction ID: ${order.payment?.transactionId || "Not recorded"}`,
    `Paid at: ${order.paidAt ? formatDateTime(order.paidAt) : "Not paid yet"}`,
    `Shipped at: ${order.shippedAt ? formatDateTime(order.shippedAt) : "Not shipped yet"}`,
    `Delivered at: ${order.deliveredAt ? formatDateTime(order.deliveredAt) : "Not delivered yet"}`,
    "",
    `Shipping address: ${order.shippingAddress || "Not provided"}`,
    `Handover note: ${order.trackingNote || "None"}`,
    "",
    "Thank you for shopping second-hand on Bechedaw.",
  ];
  return lines.join("\n");
}

function downloadReceipt(order: MarketplaceOrder) {
  try {
    const blob = new Blob([buildReceiptText(order)], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `bechedaw-receipt-${order.id.slice(-6).toUpperCase()}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast.success("Receipt downloaded.");
  } catch {
    toast.error("We couldn't create the receipt download.");
  }
}

interface TimelineStep {
  label: string;
  detail: string;
  at: string;
  done: boolean;
  icon: typeof Package;
}

function buildTimeline(order: MarketplaceOrder): TimelineStep[] {
  const paid = order.paymentStatus === "paid" || Boolean(order.paidAt);
  const steps: TimelineStep[] = [
    {
      label: "Order placed",
      detail: `Checkout started for ${order.listing?.title || "this item"}.`,
      at: order.createdAt,
      done: true,
      icon: ShoppingBag,
    },
    {
      label: paid ? "Payment confirmed" : "Payment pending",
      detail: paid
        ? `${formatPrice(order.payment?.amount ?? order.amount)} paid securely by ${paymentMethodLabel(order.payment?.method ?? "card")}.`
        : "Waiting for secure Stripe checkout to be completed.",
      at: order.paidAt ?? "",
      done: paid,
      icon: CreditCard,
    },
  ];

  if (order.status === "cancelled" || order.status === "refunded" || order.paymentStatus === "refunded") {
    steps.push({
      label: order.paymentStatus === "refunded" ? "Payment refunded" : "Order cancelled",
      detail:
        order.paymentStatus === "refunded"
          ? "The payment was returned to your original payment method."
          : "This order was cancelled before any payment was taken.",
      at: order.cancelledAt ?? "",
      done: true,
      icon: X,
    });
    return steps;
  }

  steps.push(
    {
      label: "Handed over by seller",
      detail: order.shippedAt
        ? "The seller marked this item as shipped or handed over."
        : "The seller will ship or arrange handover once payment is confirmed.",
      at: order.shippedAt ?? "",
      done: order.status === "shipped" || order.status === "delivered",
      icon: Truck,
    },
    {
      label: "Delivered to buyer",
      detail: order.deliveredAt
        ? "You confirmed the item arrived. You can now leave a verified review."
        : "Confirm delivery after the item arrives to unlock your review.",
      at: order.deliveredAt ?? "",
      done: order.status === "delivered",
      icon: PackageCheck,
    }
  );
  return steps;
}

/**
 * Buyer-facing purchase detail: listing, seller, payment, delivery timeline,
 * receipt download and delivery/review actions. Used by buyer orders and by
 * seller purchases (a seller buying from another shop).
 */
export function OrderDetail({
  orderId,
  backHref,
  backLabel,
  eyebrow = "Buyer dashboard",
}: {
  orderId: string;
  backHref: string;
  backLabel: string;
  eyebrow?: string;
}) {
  const [reloadToken, setReloadToken] = useState(0);
  const [state, setState] = useState<DetailState | null>(null);
  const [busy, setBusy] = useState<"deliver" | "cancel" | "resume" | null>(null);
  const [deliverOpen, setDeliverOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState<MarketplaceOrder | null>(null);

  const requestKey = `${orderId}#${reloadToken}`;
  const reload = useCallback(() => setReloadToken((token) => token + 1), []);

  useEffect(() => {
    let cancelled = false;
    authFetch<unknown>(`/orders/${encodeURIComponent(orderId)}`).then((res) => {
      if (cancelled) return;
      if (!res.ok) {
        setState({
          key: requestKey,
          order: null,
          error: describeApiError(res, "We couldn't load this order."),
        });
        return;
      }
      const order = normalizeOrderPayload(res.data);
      setState({
        key: requestKey,
        order,
        error: order ? null : "This order could not be read.",
      });
    });
    return () => {
      cancelled = true;
    };
  }, [orderId, requestKey]);

  const loading = state?.key !== requestKey;
  const order = state?.key === requestKey ? state.order : null;
  const error = state?.key === requestKey ? state.error : null;

  const resumeCheckout = async () => {
    if (!order || busy) return;
    setBusy("resume");
    const res = await authFetch<{ checkoutUrl?: string }>("/orders", {
      method: "POST",
      body: JSON.stringify({
        listingId: order.listingId,
        shippingAddress: order.shippingAddress,
      }),
    });
    if (!res.ok || !res.data?.checkoutUrl) {
      setBusy(null);
      toast.error(describeApiError(res, "We couldn't reopen checkout for this order."));
      return;
    }
    toast.loading("Opening Stripe secure checkout\u2026", { id: "checkout-redirect" });
    window.location.assign(res.data.checkoutUrl);
  };

  const confirmCancel = async () => {
    if (!order || busy) return;
    setBusy("cancel");
    const res = await authFetch(`/orders/${order.id}/cancel`, { method: "POST" });
    setBusy(null);
    if (!res.ok) {
      toast.error(describeApiError(res, "We couldn't cancel this order."));
      return;
    }
    setCancelOpen(false);
    toast.success(res.message || "Order cancelled. No payment was taken.");
    reload();
  };

  const confirmDeliver = async () => {
    if (!order || busy) return;
    setBusy("deliver");
    const res = await authFetch(`/orders/${order.id}/deliver`, {
      method: "PATCH",
      body: JSON.stringify({}),
    });
    setBusy(null);
    if (!res.ok) {
      toast.error(describeApiError(res, "We couldn't mark this order as delivered."));
      return;
    }
    setDeliverOpen(false);
    toast.success(res.message || "Order marked as delivered. You can now leave a review.");
    reload();
  };

  const completeReview = (outcome: ReviewOutcome) => {
    setReviewOpen(null);
    if (outcome.kind === "created") {
      toast.success(outcome.message || "Thanks! Your review is live.");
    } else {
      toast.error(outcome.message || "You've already reviewed this order.");
    }
    reload();
  };

  const backLink = (
    <Button
      asChild
      variant="outline"
      className="h-10 rounded-full border-brand-border bg-brand-surface px-4 text-[13px] font-semibold text-brand-plum hover:bg-brand-cream hover:text-brand-plum"
    >
      <Link href={backHref}>
        <ArrowLeft className="size-4" aria-hidden />
        {backLabel}
      </Link>
    </Button>
  );

  if (loading) {
    return (
      <div aria-label="Loading order details" className="space-y-5">
        <div className="h-16 w-56 animate-pulse rounded-2xl bg-brand-surface" />
        <div className="h-[360px] animate-pulse rounded-[1.5rem] border border-brand-border bg-brand-surface" />
        <div className="h-[220px] animate-pulse rounded-[1.5rem] border border-brand-border bg-brand-surface" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="space-y-5">
        {backLink}
        <DashboardStatePanel
          icon={TriangleAlert}
          tone="danger"
          title="We couldn't load this order"
          text={error || "This order may have been removed or belongs to another account."}
        >
          <Button
            type="button"
            onClick={reload}
            className="h-11 rounded-full bg-brand-plum px-5 text-sm font-semibold text-brand-cream hover:bg-brand-plum/90"
          >
            <RefreshCw className="size-4" aria-hidden />
            Try again
          </Button>
        </DashboardStatePanel>
      </div>
    );
  }

  const listing = order.listing;
  const seller = order.seller;
  const canManage = order.status === "pending" && order.paymentStatus === "unpaid";
  const canDeliver = order.status === "shipped" && order.paymentStatus === "paid";
  const canReview = order.status === "delivered" && order.paymentStatus === "paid" && !order.review;
  const timeline = buildTimeline(order);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {backLink}
        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
          {eyebrow} {"\u00b7"} {formatOrderRef(order.id)}
        </span>
      </div>

      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <span className="eyebrow">
            <Package className="size-3.5" aria-hidden />
            Order details
          </span>
          <h1 className="mt-4 font-display text-[1.9rem] font-bold leading-[1.05] tracking-[-0.035em] text-brand-plum sm:text-[2.3rem]">
            {listing?.title || "Bechedaw order"}
          </h1>
          <p className="mt-2 text-sm text-brand-muted">
            Placed {formatDateTime(order.createdAt) || "just now"} {"\u00b7"} Order{" "}
            {formatOrderRef(order.id)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <OrderStatusBadge status={order.status} />
          <PaymentStatusBadge status={order.paymentStatus} />
        </div>
      </header>

      {/* Summary card */}
      <section className="rounded-[1.5rem] border border-brand-border bg-brand-surface p-4 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_24px_56px_-36px_rgba(36,19,47,0.4)] sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <div className="relative h-40 w-full shrink-0 overflow-hidden rounded-[1.1rem] bg-[#efeaf2] sm:h-[124px] sm:w-[156px]">
            {listing?.image ? (
              <Image
                src={listing.image}
                alt=""
                fill
                sizes="(min-width: 640px) 156px, 100vw"
                unoptimized
                className="object-cover"
              />
            ) : (
              <div className="grid size-full place-items-center text-brand-muted">
                <ImageOff className="size-7" aria-hidden />
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-xl font-semibold tracking-[-0.02em] text-brand-plum">
                {listing?.title || "Bechedaw order"}
              </h2>
              <span className="font-display text-2xl font-bold tracking-[-0.03em] text-brand-plum">
                {formatPrice(order.amount)}
              </span>
            </div>
            <p className="mt-1 text-xs text-brand-muted">
              {order.currency} {"\u00b7"} Quantity 1
            </p>
            <dl className="mt-4 grid gap-3 rounded-2xl bg-brand-cream/70 p-3.5 text-[13px] leading-relaxed sm:grid-cols-2">
              <div>
                <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
                  Seller
                </dt>
                <dd className="mt-1 text-brand-plum">
                  {seller?.businessName || seller?.name || "Bechedaw seller"}
                  {seller?.email ? (
                    <span className="block break-all text-xs text-brand-muted">{seller.email}</span>
                  ) : null}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
                  Payment
                </dt>
                <dd className="mt-1 text-brand-plum">
                  {order.paymentStatus === "paid"
                    ? `${formatPrice(order.payment?.amount ?? order.amount)} paid by ${paymentMethodLabel(order.payment?.method ?? "card").toLowerCase()}`
                    : order.paymentStatus === "refunded"
                      ? "Refunded to your original payment method"
                      : order.paymentStatus === "failed"
                        ? "Payment failed — no money was taken"
                        : "Not paid yet"}
                  {order.paidAt ? (
                    <span className="block text-xs text-brand-muted">
                      {formatDateTime(order.paidAt)}
                    </span>
                  ) : null}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
                  Delivery address
                </dt>
                <dd className="mt-1 whitespace-pre-line text-brand-plum">
                  {order.shippingAddress || "Not provided"}
                </dd>
              </div>
              {order.payment?.transactionId ? (
                <div className="sm:col-span-2">
                  <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
                    Transaction ID
                  </dt>
                  <dd className="mt-1 break-all font-mono text-xs text-brand-plum">
                    {order.payment.transactionId}
                  </dd>
                </div>
              ) : null}
              {order.trackingNote ? (
                <div className="sm:col-span-2">
                  <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
                    Seller&apos;s handover note
                  </dt>
                  <dd className="mt-1 flex items-start gap-2 rounded-xl border border-brand-violet/20 bg-brand-violet/5 px-3 py-2 text-xs leading-relaxed text-brand-plum">
                    <Package className="mt-0.5 size-3.5 shrink-0 text-brand-violet" aria-hidden />
                    {order.trackingNote}
                  </dd>
                </div>
              ) : null}
            </dl>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => downloadReceipt(order)}
            className="h-10 rounded-full border-brand-border bg-brand-surface px-4 text-[13px] font-semibold text-brand-plum hover:bg-brand-cream hover:text-brand-plum"
          >
            <Download className="size-4" aria-hidden />
            Download receipt
          </Button>
          {canManage ? (
            <>
              <Button
                type="button"
                onClick={resumeCheckout}
                disabled={busy !== null}
                className="h-10 rounded-full bg-brand-plum px-4 text-[13px] font-semibold text-brand-cream hover:bg-brand-plum/90"
              >
                {busy === "resume" ? (
                  <LoaderCircle className="size-4 animate-spin" aria-hidden />
                ) : (
                  <CreditCard className="size-4" aria-hidden />
                )}
                Complete payment
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCancelOpen(true)}
                disabled={busy !== null}
                className="h-10 rounded-full border-[#fecdca] bg-brand-surface px-4 text-[13px] font-semibold text-[#b42318] hover:bg-[#fef3f2] hover:text-[#912018]"
              >
                <X className="size-4" aria-hidden />
                Cancel order
              </Button>
            </>
          ) : canDeliver ? (
            <Button
              type="button"
              onClick={() => setDeliverOpen(true)}
              disabled={busy !== null}
              className="h-10 rounded-full bg-brand-plum px-4 text-[13px] font-semibold text-brand-cream hover:bg-brand-plum/90"
            >
              <PackageCheck className="size-4" aria-hidden />
              Mark as delivered
            </Button>
          ) : null}
        </div>
      </section>

      {/* Timeline */}
      <section className="rounded-[1.5rem] border border-brand-border bg-brand-surface p-5 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_24px_56px_-36px_rgba(36,19,47,0.4)]">
        <h2 className="font-display text-lg font-semibold tracking-[-0.02em] text-brand-plum">
          Delivery timeline
        </h2>
        <ol className="mt-5 space-y-0">
          {timeline.map((step, index) => {
            const Icon = step.icon;
            const last = index === timeline.length - 1;
            return (
              <li key={step.label} className="relative flex gap-3.5 pb-6 last:pb-0">
                {!last ? (
                  <span
                    aria-hidden
                    className={cn(
                      "absolute left-[17px] top-9 h-[calc(100%-24px)] w-px",
                      step.done ? "bg-brand-violet/35" : "bg-brand-border"
                    )}
                  />
                ) : null}
                <span
                  className={cn(
                    "relative z-10 grid size-9 shrink-0 place-items-center rounded-full border",
                    step.done
                      ? "border-brand-plum bg-brand-plum text-brand-lime"
                      : "border-brand-border bg-brand-cream text-brand-muted"
                  )}
                  aria-hidden
                >
                  <Icon className="size-4" />
                </span>
                <div className="min-w-0 pt-1">
                  <p
                    className={cn(
                      "text-sm font-semibold",
                      step.done ? "text-brand-plum" : "text-brand-muted"
                    )}
                  >
                    {step.label}
                  </p>
                  <p className="mt-1 text-[13px] leading-relaxed text-brand-muted">{step.detail}</p>
                  {step.at ? (
                    <p className="mt-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-brand-muted">
                      {formatDateTime(step.at)}
                    </p>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      {/* Review */}
      {order.review ? (
        <section className="rounded-[1.5rem] border border-brand-plum/10 bg-brand-lime/25 p-5">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-plum">
              <BadgeCheck className="size-3.5" aria-hidden />
              Your verified review
            </span>
            <StarRating
              value={order.review.rating}
              size="sm"
              label={`You rated this order ${order.review.rating} out of 5 stars`}
            />
            {order.review.createdAt ? (
              <span className="text-xs text-brand-muted">{formatDateTime(order.review.createdAt)}</span>
            ) : null}
          </div>
          <p className="mt-2 whitespace-pre-line break-words text-sm leading-relaxed text-brand-plum/90">
            {order.review.comment}
          </p>
        </section>
      ) : canReview ? (
        <section className="flex flex-col gap-3 rounded-[1.5rem] border border-brand-border bg-brand-surface p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold tracking-[-0.02em] text-brand-plum">
              How did your purchase go?
            </h2>
            <p className="mt-1 text-[13px] leading-relaxed text-brand-muted">
              Leave a verified review to help other buyers and support this seller.
            </p>
          </div>
          <Button
            type="button"
            onClick={() => setReviewOpen(order)}
            className="h-10 shrink-0 rounded-full bg-brand-plum px-4 text-[13px] font-semibold text-brand-cream hover:bg-brand-plum/90"
          >
            <Star className="size-4" aria-hidden />
            Leave a review
          </Button>
        </section>
      ) : null}

      <Dialog open={cancelOpen} onOpenChange={(open) => !busy && setCancelOpen(open)}>
        <DialogContent className="rounded-[1.5rem] border border-brand-border bg-brand-surface p-6 text-brand-plum shadow-[0_32px_64px_-24px_rgba(36,19,47,0.5)] sm:max-w-md">
          <DialogHeader className="text-left">
            <DialogTitle className="font-display text-xl font-semibold tracking-[-0.02em] text-brand-plum">
              Cancel this order?
            </DialogTitle>
            <DialogDescription className="text-sm leading-relaxed text-brand-muted">
              This unpaid checkout will be closed so no payment can be taken. The listing stays
              available for other buyers.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-2 flex-row justify-end gap-2 border-0 bg-transparent p-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setCancelOpen(false)}
              disabled={busy === "cancel"}
              className="h-10 rounded-full border-brand-border bg-brand-surface px-4 text-[13px] font-semibold text-brand-plum hover:bg-brand-cream hover:text-brand-plum"
            >
              Keep order
            </Button>
            <Button
              type="button"
              onClick={confirmCancel}
              disabled={busy === "cancel"}
              className="h-10 rounded-full bg-[#b42318] px-4 text-[13px] font-semibold text-white hover:bg-[#912018]"
            >
              {busy === "cancel" ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden />
              ) : (
                <X className="size-4" aria-hidden />
              )}
              Cancel order
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deliverOpen} onOpenChange={(open) => !busy && setDeliverOpen(open)}>
        <DialogContent className="rounded-[1.5rem] border border-brand-border bg-brand-surface p-6 text-brand-plum shadow-[0_32px_64px_-24px_rgba(36,19,47,0.5)] sm:max-w-md">
          <DialogHeader className="text-left">
            <DialogTitle className="font-display text-xl font-semibold tracking-[-0.02em] text-brand-plum">
              Confirm delivery?
            </DialogTitle>
            <DialogDescription className="text-sm leading-relaxed text-brand-muted">
              Confirm that &ldquo;{order.listing?.title || "this item"}&rdquo; has arrived. This
              marks the order as delivered and lets you leave a verified review.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-2 flex-row justify-end gap-2 border-0 bg-transparent p-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeliverOpen(false)}
              disabled={busy === "deliver"}
              className="h-10 rounded-full border-brand-border bg-brand-surface px-4 text-[13px] font-semibold text-brand-plum hover:bg-brand-cream hover:text-brand-plum"
            >
              Not yet
            </Button>
            <Button
              type="button"
              onClick={confirmDeliver}
              disabled={busy === "deliver"}
              className="h-10 rounded-full bg-brand-plum px-4 text-[13px] font-semibold text-brand-cream hover:bg-brand-plum/90"
            >
              {busy === "deliver" ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden />
              ) : (
                <PackageCheck className="size-4" aria-hidden />
              )}
              Yes, it arrived
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ReviewDialog
        key={reviewOpen?.id ?? "review-closed"}
        order={reviewOpen}
        onClose={() => setReviewOpen(null)}
        onCompleted={completeReview}
      />
    </div>
  );
}
