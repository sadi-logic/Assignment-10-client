"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  ImageOff,
  LoaderCircle,
  LogIn,
  RefreshCw,
  RotateCcw,
  TriangleAlert,
} from "lucide-react";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { useSession } from "@/lib/auth-client";
import {
  authFetch,
  describeApiError,
  normalizeOrder,
  type MarketplaceOrder,
} from "@/lib/dashboard-api";
import { formatDateTime, formatOrderRef, formatPrice } from "@/lib/format";

/** How many times the success page re-checks a still-unpaid session automatically. */
const AUTO_RETRIES = 5;
const RETRY_DELAY_MS = 2200;
const SESSION_ID_RE = /^cs_[A-Za-z0-9_]+$/;

type ConfirmStatus = "confirmed" | "refunded" | "unpaid" | "error";

interface ConfirmResult {
  key: string;
  status: ConfirmStatus;
  order: MarketplaceOrder | null;
  message: string;
  canRetry: boolean;
  signInRequired?: boolean;
}

const PRIMARY =
  "group h-11 rounded-full bg-brand-plum px-5 text-sm font-semibold text-brand-cream hover:bg-brand-plum/90";
const OUTLINE =
  "h-11 rounded-full border-brand-border bg-brand-surface px-5 text-sm font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-cream hover:text-brand-plum";
const CARD =
  "mx-auto max-w-2xl rounded-[1.9rem] border border-brand-border bg-brand-surface p-6 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_34px_70px_-44px_rgba(36,19,47,0.5)] sm:p-10";

function methodLabel(method: string): string {
  const key = method.trim().toLowerCase();
  if (!key || key === "card") return "card";
  return key.replace(/[_-]+/g, " ");
}

function maskedRef(transactionId: string): string {
  if (!transactionId) return "";
  return transactionId.length > 12 ? `\u2026${transactionId.slice(-12)}` : transactionId;
}

function paymentLine(order: MarketplaceOrder): string {
  if (order.paymentStatus === "paid") {
    return `${formatPrice(order.payment?.amount ?? order.amount)} paid by ${methodLabel(
      order.payment?.method ?? "card"
    )}${order.paidAt ? ` on ${formatDateTime(order.paidAt)}` : ""}`;
  }
  if (order.paymentStatus === "refunded") {
    return "Refunded in full to your original payment method";
  }
  if (order.paymentStatus === "failed") {
    return "Payment failed \u2014 no money was taken";
  }
  return "No payment has been taken yet";
}

/**
 * Success-page confirmation. Never trusts the URL alone: it asks the API to
 * verify the Checkout Session with Stripe, retrying briefly while a just-paid
 * session settles, then renders the confirmed (or auto-refunded) order.
 */
export function CheckoutSuccess({ sessionId }: { sessionId: string }) {
  const { data: session, isPending } = useSession();
  const userId = session?.user?.id ?? "";
  const role = String(session?.user?.role ?? "").toLowerCase();
  const ordersHref = role === "seller" ? "/dashboard/seller/orders" : "/dashboard/user/orders";
  const sessionIdValid = SESSION_ID_RE.test(sessionId);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<ConfirmResult | null>(null);
  const requestKey = `${sessionId}#${attempt}`;

  useEffect(() => {
    if (isPending || !userId || !sessionIdValid) return;

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let tries = 0;

    const run = () => {
      authFetch<{ order?: unknown; outcome?: string }>("/payments/confirm", {
        method: "POST",
        body: JSON.stringify({ sessionId }),
      }).then((res) => {
        if (cancelled) return;

        if (res.ok) {
          const outcome = typeof res.data?.outcome === "string" ? res.data.outcome : "";
          const order = normalizeOrder(res.data?.order);
          if (outcome === "confirmed" || outcome === "already-confirmed") {
            setResult({
              key: requestKey,
              status: "confirmed",
              order,
              message: res.message || "Payment received. Your order is confirmed.",
              canRetry: false,
            });
          } else if (outcome === "refunded-duplicate" || outcome === "refunded-unavailable") {
            setResult({
              key: requestKey,
              status: "refunded",
              order,
              message:
                res.message ||
                "This payment was refunded automatically in full. You haven't been charged.",
              canRetry: false,
            });
          } else {
            setResult({
              key: requestKey,
              status: "error",
              order,
              message:
                res.message || "We couldn't match this payment to your order. Please contact support.",
              canRetry: false,
            });
          }
          return;
        }

        if (res.status === 409) {
          if (tries < AUTO_RETRIES) {
            tries += 1;
            timer = setTimeout(run, RETRY_DELAY_MS);
            return;
          }
          setResult({
            key: requestKey,
            status: "unpaid",
            order: normalizeOrder(res.data?.order),
            message:
              res.message ||
              "Payment hasn't been completed yet. If you just paid, give it a few seconds and check again.",
            canRetry: true,
          });
          return;
        }

        if (res.status === 401) {
          setResult({
            key: requestKey,
            status: "error",
            order: null,
            message: "Your session has expired. Please log in again to confirm this order.",
            canRetry: false,
            signInRequired: true,
          });
          return;
        }

        setResult({
          key: requestKey,
          status: "error",
          order: normalizeOrder(res.data?.order),
          message: describeApiError(
            res,
            "We couldn't confirm this payment just now. Please try again."
          ),
          canRetry: res.status === 0 || res.status >= 500,
        });
      });
    };

    run();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [isPending, userId, sessionIdValid, sessionId, requestKey]);

  const nextPath = sessionId
    ? `/checkout/success?session_id=${encodeURIComponent(sessionId)}`
    : "/checkout/success";

  if (isPending) {
    return <ConfirmingState />;
  }

  if (!session?.user) {
    return (
      <div className={CARD}>
        <div className="flex flex-col items-center text-center">
          <span
            className="grid size-14 place-items-center rounded-2xl bg-brand-cream text-brand-violet"
            aria-hidden
          >
            <LogIn className="size-6" />
          </span>
          <span className="eyebrow mt-5">Order confirmation</span>
          <h1 className="mt-3 font-display text-[1.7rem] font-bold leading-[1.1] tracking-[-0.035em] text-brand-plum sm:text-[2rem]">
            Log in to see your order confirmation
          </h1>
          <p className="mt-3 max-w-md text-[15px] leading-relaxed text-brand-muted">
            Sign in with the buyer account you used at checkout so we can match this payment to
            your order and show you the receipt.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
            <Button asChild className={PRIMARY}>
              <Link href={`/login?next=${encodeURIComponent(nextPath)}`}>
                <LogIn className="size-4" aria-hidden />
                Log in to continue
              </Link>
            </Button>
            <Button asChild variant="outline" className={OUTLINE}>
              <Link href="/listings">Browse listings</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (!sessionIdValid) {
    return (
      <div className={CARD}>
        <div className="flex flex-col items-center text-center">
          <span
            className="grid size-14 place-items-center rounded-2xl bg-[#fef3f2] text-[#b42318]"
            aria-hidden
          >
            <TriangleAlert className="size-6" />
          </span>
          <span className="eyebrow mt-5">Order confirmation</span>
          <h1 className="mt-3 font-display text-[1.7rem] font-bold leading-[1.1] tracking-[-0.035em] text-brand-plum sm:text-[2rem]">
            This confirmation link is incomplete
          </h1>
          <p className="mt-3 max-w-md text-[15px] leading-relaxed text-brand-muted">
            The link is missing its payment reference. If you completed a payment, you can check
            its status any time from your orders.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
            <Button asChild className={PRIMARY}>
              <Link href={ordersHref}>
                View my orders
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </Button>
            <Button asChild variant="outline" className={OUTLINE}>
              <Link href="/listings">Browse listings</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const current = result?.key === requestKey ? result : null;
  if (!current) {
    return <ConfirmingState />;
  }

  if (current.status === "confirmed") {
    return (
      <div className={CARD} role="status" aria-live="polite">
        <div className="flex flex-col items-center text-center">
          <span
            className="grid size-16 place-items-center rounded-2xl bg-brand-lime text-brand-plum shadow-[0_18px_34px_-18px_rgba(36,19,47,0.55)]"
            aria-hidden
          >
            <CheckCircle2 className="size-8" />
          </span>
          <span className="eyebrow mt-5">Order confirmed</span>
          <h1 className="mt-3 font-display text-[1.8rem] font-bold leading-[1.08] tracking-[-0.035em] text-brand-plum sm:text-[2.15rem]">
            Payment received. Your order is confirmed.
          </h1>
          <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-brand-muted">
            Thanks for shopping second-hand. The seller has been notified and will prepare your
            item for handover {"\u2014"} you can follow every step from your orders.
          </p>
        </div>

        {current.order ? <OrderSummary order={current.order} /> : null}

        <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
          <Button asChild className={PRIMARY}>
            <Link href={ordersHref}>
              Track this order
              <ArrowRight
                className="size-4 transition-transform duration-300 group-hover:translate-x-0.5"
                aria-hidden
              />
            </Link>
          </Button>
          <Button asChild variant="outline" className={OUTLINE}>
            <Link href="/listings">Keep browsing</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (current.status === "refunded") {
    return (
      <div className={CARD} role="status" aria-live="polite">
        <div className="flex flex-col items-center text-center">
          <span
            className="grid size-16 place-items-center rounded-2xl bg-[#fff6e5] text-[#b54708]"
            aria-hidden
          >
            <RotateCcw className="size-7" />
          </span>
          <span className="eyebrow mt-5">Payment refunded</span>
          <h1 className="mt-3 font-display text-[1.8rem] font-bold leading-[1.08] tracking-[-0.035em] text-brand-plum sm:text-[2.15rem]">
            This payment has been refunded in full.
          </h1>
          <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-brand-muted">
            {current.message}
          </p>
        </div>

        {current.order ? <OrderSummary order={current.order} /> : null}

        <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
          <Button asChild className={PRIMARY}>
            <Link href={ordersHref}>
              View my orders
              <ArrowRight
                className="size-4 transition-transform duration-300 group-hover:translate-x-0.5"
                aria-hidden
              />
            </Link>
          </Button>
          <Button asChild variant="outline" className={OUTLINE}>
            <Link href="/listings">Browse available listings</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (current.status === "unpaid") {
    return (
      <div className={CARD} role="status" aria-live="polite">
        <div className="flex flex-col items-center text-center">
          <span
            className="grid size-16 place-items-center rounded-2xl bg-[#fff6e5] text-[#b54708]"
            aria-hidden
          >
            <Clock3 className="size-7" />
          </span>
          <span className="eyebrow mt-5">Payment still pending</span>
          <h1 className="mt-3 font-display text-[1.8rem] font-bold leading-[1.08] tracking-[-0.035em] text-brand-plum sm:text-[2.15rem]">
            We haven&apos;t received the payment yet.
          </h1>
          <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-brand-muted">
            {current.message} If you completed payment, Stripe can take a few seconds to settle
            {" \u2014 "}check again below. If you closed the payment page, no money was taken.
          </p>
        </div>

        {current.order ? <OrderSummary order={current.order} /> : null}

        <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
          {current.canRetry ? (
            <Button
              type="button"
              onClick={() => setAttempt((value) => value + 1)}
              className={PRIMARY}
            >
              <RefreshCw className="size-4" aria-hidden />
              Check again
            </Button>
          ) : null}
          <Button asChild variant="outline" className={OUTLINE}>
            <Link href={ordersHref}>View my orders</Link>
          </Button>
        </div>
        <p className="mt-4 text-center text-xs leading-relaxed text-brand-muted">
          Changed your mind? You can cancel an unpaid order from{" "}
          <Link
            href={ordersHref}
            className="font-semibold text-brand-violet underline-offset-4 hover:underline"
          >
            My orders
          </Link>
          , or finish paying from there.
        </p>
      </div>
    );
  }

  return (
    <div className={CARD} role="alert">
      <div className="flex flex-col items-center text-center">
        <span
          className="grid size-16 place-items-center rounded-2xl bg-[#fef3f2] text-[#b42318]"
          aria-hidden
        >
          <TriangleAlert className="size-7" />
        </span>
        <span className="eyebrow mt-5">Order confirmation</span>
        <h1 className="mt-3 font-display text-[1.8rem] font-bold leading-[1.08] tracking-[-0.035em] text-brand-plum sm:text-[2.15rem]">
          We couldn&apos;t confirm this order
        </h1>
        <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-brand-muted">
          {current.message}
        </p>
      </div>

      {current.order ? <OrderSummary order={current.order} /> : null}

      <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
        {current.signInRequired ? (
          <Button asChild className={PRIMARY}>
            <Link href={`/login?next=${encodeURIComponent(nextPath)}`}>
              <LogIn className="size-4" aria-hidden />
              Log in again
            </Link>
          </Button>
        ) : current.canRetry ? (
          <Button
            type="button"
            onClick={() => setAttempt((value) => value + 1)}
            className={PRIMARY}
          >
            <RefreshCw className="size-4" aria-hidden />
            Try again
          </Button>
        ) : null}
        <Button asChild variant="outline" className={OUTLINE}>
          <Link href={ordersHref}>View my orders</Link>
        </Button>
        <Button asChild variant="outline" className={OUTLINE}>
          <Link href="/listings">Browse listings</Link>
        </Button>
      </div>
    </div>
  );
}

function ConfirmingState() {
  return (
    <div className={CARD} role="status" aria-live="polite">
      <div className="flex flex-col items-center py-4 text-center">
        <span
          className="grid size-16 place-items-center rounded-2xl bg-brand-cream text-brand-violet"
          aria-hidden
        >
          <LoaderCircle className="size-7 animate-spin" />
        </span>
        <span className="eyebrow mt-5">Securing your order</span>
        <h1 className="mt-3 font-display text-[1.7rem] font-bold leading-[1.1] tracking-[-0.035em] text-brand-plum sm:text-[2rem]">
          Confirming your payment with Stripe
        </h1>
        <p className="mt-3 max-w-md text-[15px] leading-relaxed text-brand-muted">
          This usually takes just a few seconds. Please keep this tab open {"\u2014"} we&apos;ll
          show your receipt as soon as the payment is verified.
        </p>
        <div aria-hidden className="mt-7 w-full max-w-md space-y-2.5">
          <div className="h-20 animate-pulse rounded-2xl bg-brand-cream/80" />
          <div className="h-24 animate-pulse rounded-2xl bg-brand-cream/60" />
        </div>
      </div>
    </div>
  );
}

function OrderSummary({ order }: { order: MarketplaceOrder }) {
  const listing = order.listing;
  const sellerLabel =
    order.seller?.businessName || order.seller?.name || "Bechedaw community seller";
  const paymentRef = maskedRef(order.payment?.transactionId ?? "");

  return (
    <section
      aria-label="Order summary"
      className="mt-7 overflow-hidden rounded-[1.35rem] border border-brand-border bg-brand-cream/40"
    >
      <div className="flex items-center gap-3.5 border-b border-brand-border bg-brand-surface p-4">
        <span
          className="relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl bg-[#efeaf2] text-brand-muted"
          aria-hidden
        >
          {listing?.image ? (
            <Image
              src={listing.image}
              alt=""
              fill
              sizes="64px"
              unoptimized
              className="object-cover"
            />
          ) : (
            <ImageOff className="size-5" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-brand-plum">
            {listing?.title || "Your Bechedaw order"}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <OrderStatusBadge status={order.status} />
            <PaymentStatusBadge status={order.paymentStatus} />
          </div>
        </div>
        <p className="shrink-0 font-display text-xl font-bold tracking-[-0.02em] text-brand-plum">
          {formatPrice(order.amount)}
        </p>
      </div>

      <dl className="grid gap-x-6 gap-y-4 p-4 text-sm sm:grid-cols-2 sm:p-5">
        <div>
          <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
            Order reference
          </dt>
          <dd className="mt-1 font-mono text-[13px] font-semibold tracking-wide text-brand-plum">
            {formatOrderRef(order.id)}
          </dd>
        </div>
        <div>
          <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
            Seller
          </dt>
          <dd className="mt-1 text-[13.5px] font-medium text-brand-plum">{sellerLabel}</dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
            Delivery address
          </dt>
          <dd className="mt-1 whitespace-pre-line text-[13.5px] leading-relaxed text-brand-plum">
            {order.shippingAddress || "Not provided"}
          </dd>
        </div>
        <div>
          <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
            Payment
          </dt>
          <dd className="mt-1 text-[13.5px] leading-relaxed font-medium text-brand-plum">
            {paymentLine(order)}
            {paymentRef ? (
              <span className="mt-0.5 block font-mono text-[11px] font-normal text-brand-muted">
                Receipt ref {paymentRef}
              </span>
            ) : null}
          </dd>
        </div>
        <div>
          <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
            Placed
          </dt>
          <dd className="mt-1 text-[13.5px] font-medium text-brand-plum">
            {formatDateTime(order.createdAt) || "Just now"}
          </dd>
        </div>
      </dl>
    </section>
  );
}
