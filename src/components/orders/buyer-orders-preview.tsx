"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  CreditCard,
  ImageOff,
  RefreshCw,
  ShoppingBag,
  TriangleAlert,
} from "lucide-react";
import {
  DashboardStatePanel,
  OrderStatusBadge,
  PaymentStatusBadge,
} from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import {
  authFetch,
  describeApiError,
  normalizeOrdersPayload,
  type OrdersResult,
} from "@/lib/dashboard-api";
import { formatDateTime, formatOrderRef, formatPrice, pluralize } from "@/lib/format";

const PREVIEW_LIMIT = 3;

interface PreviewState {
  key: string;
  data: OrdersResult | null;
  error: string | null;
}

/**
 * Live snapshot of the buyer's three most recent orders on the overview page:
 * pending-payment nudge, statuses and a link into the full order history.
 */
export function BuyerOrdersPreview() {
  const [reloadToken, setReloadToken] = useState(0);
  const [state, setState] = useState<PreviewState | null>(null);
  const requestKey = `preview#${reloadToken}`;

  useEffect(() => {
    let cancelled = false;
    authFetch<unknown>(`/orders?page=1&limit=${PREVIEW_LIMIT}`).then((res) => {
      if (cancelled) return;
      if (!res.ok) {
        setState({
          key: requestKey,
          data: null,
          error:
            res.status === 403
              ? "Order history is only available to buyer accounts."
              : describeApiError(res, "We couldn't load your recent orders right now."),
        });
        return;
      }
      setState({
        key: requestKey,
        data: normalizeOrdersPayload(res.data),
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
      <div aria-label="Loading your recent orders" className="space-y-3">
        {[0, 1, 2].map((item) => (
          <div
            key={item}
            className="h-[92px] animate-pulse rounded-[1.4rem] border border-brand-border bg-brand-surface"
          />
        ))}
      </div>
    );
  }

  if (error || !data) {
    return (
      <DashboardStatePanel
        icon={TriangleAlert}
        tone="danger"
        title="We couldn't load your recent orders"
        text={error || "Something went wrong while fetching your orders."}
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

  if (data.orders.length === 0) {
    return (
      <DashboardStatePanel
        icon={ShoppingBag}
        title="No orders yet"
        text="When you buy something on Bechedaw, your receipt, the seller's handover updates and delivery progress will appear here."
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
    );
  }

  const pending = data.counts.pending;
  const shown = data.orders.length;

  return (
    <div className="space-y-3.5">
      {pending > 0 ? (
        <div className="flex flex-col gap-3 rounded-[1.4rem] border border-[#f5d9a8] bg-[#fff6e5] p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2.5 text-[13px] leading-relaxed text-[#b54708]">
            <CreditCard className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>
              <strong className="font-semibold">
                {pluralize(pending, "order")} awaiting payment.
              </strong>{" "}
              Complete checkout to confirm the purchase, or cancel it so no payment can be taken.
            </span>
          </p>
          <Button
            asChild
            variant="outline"
            className="h-10 shrink-0 rounded-full border-[#f5d9a8] bg-brand-surface px-4 text-[13px] font-semibold text-[#b54708] hover:bg-[#fff6e5] hover:text-[#912018]"
          >
            <Link href="/dashboard/user/orders">Review orders</Link>
          </Button>
        </div>
      ) : null}

      <ul aria-label="Recent orders" className="space-y-3">
        {data.orders.map((order) => {
          const listing = order.listing;
          return (
            <li
              key={order.id}
              className="rounded-[1.4rem] border border-brand-border bg-brand-surface p-3.5 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_20px_44px_-34px_rgba(36,19,47,0.4)] sm:p-4"
            >
              <div className="flex items-center gap-3.5">
                <span className="relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl bg-[#efeaf2] text-brand-muted sm:size-[72px]">
                  {listing?.image ? (
                    <Image
                      src={listing.image}
                      alt=""
                      fill
                      sizes="72px"
                      unoptimized
                      className="object-cover"
                    />
                  ) : (
                    <ImageOff className="size-5" aria-hidden />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <OrderStatusBadge status={order.status} />
                    <PaymentStatusBadge status={order.paymentStatus} />
                    <span className="ml-0.5 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-brand-muted">
                      {formatOrderRef(order.id)}
                    </span>
                  </div>
                  <h3 className="mt-1.5 truncate font-display text-[1.02rem] font-semibold tracking-[-0.015em] text-brand-plum">
                    {listing?.title || "Bechedaw order"}
                  </h3>
                  <p className="mt-0.5 text-xs text-brand-muted">
                    Placed {formatDateTime(order.createdAt) || "just now"}
                    {order.seller
                      ? ` \u00b7 ${order.seller.businessName || order.seller.name || "Bechedaw seller"}`
                      : ""}
                  </p>
                </div>
                <span className="shrink-0 font-display text-[1.05rem] font-bold tracking-[-0.02em] text-brand-plum">
                  {formatPrice(order.amount)}
                </span>
              </div>
            </li>
          );
        })}
      </ul>

      <p className="px-1 text-xs text-brand-muted">
        Showing {shown} most recent {shown === 1 ? "order" : "orders"} of{" "}
        {data.pagination.total}.{" "}
        <Link
          href="/dashboard/user/orders"
          className="font-semibold text-brand-violet underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
        >
          See every order and its receipt
        </Link>
        .
      </p>
    </div>
  );
}
