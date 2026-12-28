"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  CreditCard,
  ImageOff,
  Receipt,
  RefreshCw,
  TriangleAlert,
  Wallet,
} from "lucide-react";
import { Pagination } from "@/components/dashboard/pagination";
import {
  DashboardHeader,
  DashboardStatePanel,
  PaymentStatusBadge,
  StatCard,
} from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import {
  authFetch,
  describeApiError,
  normalizePaymentHistory,
  type PaymentHistoryItem,
  type PaymentHistoryResult,
} from "@/lib/dashboard-api";
import { formatDateTime, formatOrderRef, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

const PAGE_LIMIT = 6;

const STATUS_TABS: { value: string; label: string }[] = [
  { value: "all", label: "All" },
  { value: "paid", label: "Paid" },
  { value: "pending", label: "Pending" },
  { value: "failed", label: "Failed" },
  { value: "refunded", label: "Refunded" },
];

interface HistoryState {
  key: string;
  data: PaymentHistoryResult | null;
  error: string | null;
}

function methodLabel(method: string): string {
  const key = method.trim().toLowerCase();
  if (!key || key === "card") return "Card";
  return key.replace(/[_-]+/g, " ");
}

/**
 * Payment ledger for buyers (`/api/payments/mine`) and sellers
 * (`/api/payments/seller`). Amounts, counts and refund totals are computed by
 * the server aggregation; this component only renders the response.
 */
export function PaymentHistory({ variant }: { variant: "buyer" | "seller" }) {
  const isSeller = variant === "seller";
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [reloadToken, setReloadToken] = useState(0);
  const [state, setState] = useState<HistoryState | null>(null);

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("limit", String(PAGE_LIMIT));
    if (status !== "all") params.set("status", status);
    return params.toString();
  }, [page, status]);

  const requestKey = `${queryString}#${reloadToken}`;
  const endpoint = isSeller ? "/payments/seller" : "/payments/mine";

  useEffect(() => {
    let cancelled = false;
    authFetch<unknown>(`${endpoint}?${queryString}`).then((res) => {
      if (cancelled) return;
      if (!res.ok) {
        setState({
          key: requestKey,
          data: null,
          error: describeApiError(res, "We couldn't load your payment history."),
        });
        return;
      }
      setState({
        key: requestKey,
        data: normalizePaymentHistory(res.data, PAGE_LIMIT),
        error: null,
      });
    });
    return () => {
      cancelled = true;
    };
  }, [endpoint, queryString, requestKey]);

  const loading = state?.key !== requestKey;
  const data = state?.key === requestKey ? state.data : null;
  const error = state?.key === requestKey ? state.error : null;

  const changeStatus = (next: string) => {
    if (next === status) return;
    setStatus(next);
    setPage(1);
  };

  const retry = () => setReloadToken((token) => token + 1);

  return (
    <div className="space-y-6">
      <DashboardHeader
        eyebrow={
          <>
            <Wallet className="size-3.5" aria-hidden />
            {isSeller ? "Seller workspace" : "Buyer dashboard"}
          </>
        }
        title="Payment history"
        description={
          isSeller
            ? "Every incoming payment for your sales — transaction IDs, buyer details, payment status and refunded totals."
            : "Every checkout payment you have made — transaction IDs, sellers, amounts, status and refunds in one ledger."
        }
        actions={
          <Button
            asChild
            variant="outline"
            className="h-11 rounded-full border-brand-border bg-brand-surface px-5 text-sm font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-cream hover:text-brand-plum"
          >
            <Link href={isSeller ? "/dashboard/seller/sales" : "/dashboard/user/orders"}>
              <Receipt className="size-4" aria-hidden />
              {isSeller ? "My sales" : "My orders"}
            </Link>
          </Button>
        }
      />

      <section aria-label="Payment totals" className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Transactions"
          value={data ? data.summary.totalTransactions : "—"}
          hint="Matching current filter"
          icon={Receipt}
          accent="cream"
        />
        <StatCard
          label={isSeller ? "Total received" : "Total paid"}
          value={data ? formatPrice(data.summary.totalPaid) : "—"}
          hint="Completed payments"
          icon={Wallet}
          accent="lime"
        />
        <StatCard
          label="Paid transactions"
          value={data ? data.summary.paidCount : "—"}
          hint="Successfully settled"
          icon={CreditCard}
          accent="plum"
        />
        <StatCard
          label="Refunded amount"
          value={data ? formatPrice(data.summary.refundedAmount) : "—"}
          hint="Returned to buyers"
          icon={Receipt}
          accent="violet"
        />
      </section>

      <section className="rounded-[1.5rem] border border-brand-border bg-brand-surface p-4 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_24px_56px_-36px_rgba(36,19,47,0.4)] sm:p-5">
        <div role="group" aria-label="Filter payments by status" className="flex flex-wrap gap-2">
          {STATUS_TABS.map((tab) => {
            const active = status === tab.value;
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
              </button>
            );
          })}
        </div>
      </section>

      {loading ? (
        <div aria-label="Loading payment history" className="space-y-3.5">
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className="h-[150px] animate-pulse rounded-[1.4rem] border border-brand-border bg-brand-surface"
            />
          ))}
        </div>
      ) : error || !data ? (
        <DashboardStatePanel
          icon={TriangleAlert}
          tone="danger"
          title="We couldn't load your payment history"
          text={error || "Something went wrong while fetching transactions."}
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
      ) : data.payments.length === 0 ? (
        <DashboardStatePanel
          icon={CreditCard}
          title={status === "all" ? "No payments yet" : "No payments with this status"}
          text={
            status === "all"
              ? isSeller
                ? "When a buyer pays for one of your listings, the transaction will appear here."
                : "When you complete a secure checkout, the payment and its transaction ID will appear here."
              : "Try another status filter to see the rest of your payment ledger."
          }
        >
          {status !== "all" ? (
            <Button
              type="button"
              onClick={() => changeStatus("all")}
              className="h-11 rounded-full bg-brand-plum px-5 text-sm font-semibold text-brand-cream hover:bg-brand-plum/90"
            >
              View all payments
            </Button>
          ) : (
            <Button
              asChild
              className="group h-11 rounded-full bg-brand-plum px-5 text-sm font-semibold text-brand-cream hover:bg-brand-plum/90"
            >
              <Link href={isSeller ? "/dashboard/seller/listings" : "/listings"}>
                {isSeller ? "View my listings" : "Browse listings"}
                <ArrowRight
                  className="size-4 transition-transform duration-300 group-hover:translate-x-0.5"
                  aria-hidden
                />
              </Link>
            </Button>
          )}
        </DashboardStatePanel>
      ) : (
        <>
          <ul aria-label="Payment transactions" className="space-y-3.5">
            {data.payments.map((payment) => (
              <PaymentRow key={payment.id} payment={payment} isSeller={isSeller} />
            ))}
          </ul>
          <Pagination
            page={data.pagination.page}
            totalPages={data.pagination.totalPages}
            total={data.pagination.total}
            limit={data.pagination.limit}
            shown={data.payments.length}
            onPage={setPage}
            noun="payments"
          />
        </>
      )}
    </div>
  );
}

function PaymentRow({
  payment,
  isSeller,
}: {
  payment: PaymentHistoryItem;
  isSeller: boolean;
}) {
  const counterparty = isSeller
    ? payment.buyerName
    : payment.sellerBusinessName || payment.sellerName;
  const counterpartyEmail = isSeller ? payment.buyerEmail : payment.sellerEmail;
  const detailHref = isSeller
    ? "/dashboard/seller/sales"
    : `/dashboard/user/orders/${payment.orderId}`;

  return (
    <li className="rounded-[1.4rem] border border-brand-border bg-brand-surface p-3.5 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_20px_44px_-34px_rgba(36,19,47,0.4)] sm:p-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className="relative h-32 w-full shrink-0 overflow-hidden rounded-[1.05rem] bg-[#efeaf2] sm:h-[88px] sm:w-[108px]">
          {payment.listingImage ? (
            <Image
              src={payment.listingImage}
              alt=""
              fill
              sizes="(min-width: 640px) 108px, 100vw"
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
          <div className="flex flex-wrap items-center gap-2">
            <PaymentStatusBadge status={payment.status} />
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-brand-muted">
              Order {formatOrderRef(payment.orderId)}
            </span>
            <span className="text-xs text-brand-muted">{formatDateTime(payment.createdAt)}</span>
          </div>
          <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h2 className="font-display text-[1.08rem] font-semibold leading-snug tracking-[-0.015em] text-brand-plum">
              {payment.listingTitle}
            </h2>
            <span className="font-display text-lg font-bold tracking-[-0.02em] text-brand-plum">
              {formatPrice(payment.amount)}
            </span>
          </div>
          <dl className="mt-3 grid gap-2.5 rounded-2xl bg-brand-cream/70 p-3.5 text-[13px] leading-relaxed sm:grid-cols-2">
            <div>
              <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
                {isSeller ? "Buyer" : "Seller"}
              </dt>
              <dd className="mt-1 break-words text-brand-plum">
                {counterparty || "Bechedaw member"}
                {counterpartyEmail ? (
                  <span className="block break-all text-xs text-brand-muted">
                    {counterpartyEmail}
                  </span>
                ) : null}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
                Transaction
              </dt>
              <dd className="mt-1 break-words text-brand-plum">
                <span className="capitalize">{methodLabel(payment.method)}</span>
                {payment.transactionId ? (
                  <span className="block break-all font-mono text-[11px] text-brand-muted">
                    {payment.transactionId}
                  </span>
                ) : null}
              </dd>
            </div>
            {payment.orderStatus ? (
              <div>
                <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
                  Order status
                </dt>
                <dd className="mt-1 capitalize text-brand-plum">{payment.orderStatus}</dd>
              </div>
            ) : null}
            {payment.shippingAddress ? (
              <div>
                <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
                  Shipping address
                </dt>
                <dd className="mt-1 whitespace-pre-line text-brand-plum">
                  {payment.shippingAddress}
                </dd>
              </div>
            ) : null}
          </dl>
          {payment.orderId ? (
            <Link
              href={detailHref}
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-brand-violet underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
            >
              {isSeller ? "Open my sales" : "View order details & receipt"}
              <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          ) : null}
        </div>
      </div>
    </li>
  );
}
