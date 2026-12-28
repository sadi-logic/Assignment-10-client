"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock3,
  ImageOff,
  LoaderCircle,
  Mail,
  Package,
  RefreshCw,
  Search,
  ShieldCheck,
  Truck,
  TriangleAlert,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Pagination } from "@/components/dashboard/pagination";
import {
  DashboardHeader,
  DashboardStatePanel,
  OrderStatusBadge,
  PaymentStatusBadge,
  StatCard,
  TEXTAREA_CLASS,
} from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  authFetch,
  describeApiError,
  normalizeSellerOrdersPayload,
  type MarketplaceOrder,
  type OrderStatusFilter,
  type SellerOrdersResult,
} from "@/lib/dashboard-api";
import { formatDateTime, formatOrderRef, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

const PAGE_LIMIT = 6;
const NOTE_MAX = 300;

const TABS: { value: OrderStatusFilter; label: string }[] = [
  { value: "all", label: "All sales" },
  { value: "confirmed", label: "Confirmed" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "pending", label: "Awaiting payment" },
  { value: "cancelled", label: "Cancelled" },
  { value: "refunded", label: "Refunded" },
];

const PRIMARY =
  "group h-11 rounded-full bg-brand-plum px-5 text-sm font-semibold text-brand-cream hover:bg-brand-plum/90";
const OUTLINE =
  "h-11 rounded-full border-brand-border bg-brand-surface px-5 text-sm font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-cream hover:text-brand-plum";

interface OrdersState {
  key: string;
  data: SellerOrdersResult | null;
  error: string | null;
}

function statusCopy(order: MarketplaceOrder): string {
  switch (order.status) {
    case "pending":
      return "Awaiting payment from the buyer. Please don't hand the item over until payment is confirmed.";
    case "confirmed":
      return "Payment received. Prepare the item, then mark it as shipped once it's on its way or handed over.";
    case "shipped":
      return order.shippedAt
        ? `Handed over on ${formatDateTime(order.shippedAt)}. Mark it delivered once the buyer has received it.`
        : "Handed over to the buyer or their courier. Mark it delivered once they've received it.";
    case "delivered":
      return order.deliveredAt
        ? `Delivered on ${formatDateTime(order.deliveredAt)}. This order is complete and the buyer can now leave a review.`
        : "Delivered. This order is complete and the buyer can now leave a review.";
    case "cancelled":
      return order.paymentStatus === "refunded"
        ? "Cancelled \u2014 the item was already sold before this payment arrived, so the buyer was refunded automatically. Don't hand anything over."
        : "Cancelled before payment. No money changed hands and there's nothing to hand over.";
    case "refunded":
      return "Refunded in full to the buyer. Please don't hand over this item.";
    default:
      return "";
  }
}

function paymentLine(order: MarketplaceOrder): string {
  if (order.paymentStatus === "paid") {
    const amount = order.payment?.amount ?? order.amount;
    return `${formatPrice(amount)} paid${order.paidAt ? ` ${formatDateTime(order.paidAt)}` : ""}`;
  }
  if (order.paymentStatus === "refunded") return "Refunded to the buyer";
  if (order.paymentStatus === "failed") return "Payment failed \u2014 no money taken";
  return "Not paid";
}

/**
 * Seller fulfilment queue backed by `/api/seller/orders`: live paid-sales
 * totals, status tabs with counts, buyer/listing search and the paid-order
 * handover flow (mark shipped with an optional note, then mark delivered).
 */
export function SellerOrdersManager() {
  const [status, setStatus] = useState<OrderStatusFilter>("all");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [reloadToken, setReloadToken] = useState(0);
  const [result, setResult] = useState<OrdersState | null>(null);

  const [shipTarget, setShipTarget] = useState<MarketplaceOrder | null>(null);
  const [trackingNote, setTrackingNote] = useState("");
  const [shipError, setShipError] = useState<string | null>(null);
  const [shipping, setShipping] = useState(false);

  const [deliverTarget, setDeliverTarget] = useState<MarketplaceOrder | null>(null);
  const [deliverError, setDeliverError] = useState<string | null>(null);
  const [delivering, setDelivering] = useState(false);

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("limit", String(PAGE_LIMIT));
    if (status !== "all") params.set("status", status);
    if (search) params.set("search", search);
    return params.toString();
  }, [page, search, status]);

  const requestKey = `${queryString}#${reloadToken}`;

  useEffect(() => {
    let cancelled = false;
    authFetch<unknown>(`/seller/orders?${queryString}`).then((res) => {
      if (cancelled) return;
      if (!res.ok) {
        setResult({
          key: requestKey,
          data: null,
          error:
            res.status === 403
              ? "Order tools are only available to approved seller accounts."
              : describeApiError(res, "We couldn't load your sales right now."),
        });
        return;
      }
      setResult({
        key: requestKey,
        data: normalizeSellerOrdersPayload(res.data),
        error: null,
      });
    });
    return () => {
      cancelled = true;
    };
  }, [queryString, requestKey]);

  const loading = result?.key !== requestKey;
  const data = result?.key === requestKey ? result.data : null;
  const error = result?.key === requestKey ? result.error : null;
  const summary = result?.data ?? null;
  const counts = summary?.counts ?? null;
  const hasFilters = search !== "" || status !== "all";

  const retry = () => setReloadToken((token) => token + 1);

  const changeStatus = (next: OrderStatusFilter) => {
    if (next === status) return;
    setStatus(next);
    setPage(1);
  };

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSearch(searchInput.trim());
    setPage(1);
  };

  const clearFilters = () => {
    setSearchInput("");
    setSearch("");
    setStatus("all");
    setPage(1);
  };

  const refreshAfter = (leavesView: boolean) => {
    if (leavesView && data !== null && data.orders.length === 1) {
      setPage((current) => Math.max(1, current - 1));
    } else {
      retry();
    }
  };

  const openShip = (order: MarketplaceOrder) => {
    setShipTarget(order);
    setTrackingNote("");
    setShipError(null);
  };

  const submitShip = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!shipTarget || shipping) return;

    const note = trackingNote.trim();
    if (note.length > NOTE_MAX) {
      setShipError(`Keep the handover note under ${NOTE_MAX} characters (${note.length}/${NOTE_MAX}).`);
      return;
    }

    setShipError(null);
    setShipping(true);
    const res = await authFetch(`/seller/orders/${shipTarget.id}`, {
      method: "PATCH",
      body: JSON.stringify({ action: "ship", trackingNote: note || undefined }),
    });
    setShipping(false);

    if (!res.ok) {
      setShipError(describeApiError(res, "We couldn't mark this order as shipped. Please try again."));
      retry();
      return;
    }

    toast.success(res.message || "Order marked as shipped.", {
      description: "The buyer can now follow the handover from their orders page.",
    });
    const leavesView = status !== "all" && status !== "shipped";
    setShipTarget(null);
    refreshAfter(leavesView);
  };

  const openDeliver = (order: MarketplaceOrder) => {
    setDeliverTarget(order);
    setDeliverError(null);
  };

  const confirmDeliver = async () => {
    if (!deliverTarget || delivering) return;
    setDeliverError(null);
    setDelivering(true);
    const res = await authFetch(`/seller/orders/${deliverTarget.id}`, {
      method: "PATCH",
      body: JSON.stringify({ action: "deliver" }),
    });
    setDelivering(false);

    if (!res.ok) {
      setDeliverError(describeApiError(res, "We couldn't mark this order as delivered. Please try again."));
      retry();
      return;
    }

    toast.success(res.message || "Order marked as delivered.", {
      description: "The handover is complete and the buyer can now leave a review.",
    });
    const leavesView = status !== "all" && status !== "delivered";
    setDeliverTarget(null);
    refreshAfter(leavesView);
  };

  return (
    <div className="space-y-6">
      <DashboardHeader
        eyebrow={
          <>
            <Package className="size-3.5" aria-hidden />
            Seller dashboard
          </>
        }
        title="My Sales"
        description="Every order for your listings — buyer details, amounts, payment status and fulfilment in one place. Confirm each handover and mark items delivered so buyers know what's happening and can leave a review."
        actions={
          <Button asChild variant="outline" className={OUTLINE}>
            <Link href="/dashboard/seller/listings">
              Manage listings
              <ArrowRight
                className="size-4 transition-transform duration-300 group-hover:translate-x-0.5"
                aria-hidden
              />
            </Link>
          </Button>
        }
      />

      {/* Paid-sales snapshot */}
      <section aria-label="Order summary" className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Paid sales"
          value={summary ? formatPrice(summary.paidTotal) : "\u2014"}
          hint="Total value of orders paid by buyers"
          icon={Wallet}
          accent="plum"
        />
        <StatCard
          label="To ship"
          value={summary ? counts?.confirmed ?? 0 : "\u2014"}
          hint="Paid orders waiting for handover"
          icon={Package}
          accent="lime"
        />
        <StatCard
          label="On the way"
          value={summary ? counts?.shipped ?? 0 : "\u2014"}
          hint="Shipped, awaiting delivery confirmation"
          icon={Truck}
          accent="violet"
        />
        <StatCard
          label="Delivered"
          value={summary ? counts?.delivered ?? 0 : "\u2014"}
          hint="Completed handovers ready for reviews"
          icon={CheckCircle2}
          accent="cream"
        />
      </section>

      {/* Filters */}
      <section className="space-y-4 rounded-[1.5rem] border border-brand-border bg-brand-surface p-4 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_24px_56px_-36px_rgba(36,19,47,0.4)] sm:p-5">
        <div role="group" aria-label="Filter orders by status" className="flex flex-wrap gap-2">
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

        <form onSubmit={submitSearch} role="search" className="flex items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-brand-muted"
              aria-hidden
            />
            <label htmlFor="seller-orders-search" className="sr-only">
              Search your orders
            </label>
            <input
              id="seller-orders-search"
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder={"Search buyer, email, listing or order ref\u2026"}
              className="h-11 w-full rounded-full border border-brand-border bg-brand-cream/50 pl-10 pr-9 text-sm text-brand-plum placeholder:text-brand-muted/70 focus-visible:border-brand-violet focus-visible:bg-brand-surface focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-brand-violet/20"
            />
            {searchInput ? (
              <button
                type="button"
                aria-label="Clear search text"
                onClick={() => {
                  setSearchInput("");
                  if (search) {
                    setSearch("");
                    setPage(1);
                  }
                }}
                className="absolute right-2.5 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full text-brand-muted transition-colors hover:bg-brand-cream hover:text-brand-plum focus-visible:outline-2 focus-visible:outline-brand-violet"
              >
                <X className="size-3.5" aria-hidden />
              </button>
            ) : null}
          </div>
          <Button
            type="submit"
            variant="outline"
            className="h-11 shrink-0 rounded-full border-brand-border bg-brand-surface px-4 text-[13px] font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-cream hover:text-brand-plum"
          >
            Search
          </Button>
        </form>

        <p className="text-xs leading-relaxed text-brand-muted">
          Only paid orders need fulfilling. Unpaid checkouts stay visible under{" "}
          <span className="font-semibold text-brand-plum">Awaiting payment</span> so you know what
          buyers are interested in {"\u2014"} never hand over an item before payment is confirmed.
        </p>
      </section>

      {/* Results */}
      {loading ? (
        <OrdersSkeleton />
      ) : error || !data ? (
        <DashboardStatePanel
          icon={TriangleAlert}
          tone="danger"
          title="We couldn't load your sales"
          text={error || "Something went wrong while fetching your sales."}
        >
          <Button type="button" onClick={retry} className={PRIMARY}>
            <RefreshCw className="size-4" aria-hidden />
            Try again
          </Button>
        </DashboardStatePanel>
      ) : data.orders.length === 0 ? (
        hasFilters ? (
          <DashboardStatePanel
            icon={Search}
            title="No sales match these filters"
            text={"Try another status or a different search term \u2014 or clear the filters to see every sale for your listings."}
          >
            <Button type="button" onClick={clearFilters} className={PRIMARY}>
              Clear filters
            </Button>
          </DashboardStatePanel>
        ) : (
          <DashboardStatePanel
            icon={Package}
            title="No sales yet"
            text="When a buyer orders one of your listings, the sale will appear here so you can confirm handover, add a note and mark it delivered."
          >
            <Button asChild className={PRIMARY}>
              <Link href="/dashboard/seller/listings">
                View my listings
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </Button>
          </DashboardStatePanel>
        )
      ) : (
        <>
          <ul aria-label="Sales for your listings" className="space-y-3.5">
            {data.orders.map((order) => {
              const listing = order.listing;
              const paid = order.paymentStatus === "paid";
              const canShip = paid && order.status === "confirmed";
              const canDeliver = paid && (order.status === "confirmed" || order.status === "shipped");
              const buyerName = order.buyer?.name || "Bechedaw buyer";
              return (
                <li
                  key={order.id}
                  className="rounded-[1.4rem] border border-brand-border bg-brand-surface p-3.5 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_20px_44px_-34px_rgba(36,19,47,0.4)] sm:p-4"
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
                    <div className="relative h-36 w-full shrink-0 overflow-hidden rounded-[1.05rem] bg-[#efeaf2] sm:h-[96px] sm:w-[118px]">
                      {listing?.image ? (
                        <Image
                          src={listing.image}
                          alt=""
                          fill
                          sizes="(min-width: 640px) 118px, 100vw"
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
                        {paymentLine(order)}
                        {listing?.location ? ` \u00b7 Pickup location: ${listing.location}` : ""}
                      </p>

                      <p className="mt-2.5 text-[13px] leading-relaxed text-brand-plum/85">
                        {statusCopy(order)}
                      </p>

                      <dl className="mt-3 grid gap-2.5 rounded-2xl bg-brand-cream/70 p-3.5 text-[13px] leading-relaxed sm:grid-cols-2">
                        <div>
                          <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
                            Buyer
                          </dt>
                          <dd className="mt-1 text-brand-plum">
                            <span className="block font-semibold">{buyerName}</span>
                            {order.buyer?.email ? (
                              <a
                                href={`mailto:${order.buyer.email}`}
                                className="mt-0.5 inline-flex items-center gap-1 break-all text-xs text-brand-violet underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
                              >
                                <Mail className="size-3 shrink-0" aria-hidden />
                                {order.buyer.email}
                              </a>
                            ) : null}
                          </dd>
                        </div>
                        <div>
                          <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
                            Deliver to
                          </dt>
                          <dd className="mt-1 whitespace-pre-line text-brand-plum">
                            {order.shippingAddress || "No address provided"}
                          </dd>
                        </div>
                        {order.trackingNote ? (
                          <div className="sm:col-span-2">
                            <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
                              Handover note (visible to buyer)
                            </dt>
                            <dd className="mt-1 whitespace-pre-line text-brand-plum">
                              {order.trackingNote}
                            </dd>
                          </div>
                        ) : null}
                      </dl>

                      <div className="mt-3 flex flex-wrap gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-cream/80 px-2.5 py-1 text-[11px] text-brand-muted">
                          <CalendarClock className="size-3" aria-hidden />
                          Placed {formatDateTime(order.createdAt) || "just now"}
                        </span>
                        {order.paidAt ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-lime/45 px-2.5 py-1 text-[11px] font-medium text-brand-plum">
                            <ShieldCheck className="size-3" aria-hidden />
                            Paid {formatDateTime(order.paidAt)}
                          </span>
                        ) : null}
                        {order.shippedAt ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-violet/10 px-2.5 py-1 text-[11px] font-medium text-brand-violet">
                            <Truck className="size-3" aria-hidden />
                            Shipped {formatDateTime(order.shippedAt)}
                          </span>
                        ) : null}
                        {order.deliveredAt ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-plum px-2.5 py-1 text-[11px] font-medium text-brand-cream">
                            <CheckCircle2 className="size-3" aria-hidden />
                            Delivered {formatDateTime(order.deliveredAt)}
                          </span>
                        ) : null}
                        {order.cancelledAt ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-cream/80 px-2.5 py-1 text-[11px] text-brand-muted">
                            <X className="size-3" aria-hidden />
                            Cancelled {formatDateTime(order.cancelledAt)}
                          </span>
                        ) : null}
                      </div>
                    </div>

                    {/* Fulfilment actions */}
                    <div className="flex shrink-0 flex-col gap-2 lg:w-[196px]">
                      {canShip ? (
                        <Button
                          type="button"
                          onClick={() => openShip(order)}
                          disabled={shipping || delivering}
                          className="h-10 w-full rounded-full bg-brand-plum px-4 text-[13px] font-semibold text-brand-cream hover:bg-brand-plum/90"
                        >
                          <Truck className="size-4" aria-hidden />
                          Mark as shipped
                        </Button>
                      ) : null}
                      {canDeliver ? (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => openDeliver(order)}
                          disabled={shipping || delivering}
                          className={
                            order.status === "shipped"
                              ? "h-10 w-full rounded-full border-transparent bg-brand-lime px-4 text-[13px] font-semibold text-brand-plum hover:bg-brand-lime/85"
                              : "h-10 w-full rounded-full border-brand-border bg-brand-surface px-4 text-[13px] font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-cream hover:text-brand-plum"
                          }
                        >
                          <CheckCircle2 className="size-4" aria-hidden />
                          Mark as delivered
                        </Button>
                      ) : null}

                      {canShip ? (
                        <p className="px-1 text-[11px] leading-relaxed text-brand-muted">
                          Already handed over in person? You can mark it delivered straight away.
                        </p>
                      ) : null}

                      {paid && order.status === "delivered" ? (
                        <p className="flex items-start gap-2 rounded-2xl bg-brand-lime/40 px-3 py-2.5 text-xs leading-relaxed text-brand-plum">
                          <CheckCircle2 className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                          <span>
                            <strong className="font-semibold">Handover complete.</strong> The buyer
                            can now leave a review.
                          </span>
                        </p>
                      ) : null}

                      {paid && order.status === "shipped" ? (
                        <p className="px-1 text-[11px] leading-relaxed text-brand-muted">
                          Confirm delivery once the buyer has the item {"\u2014"} reviews unlock for
                          them right after.
                        </p>
                      ) : null}

                      {!paid ? (
                        <p className="flex items-start gap-2 rounded-2xl bg-brand-cream/80 px-3 py-2.5 text-xs leading-relaxed text-brand-muted">
                          <Clock3 className="mt-0.5 size-3.5 shrink-0 text-brand-violet" aria-hidden />
                          <span>
                            {order.status === "pending"
                              ? "No action yet. You'll be able to ship as soon as the buyer's payment is confirmed."
                              : "Nothing to fulfil for this order."}
                          </span>
                        </p>
                      ) : null}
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
            shown={data.orders.length}
            onPage={(next) => setPage(next)}
            noun="sales"
          />
        </>
      )}

      {/* Ship dialog */}
      <Dialog
        open={shipTarget !== null}
        onOpenChange={(open) => {
          if (!open && !shipping) setShipTarget(null);
        }}
      >
        <DialogContent className="gap-0 rounded-[1.6rem] border border-brand-border bg-brand-surface p-0 text-brand-plum shadow-[0_36px_72px_-28px_rgba(36,19,47,0.55)] sm:max-w-lg">
          <div className="px-6 pb-2 pt-6 sm:px-7 sm:pt-7">
            <DialogHeader className="text-left">
              <span className="eyebrow w-fit">
                <Truck className="size-3.5" aria-hidden />
                Fulfil order
              </span>
              <DialogTitle className="mt-3 font-display text-[1.45rem] font-bold leading-tight tracking-[-0.03em] text-brand-plum">
                Mark as shipped?
              </DialogTitle>
              <DialogDescription className="mt-1.5 text-sm leading-relaxed text-brand-muted">
                Confirm you&apos;ve handed over{" "}
                <strong className="font-semibold text-brand-plum">
                  {shipTarget?.listing?.title || "this item"}
                </strong>{" "}
                to the buyer or their courier. They&apos;ll see the update on their orders page.
              </DialogDescription>
            </DialogHeader>
          </div>

          <form onSubmit={submitShip} noValidate className="px-6 pb-6 pt-4 sm:px-7 sm:pb-7">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="ship-tracking-note" className="text-[13px] font-semibold text-brand-plum">
                Handover note{" "}
                <span className="font-normal text-brand-muted">(optional)</span>
              </Label>
              <span
                className={cn(
                  "font-mono text-[11px]",
                  trackingNote.trim().length > NOTE_MAX ? "text-[#b42318]" : "text-brand-muted"
                )}
              >
                {trackingNote.trim().length}/{NOTE_MAX}
              </span>
            </div>
            <Textarea
              id="ship-tracking-note"
              rows={3}
              value={trackingNote}
              onChange={(event) => {
                setTrackingNote(event.target.value);
                if (shipError) setShipError(null);
              }}
              maxLength={NOTE_MAX}
              placeholder="e.g. Courier pickup booked for tomorrow morning"
              aria-invalid={Boolean(shipError)}
              aria-describedby={shipError ? "ship-note-error" : "ship-note-hint"}
              disabled={shipping}
              className={`${TEXTAREA_CLASS} mt-2`}
            />
            {shipError ? (
              <p id="ship-note-error" role="alert" className="mt-1.5 text-xs font-medium text-[#b42318]">
                {shipError}
              </p>
            ) : (
              <p id="ship-note-hint" className="mt-1.5 text-xs leading-relaxed text-brand-muted">
                Add courier details or a pickup time if it helps the buyer {"\u2014"} they&apos;ll see
                this note alongside their order.
              </p>
            )}

            <DialogFooter className="mt-5 flex-col-reverse gap-2 border-0 bg-transparent p-0 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShipTarget(null)}
                disabled={shipping}
                className="h-11 w-full rounded-full border-brand-border bg-brand-surface px-5 text-sm font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-cream hover:text-brand-plum sm:w-auto"
              >
                Not yet
              </Button>
              <Button
                type="submit"
                disabled={shipping}
                className="h-11 w-full rounded-full bg-brand-plum px-5 text-sm font-semibold text-brand-cream hover:bg-brand-plum/90 sm:w-auto"
              >
                {shipping ? (
                  <>
                    <LoaderCircle className="size-4 animate-spin" aria-hidden />
                    Marking shipped{"\u2026"}
                  </>
                ) : (
                  <>
                    <Truck className="size-4" aria-hidden />
                    Yes, mark as shipped
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Deliver dialog */}
      <Dialog
        open={deliverTarget !== null}
        onOpenChange={(open) => {
          if (!open && !delivering) setDeliverTarget(null);
        }}
      >
        <DialogContent className="rounded-[1.5rem] border border-brand-border bg-brand-surface p-6 text-brand-plum shadow-[0_32px_64px_-24px_rgba(36,19,47,0.5)] sm:max-w-md">
          <DialogHeader className="text-left">
            <DialogTitle className="font-display text-xl font-semibold tracking-[-0.02em] text-brand-plum">
              Mark as delivered?
            </DialogTitle>
            <DialogDescription className="text-sm leading-relaxed text-brand-muted">
              {deliverTarget?.status === "confirmed" ? (
                <>
                  This order hasn&apos;t been marked as shipped yet. Confirming means{" "}
                  <strong className="font-semibold text-brand-plum">
                    {deliverTarget?.listing?.title || "the item"}
                  </strong>{" "}
                  has already reached the buyer {"\u2014"} it closes the handover and lets them leave
                  a review.
                </>
              ) : (
                <>
                  Confirm that{" "}
                  <strong className="font-semibold text-brand-plum">
                    {deliverTarget?.listing?.title || "the item"}
                  </strong>{" "}
                  has reached the buyer. This closes the handover and lets them leave a review.
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          {deliverError ? (
            <p role="alert" className="mt-3 rounded-xl bg-[#fef3f2] px-3 py-2 text-xs font-medium text-[#b42318]">
              {deliverError}
            </p>
          ) : null}
          <DialogFooter className="mt-5 flex-row justify-end gap-2 border-0 bg-transparent p-0">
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
                <CheckCircle2 className="size-4" aria-hidden />
              )}
              {delivering ? "Marking delivered\u2026" : "Yes, mark delivered"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function OrdersSkeleton() {
  return (
    <div aria-label="Loading your sales" className="space-y-3.5">
      {[0, 1, 2].map((item) => (
        <div
          key={item}
          className="h-[280px] animate-pulse rounded-[1.4rem] border border-brand-border bg-brand-surface lg:h-[224px]"
        />
      ))}
    </div>
  );
}
