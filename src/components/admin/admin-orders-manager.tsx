"use client";

import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  CalendarClock,
  CheckCircle2,
  Eye,
  ImageOff,
  LoaderCircle,
  Package,
  Receipt,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { conditionMeta } from "@/lib/api";
import {
  authFetch,
  describeApiError,
  normalizeAdminOrdersPayload,
  normalizeOrderPayload,
  parseOrderPaymentFilter,
  type AdminOrdersResult,
  type MarketplaceOrder,
  type OrderPaymentFilter,
  type OrderStatusFilter,
} from "@/lib/dashboard-api";
import { formatCount, formatDateTime, formatOrderRef, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

const PAGE_LIMIT = 8;

const TABS: { value: OrderStatusFilter; label: string }[] = [
  { value: "all", label: "All orders" },
  { value: "pending", label: "Awaiting payment" },
  { value: "confirmed", label: "Confirmed" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
  { value: "refunded", label: "Refunded" },
];

const PAYMENT_OPTIONS: { value: OrderPaymentFilter; label: string }[] = [
  { value: "all", label: "All payments" },
  { value: "paid", label: "Paid" },
  { value: "unpaid", label: "Unpaid" },
  { value: "failed", label: "Failed" },
  { value: "refunded", label: "Refunded" },
];

const PRIMARY =
  "group h-11 rounded-full bg-brand-plum px-5 text-sm font-semibold text-brand-cream hover:bg-brand-plum/90";
const OUTLINE =
  "h-11 rounded-full border-brand-border bg-brand-surface px-5 text-sm font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-cream hover:text-brand-plum";

interface OrdersState {
  key: string;
  data: AdminOrdersResult | null;
  error: string | null;
}

interface DetailState {
  id: string;
  order: MarketplaceOrder;
  loading: boolean;
  error: string | null;
}

function methodLabel(method: string): string {
  const key = method.trim().toLowerCase();
  if (!key || key === "card") return "card";
  return key.replace(/[_-]+/g, " ");
}

/** Why an order can't be refunded from the admin console, or `null` when it can. */
function refundBlockReason(order: MarketplaceOrder): string | null {
  if (order.paymentStatus === "refunded" || order.status === "refunded") {
    return "This order has already been refunded.";
  }
  if (order.paymentStatus !== "paid") {
    return "Only paid orders can be refunded.";
  }
  if (order.status === "delivered") {
    return "Delivered orders can't be refunded from this console.";
  }
  if (order.status !== "confirmed" && order.status !== "shipped") {
    return "Only confirmed or shipped paid orders can be refunded.";
  }
  return null;
}

function personLine(person: { name: string; email: string } | null, fallback: string): string {
  if (!person) return fallback;
  if (person.name && person.email) return `${person.name} (${person.email})`;
  return person.name || person.email || fallback;
}

/**
 * Admin order oversight backed by `/api/admin/orders`: live paid volume and
 * fulfilment stats, status tabs with counts, search, payment-status filter,
 * a full-detail dialog per order and Stripe refunds for paid, undelivered
 * orders.
 */
export function AdminOrdersManager({
  initialStatus = "all",
  initialPaymentStatus = "all",
}: {
  initialStatus?: OrderStatusFilter;
  initialPaymentStatus?: OrderPaymentFilter;
}) {
  const [status, setStatus] = useState<OrderStatusFilter>(initialStatus);
  const [paymentStatus, setPaymentStatus] = useState<OrderPaymentFilter>(initialPaymentStatus);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);
  const [reloadToken, setReloadToken] = useState(0);
  const [result, setResult] = useState<OrdersState | null>(null);

  const [detail, setDetail] = useState<DetailState | null>(null);
  const [refundTarget, setRefundTarget] = useState<MarketplaceOrder | null>(null);
  const [refundError, setRefundError] = useState<string | null>(null);
  const [refunding, setRefunding] = useState(false);

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("limit", String(PAGE_LIMIT));
    if (status !== "all") params.set("status", status);
    if (paymentStatus !== "all") params.set("paymentStatus", paymentStatus);
    if (search) params.set("search", search);
    if (fromDate) params.set("from", fromDate);
    if (toDate) params.set("to", toDate);
    return params.toString();
  }, [fromDate, page, paymentStatus, search, status, toDate]);

  const requestKey = `${queryString}#${reloadToken}`;

  useEffect(() => {
    let cancelled = false;
    authFetch<unknown>(`/admin/orders?${queryString}`).then((res) => {
      if (cancelled) return;
      if (!res.ok) {
        setResult({
          key: requestKey,
          data: null,
          error:
            res.status === 403
              ? "Order oversight is only available to admin accounts."
              : describeApiError(res, "We couldn't load orders right now."),
        });
        return;
      }
      setResult({
        key: requestKey,
        data: normalizeAdminOrdersPayload(res.data),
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
  const hasFilters =
    search !== "" ||
    status !== "all" ||
    paymentStatus !== "all" ||
    fromDate !== "" ||
    toDate !== "";

  const retry = () => setReloadToken((token) => token + 1);

  const changeStatus = (next: OrderStatusFilter) => {
    if (next === status) return;
    setStatus(next);
    setPage(1);
  };

  const changePaymentStatus = (value: string) => {
    const next = parseOrderPaymentFilter(value);
    if (next === paymentStatus) return;
    setPaymentStatus(next);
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
    setPaymentStatus("all");
    setFromDate("");
    setToDate("");
    setPage(1);
  };

  const refreshAfter = (leavesView: boolean) => {
    if (leavesView && data !== null && data.orders.length === 1) {
      setPage((current) => Math.max(1, current - 1));
    } else {
      retry();
    }
  };

  const openDetail = (order: MarketplaceOrder) => {
    setDetail({ id: order.id, order, loading: true, error: null });
    authFetch<unknown>(`/admin/orders/${order.id}`).then((res) => {
      setDetail((current) => {
        if (!current || current.id !== order.id) return current;
        if (!res.ok) {
          return {
            ...current,
            loading: false,
            error: describeApiError(res, "We couldn't refresh this order. Showing the list snapshot."),
          };
        }
        const fresh = normalizeOrderPayload(res.data);
        return {
          id: order.id,
          order: fresh ?? current.order,
          loading: false,
          error: null,
        };
      });
    });
  };

  const openRefund = (order: MarketplaceOrder) => {
    setDetail(null);
    setRefundTarget(order);
    setRefundError(null);
  };

  const confirmRefund = async () => {
    if (!refundTarget || refunding) return;
    setRefundError(null);
    setRefunding(true);
    const res = await authFetch<{ order?: unknown }>(`/admin/orders/${refundTarget.id}/refund`, {
      method: "POST",
    });
    setRefunding(false);

    if (!res.ok) {
      setRefundError(describeApiError(res, "We couldn't refund this order. Please try again."));
      retry();
      return;
    }

    toast.success(res.message || "Order refunded in full through Stripe.", {
      description: "The buyer's payment record has been updated and they've been notified by Stripe.",
    });
    const leavesView =
      (status !== "all" && status !== "refunded") ||
      (paymentStatus !== "all" && paymentStatus !== "refunded");
    setRefundTarget(null);
    refreshAfter(leavesView);
  };

  const detailOrder = detail?.order ?? null;
  const detailBlockReason = detailOrder ? refundBlockReason(detailOrder) : null;
  const refundEligible = refundTarget ? refundBlockReason(refundTarget) === null : false;

  return (
    <div className="space-y-6">
      <DashboardHeader
        eyebrow={
          <>
            <Receipt className="size-3.5" aria-hidden />
            Admin console
          </>
        }
        title="Orders"
        description="Every purchase across Bechedaw. Monitor Stripe payments and handovers, open any order for full detail, and refund eligible paid orders before delivery."
      />

      {/* Paid-volume snapshot */}
      <section aria-label="Order summary" className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Paid volume"
          value={summary ? formatPrice(summary.summary.paidVolume) : "\u2014"}
          hint="Collected from buyers through Stripe"
          icon={Wallet}
          accent="plum"
        />
        <StatCard
          label="Paid orders"
          value={summary ? formatCount(summary.summary.paidOrders) : "\u2014"}
          hint={`${formatCount(counts?.delivered ?? 0)} delivered \u00b7 ${formatCount(
            (counts?.confirmed ?? 0) + (counts?.shipped ?? 0)
          )} in fulfilment`}
          icon={Receipt}
          accent="lime"
        />
        <StatCard
          label="In fulfilment"
          value={summary ? formatCount((counts?.confirmed ?? 0) + (counts?.shipped ?? 0)) : "\u2014"}
          hint={`${formatCount(counts?.confirmed ?? 0)} to ship \u00b7 ${formatCount(
            counts?.shipped ?? 0
          )} shipped`}
          icon={Package}
          accent="violet"
        />
        <StatCard
          label="Delivered"
          value={summary ? formatCount(counts?.delivered ?? 0) : "\u2014"}
          hint="Completed handovers"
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

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <form onSubmit={submitSearch} role="search" className="flex min-w-0 flex-1 items-center gap-2">
            <div className="relative min-w-0 flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-brand-muted"
                aria-hidden
              />
              <label htmlFor="admin-orders-search" className="sr-only">
                Search orders
              </label>
              <input
                id="admin-orders-search"
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder={"Search order ref, buyer, seller or listing\u2026"}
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

          <div className="flex items-center gap-2">
            <label htmlFor="admin-orders-payment" className="sr-only">
              Filter by payment status
            </label>
            <Select value={paymentStatus} onValueChange={changePaymentStatus}>
              <SelectTrigger
                id="admin-orders-payment"
                className="h-11 w-full rounded-full border-brand-border bg-brand-cream/50 px-4 text-sm text-brand-plum focus-visible:border-brand-violet focus-visible:ring-3 focus-visible:ring-brand-violet/20 sm:w-[176px]"
              >
                <SelectValue placeholder="All payments" />
              </SelectTrigger>
              <SelectContent
                position="popper"
                sideOffset={6}
                className="rounded-2xl border border-brand-border bg-brand-surface p-1.5 shadow-[0_24px_48px_-24px_rgba(36,19,47,0.45)]"
              >
                {PAYMENT_OPTIONS.map((option) => (
                  <SelectItem
                    key={option.value}
                    value={option.value}
                    className="rounded-xl px-2.5 py-2 text-sm text-brand-plum focus:bg-brand-cream focus:text-brand-plum"
                  >
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2 lg:max-w-xl">
          <div>
            <label
              htmlFor="admin-orders-from"
              className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-muted"
            >
              Ordered from
            </label>
            <input
              id="admin-orders-from"
              type="date"
              value={fromDate}
              max={toDate || undefined}
              onChange={(event) => {
                setFromDate(event.target.value);
                setPage(1);
              }}
              className="h-11 w-full rounded-full border border-brand-border bg-brand-cream/50 px-4 text-sm text-brand-plum focus-visible:border-brand-violet focus-visible:bg-brand-surface focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-brand-violet/20"
            />
          </div>
          <div>
            <label
              htmlFor="admin-orders-to"
              className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-muted"
            >
              Ordered to
            </label>
            <input
              id="admin-orders-to"
              type="date"
              value={toDate}
              min={fromDate || undefined}
              onChange={(event) => {
                setToDate(event.target.value);
                setPage(1);
              }}
              className="h-11 w-full rounded-full border border-brand-border bg-brand-cream/50 px-4 text-sm text-brand-plum focus-visible:border-brand-violet focus-visible:bg-brand-surface focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-brand-violet/20"
            />
          </div>
        </div>

        <p className="text-xs leading-relaxed text-brand-muted">
          Counts and paid volume cover every order on Bechedaw. Search matches order references
          (like <span className="font-mono font-semibold text-brand-plum">#A1B2C3</span>), buyer or
          seller names, emails, shop names and listing titles. Date filters narrow the list to
          orders placed on or between the chosen days.
        </p>
      </section>

      {/* Results */}
      {loading ? (
        <OrdersSkeleton />
      ) : error || !data ? (
        <DashboardStatePanel
          icon={TriangleAlert}
          tone="danger"
          title="We couldn't load orders"
          text={error || "Something went wrong while fetching marketplace orders."}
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
            title="No orders match these filters"
            text={"Try another status, payment state or search term \u2014 or clear the filters to see every order across the marketplace."}
          >
            <Button type="button" onClick={clearFilters} className={PRIMARY}>
              Clear filters
            </Button>
          </DashboardStatePanel>
        ) : (
          <DashboardStatePanel
            icon={Receipt}
            title="No orders yet"
            text={"When buyers check out with Stripe, every order will land here \u2014 payment status, handover progress, delivery dates and refunds."}
          >
            <Button asChild variant="outline" className={OUTLINE}>
              <Link href="/dashboard/admin">Back to overview</Link>
            </Button>
          </DashboardStatePanel>
        )
      ) : (
        <>
          <ul aria-label="Marketplace orders" className="space-y-3.5">
            {data.orders.map((order) => {
              const listing = order.listing;
              const blockReason = refundBlockReason(order);
              return (
                <li
                  key={order.id}
                  className="rounded-[1.4rem] border border-brand-border bg-brand-surface p-3.5 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_20px_44px_-34px_rgba(36,19,47,0.4)] sm:p-4"
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
                    <div className="relative h-32 w-full shrink-0 overflow-hidden rounded-[1.05rem] bg-[#efeaf2] sm:h-[92px] sm:w-[112px]">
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

                      <dl className="mt-2.5 grid gap-2 rounded-2xl bg-brand-cream/70 px-3.5 py-3 text-[13px] leading-relaxed sm:grid-cols-2">
                        <div>
                          <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
                            Buyer
                          </dt>
                          <dd className="mt-0.5 font-medium text-brand-plum">
                            {personLine(order.buyer, "Buyer details unavailable")}
                          </dd>
                        </div>
                        <div>
                          <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
                            Seller
                          </dt>
                          <dd className="mt-0.5 font-medium text-brand-plum">
                            {order.seller
                              ? [
                                  order.seller.businessName || order.seller.name || "Bechedaw seller",
                                  order.seller.email,
                                ]
                                  .filter(Boolean)
                                  .join(" \u00b7 ")
                              : "Seller details unavailable"}
                          </dd>
                        </div>
                      </dl>

                      <div className="mt-3">
                        <TimelineChips order={order} />
                      </div>
                    </div>

                    <div className="grid shrink-0 grid-cols-1 gap-2 sm:grid-cols-2 lg:flex lg:w-[164px] lg:flex-col">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => openDetail(order)}
                        disabled={refunding}
                        className="h-10 w-full rounded-full border-brand-border bg-brand-surface px-4 text-[13px] font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-cream hover:text-brand-plum"
                      >
                        <Eye className="size-4" aria-hidden />
                        Details
                      </Button>
                      {blockReason === null ? (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => openRefund(order)}
                          disabled={refunding}
                          className="h-10 w-full rounded-full border-[#fecdca] bg-[#fef3f2] px-4 text-[13px] font-semibold text-[#b42318] hover:bg-[#fee4e2] hover:text-[#912018]"
                        >
                          <RotateCcw className="size-4" aria-hidden />
                          Refund
                        </Button>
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
            noun="orders"
          />
        </>
      )}

      {/* Order detail dialog */}
      <Dialog
        open={detail !== null}
        onOpenChange={(open) => {
          if (!open) setDetail(null);
        }}
      >
        <DialogContent className="max-h-[min(88vh,780px)] gap-0 overflow-y-auto rounded-[1.6rem] border border-brand-border bg-brand-surface p-0 text-brand-plum shadow-[0_36px_72px_-28px_rgba(36,19,47,0.55)] sm:max-w-2xl">
          {detailOrder ? (
            <OrderDetail
              detail={detail}
              order={detailOrder}
              blockReason={detailBlockReason}
              onClose={() => setDetail(null)}
              onRefund={() => openRefund(detailOrder)}
            />
          ) : (
            <div className="p-6">
              <DialogTitle className="font-display text-xl font-semibold text-brand-plum">
                Order details
              </DialogTitle>
              <p className="mt-2 text-sm text-brand-muted">This order is no longer selected.</p>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Refund confirmation dialog */}
      <Dialog
        open={refundTarget !== null}
        onOpenChange={(open) => {
          if (!open && !refunding) setRefundTarget(null);
        }}
      >
        <DialogContent className="gap-0 rounded-[1.6rem] border border-brand-border bg-brand-surface p-0 text-brand-plum shadow-[0_36px_72px_-28px_rgba(36,19,47,0.55)] sm:max-w-lg">
          <div className="px-6 pb-2 pt-6 sm:px-7 sm:pt-7">
            <DialogHeader className="text-left">
              <span className="eyebrow w-fit bg-[#fef3f2] text-[#b42318]">
                <RotateCcw className="size-3.5" aria-hidden />
                Admin refund
              </span>
              <DialogTitle className="mt-3 font-display text-[1.45rem] font-bold leading-tight tracking-[-0.03em] text-brand-plum">
                Refund this order in full?
              </DialogTitle>
              <DialogDescription className="mt-1.5 text-sm leading-relaxed text-brand-muted">
                Stripe will return{" "}
                <strong className="font-semibold text-brand-plum">
                  {refundTarget ? formatPrice(refundTarget.amount) : ""}
                </strong>{" "}
                to{" "}
                <strong className="font-semibold text-brand-plum">
                  {refundTarget ? personLine(refundTarget.buyer, "the buyer") : "the buyer"}
                </strong>{" "}
                on their original payment method. This can&apos;t be undone.
              </DialogDescription>
            </DialogHeader>
          </div>

          <div className="px-6 pb-6 pt-4 sm:px-7 sm:pb-7">
            {refundTarget ? (
              <dl className="grid gap-2.5 rounded-2xl bg-brand-cream/70 px-3.5 py-3 text-[13px] leading-relaxed sm:grid-cols-2">
                <div>
                  <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
                    Listing
                  </dt>
                  <dd className="mt-0.5 font-medium text-brand-plum">
                    {refundTarget.listing?.title || "Bechedaw order"}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
                    Order
                  </dt>
                  <dd className="mt-0.5 font-mono font-semibold text-brand-plum">
                    {formatOrderRef(refundTarget.id)}
                  </dd>
                </div>
              </dl>
            ) : null}

            <ul className="mt-4 space-y-2 text-xs leading-relaxed text-brand-muted">
              <li className="flex items-start gap-2.5">
                <RotateCcw className="mt-0.5 size-3.5 shrink-0 text-brand-violet" aria-hidden />
                <span>
                  The order and its payment record are marked{" "}
                  <strong className="font-semibold text-brand-plum">refunded</strong>, and the buyer
                  sees the refund on their orders page.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Package className="mt-0.5 size-3.5 shrink-0 text-brand-violet" aria-hidden />
                <span>
                  If no other paid order exists for this listing, it goes back on the marketplace
                  as <strong className="font-semibold text-brand-plum">approved</strong> so it can
                  be bought again.
                </span>
              </li>
              {refundTarget?.status === "shipped" ? (
                <li className="flex items-start gap-2.5">
                  <ShieldAlert className="mt-0.5 size-3.5 shrink-0 text-[#b54708]" aria-hidden />
                  <span className="text-[#b54708]">
                    The seller already marked this order as shipped. Refunding doesn&apos;t return
                    the item {"\u2014"} follow up with the buyer and seller separately.
                  </span>
                </li>
              ) : null}
            </ul>

            {refundError ? (
              <p
                role="alert"
                className="mt-4 rounded-xl bg-[#fef3f2] px-3.5 py-2.5 text-xs font-medium leading-relaxed text-[#b42318]"
              >
                {refundError}
              </p>
            ) : null}

            <DialogFooter className="mt-5 flex-col-reverse gap-2 border-0 bg-transparent p-0 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => setRefundTarget(null)}
                disabled={refunding}
                className="h-11 w-full rounded-full border-brand-border bg-brand-surface px-5 text-sm font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-cream hover:text-brand-plum sm:w-auto"
              >
                Keep order
              </Button>
              <Button
                type="button"
                onClick={confirmRefund}
                disabled={refunding || !refundEligible}
                className="h-11 w-full rounded-full bg-[#b42318] px-5 text-sm font-semibold text-white hover:bg-[#912018] sm:w-auto"
              >
                {refunding ? (
                  <>
                    <LoaderCircle className="size-4 animate-spin" aria-hidden />
                    Refunding{"\u2026"}
                  </>
                ) : (
                  <>
                    <RotateCcw className="size-4" aria-hidden />
                    Yes, refund {refundTarget ? formatPrice(refundTarget.amount) : "in full"}
                  </>
                )}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function TimelineChips({ order }: { order: MarketplaceOrder }) {
  return (
    <div className="flex flex-wrap gap-2">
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
  );
}

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
        {label}
      </dt>
      <dd className="mt-1 break-words text-[13.5px] leading-relaxed text-brand-plum">{children}</dd>
    </div>
  );
}

function OrderDetail({
  detail,
  order,
  blockReason,
  onClose,
  onRefund,
}: {
  detail: DetailState | null;
  order: MarketplaceOrder;
  blockReason: string | null;
  onClose: () => void;
  onRefund: () => void;
}) {
  const listing = order.listing;
  const payment = order.payment;
  const buyer = order.buyer;
  const seller = order.seller;

  return (
    <div className="flex min-w-0 flex-col">
      <div className="border-b border-brand-border px-6 pb-4 pt-6 sm:px-7 sm:pt-7">
        <DialogHeader className="text-left">
          <span className="eyebrow w-fit">
            <Receipt className="size-3.5" aria-hidden />
            Order details {"\u00b7"} {formatOrderRef(order.id)}
          </span>
          <DialogTitle className="mt-3 pr-8 font-display text-[1.4rem] font-bold leading-tight tracking-[-0.03em] text-brand-plum">
            {listing?.title || "Bechedaw order"}
          </DialogTitle>
          <DialogDescription asChild>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <OrderStatusBadge status={order.status} />
              <PaymentStatusBadge status={order.paymentStatus} />
              <span className="ml-0.5 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-brand-muted">
                {formatOrderRef(order.id)}
              </span>
            </div>
          </DialogDescription>
        </DialogHeader>
        {detail?.loading ? (
          <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-brand-muted" role="status">
            <LoaderCircle className="size-3.5 animate-spin" aria-hidden />
            Refreshing the latest status{"\u2026"}
          </p>
        ) : null}
        {detail?.error ? (
          <p
            role="alert"
            className="mt-3 rounded-xl bg-[#fef3f2] px-3 py-2 text-xs font-medium leading-relaxed text-[#b42318]"
          >
            {detail.error}
          </p>
        ) : null}
      </div>

      <div className="space-y-5 px-6 py-5 sm:px-7">
        {/* Listing */}
        <div className="flex items-center gap-3.5 rounded-2xl border border-brand-border bg-brand-cream/50 p-3">
          <span className="relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl bg-[#efeaf2] text-brand-muted" aria-hidden>
            {listing?.image ? (
              <Image src={listing.image} alt="" fill sizes="64px" unoptimized className="object-cover" />
            ) : (
              <ImageOff className="size-5" />
            )}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-brand-plum">
              {listing?.title || "Listing unavailable"}
            </p>
            <p className="mt-0.5 text-xs text-brand-muted">
              {formatPrice(order.amount)}
              {listing?.condition ? ` \u00b7 ${conditionMeta(listing.condition).label}` : ""}
              {listing?.location ? ` \u00b7 ${listing.location}` : ""}
              {listing?.status ? ` \u00b7 Listing ${listing.status}` : ""}
            </p>
            <p className="mt-0.5 break-all font-mono text-[10px] text-brand-muted">
              Order ID {order.id}
            </p>
          </div>
          {listing?.id ? (
            <Button
              asChild
              variant="outline"
              className="hidden h-9 shrink-0 rounded-full border-brand-border bg-brand-surface px-3.5 text-xs font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-cream hover:text-brand-plum sm:inline-flex"
            >
              <Link href={`/listings/${listing.id}`} target="_blank" rel="noreferrer">
                View listing
              </Link>
            </Button>
          ) : null}
        </div>

        {/* Payment */}
        <section aria-label="Payment details">
          <h3 className="font-display text-[15px] font-semibold tracking-[-0.015em] text-brand-plum">
            Payment
          </h3>
          <dl className="mt-2.5 grid gap-x-6 gap-y-4 rounded-2xl bg-brand-cream/60 p-4 sm:grid-cols-2">
            <DetailRow label="Amount">
              <span className="font-semibold">{formatPrice(order.amount)}</span>{" "}
              <span className="text-brand-muted">({order.currency})</span>
            </DetailRow>
            <DetailRow label="Payment status">
              <span className="inline-flex items-center gap-1.5">
                <PaymentStatusBadge status={order.paymentStatus} />
              </span>
            </DetailRow>
            <DetailRow label="Method">
              {payment?.method ? methodLabel(payment.method) : "No payment recorded yet"}
            </DetailRow>
            <DetailRow label="Payment record">
              {payment
                ? `${formatPrice(payment.amount)} \u00b7 ${payment.status || "status unknown"}`
                : "None"}
            </DetailRow>
            <div className="sm:col-span-2">
              <DetailRow label="Stripe transaction">
                {payment?.transactionId ? (
                  <span className="break-all font-mono text-xs">{payment.transactionId}</span>
                ) : (
                  "No transaction yet"
                )}
              </DetailRow>
            </div>
            {payment?.createdAt ? (
              <DetailRow label="Payment recorded">{formatDateTime(payment.createdAt)}</DetailRow>
            ) : null}
            <DetailRow label="Paid at">
              {order.paidAt ? formatDateTime(order.paidAt) : "Not paid yet"}
            </DetailRow>
          </dl>
        </section>

        {/* People + delivery */}
        <section aria-label="Buyer, seller and delivery">
          <h3 className="font-display text-[15px] font-semibold tracking-[-0.015em] text-brand-plum">
            People &amp; delivery
          </h3>
          <dl className="mt-2.5 grid gap-x-6 gap-y-4 rounded-2xl bg-brand-cream/60 p-4 sm:grid-cols-2">
            <DetailRow label="Buyer">
              <span className="block font-semibold">{buyer?.name || "Buyer details unavailable"}</span>
              {buyer?.email ? (
                <a
                  href={`mailto:${buyer.email}`}
                  className="mt-0.5 inline-block break-all text-xs text-brand-violet underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
                >
                  {buyer.email}
                </a>
              ) : null}
            </DetailRow>
            <DetailRow label="Seller">
              <span className="block font-semibold">
                {seller ? seller.businessName || seller.name || "Bechedaw seller" : "Seller details unavailable"}
              </span>
              {seller?.businessName && seller?.name ? (
                <span className="block text-xs text-brand-muted">{seller.name}</span>
              ) : null}
              {seller?.email ? (
                <a
                  href={`mailto:${seller.email}`}
                  className="mt-0.5 inline-block break-all text-xs text-brand-violet underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
                >
                  {seller.email}
                </a>
              ) : null}
            </DetailRow>
            <div className="sm:col-span-2">
              <DetailRow label="Delivery address">
                <span className="whitespace-pre-line">{order.shippingAddress || "Not provided"}</span>
              </DetailRow>
            </div>
            <div className="sm:col-span-2">
              <DetailRow label="Seller handover note">
                {order.trackingNote ? (
                  <span className="whitespace-pre-line">{order.trackingNote}</span>
                ) : (
                  <span className="text-brand-muted">No handover note added.</span>
                )}
              </DetailRow>
            </div>
          </dl>
        </section>

        {/* Timeline */}
        <section aria-label="Order timeline">
          <h3 className="font-display text-[15px] font-semibold tracking-[-0.015em] text-brand-plum">
            Timeline
          </h3>
          <dl className="mt-2.5 grid gap-x-6 gap-y-4 rounded-2xl bg-brand-cream/60 p-4 sm:grid-cols-2">
            <DetailRow label="Placed">{formatDateTime(order.createdAt) || "Just now"}</DetailRow>
            <DetailRow label="Paid">{order.paidAt ? formatDateTime(order.paidAt) : "Not paid yet"}</DetailRow>
            <DetailRow label="Shipped">
              {order.shippedAt ? formatDateTime(order.shippedAt) : "Not shipped yet"}
            </DetailRow>
            <DetailRow label="Delivered">
              {order.deliveredAt ? formatDateTime(order.deliveredAt) : "Not delivered yet"}
            </DetailRow>
            <DetailRow label="Cancelled">
              {order.cancelledAt ? formatDateTime(order.cancelledAt) : "Not cancelled"}
            </DetailRow>
            <DetailRow label="Last updated">
              {formatDateTime(order.updatedAt) || "Unknown"}
            </DetailRow>
          </dl>
        </section>

        {blockReason && (order.paymentStatus === "paid" || order.paymentStatus === "refunded") ? (
          <p className="rounded-xl bg-brand-cream/70 px-3.5 py-2.5 text-xs leading-relaxed text-brand-muted">
            {blockReason}
          </p>
        ) : null}
      </div>

      <div className="sticky bottom-0 flex flex-col-reverse gap-2 border-t border-brand-border bg-brand-surface px-6 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          className="h-11 w-full rounded-full border-brand-border bg-brand-surface px-5 text-sm font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-cream hover:text-brand-plum sm:w-auto"
        >
          Close
        </Button>
        {blockReason === null ? (
          <Button
            type="button"
            variant="outline"
            onClick={onRefund}
            className="h-11 w-full rounded-full border-[#fecdca] bg-[#fef3f2] px-5 text-sm font-semibold text-[#b42318] hover:bg-[#fee4e2] hover:text-[#912018] sm:w-auto"
          >
            <RotateCcw className="size-4" aria-hidden />
            Refund {formatPrice(order.amount)}
          </Button>
        ) : (
          <p className="flex items-center gap-2 text-xs text-brand-muted">
            <ShieldCheck className="size-3.5 shrink-0 text-brand-violet" aria-hidden />
            {blockReason}
          </p>
        )}
      </div>
    </div>
  );
}

function OrdersSkeleton() {
  return (
    <div aria-label="Loading marketplace orders" className="space-y-3.5">
      {[0, 1, 2].map((item) => (
        <div
          key={item}
          className="h-[264px] animate-pulse rounded-[1.4rem] border border-brand-border bg-brand-surface lg:h-[216px]"
        />
      ))}
    </div>
  );
}
