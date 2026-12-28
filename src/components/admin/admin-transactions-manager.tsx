"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CreditCard,
  RefreshCw,
  Search,
  ShieldCheck,
  TriangleAlert,
  Wallet,
  X,
} from "lucide-react";
import { Pagination } from "@/components/dashboard/pagination";
import {
  DashboardHeader,
  DashboardStatePanel,
  OrderStatusBadge,
  StatCard,
} from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import {
  authFetch,
  describeApiError,
  normalizeAdminTransactionsPayload,
  type AdminTransaction,
  type AdminTransactionsResult,
} from "@/lib/dashboard-api";
import { formatCount, formatDateTime, formatOrderRef, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

const PAGE_LIMIT = 10;

type TransactionStatusFilter = "all" | "pending" | "paid" | "failed" | "refunded";

const TABS: { value: TransactionStatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "paid", label: "Paid" },
  { value: "pending", label: "Pending" },
  { value: "refunded", label: "Refunded" },
  { value: "failed", label: "Failed" },
];

const METHOD_LABELS: Record<string, string> = {
  card: "Card",
  stripe: "Stripe",
  bkash: "bKash",
  nagad: "Nagad",
  cod: "Cash on delivery",
  cash: "Cash",
  wallet: "Wallet",
};

const STATUS_META: Record<string, { label: string; className: string; dot: string }> = {
  paid: {
    label: "Paid",
    className: "border-brand-plum/10 bg-brand-lime/60 text-brand-plum",
    dot: "bg-brand-plum",
  },
  pending: {
    label: "Pending",
    className: "border-brand-violet/20 bg-brand-violet/10 text-brand-violet",
    dot: "bg-brand-violet",
  },
  failed: {
    label: "Failed",
    className: "border-[#fecdca] bg-[#fef3f2] text-[#b42318]",
    dot: "bg-[#d92d20]",
  },
  refunded: {
    label: "Refunded",
    className: "border-brand-border bg-brand-cream text-brand-muted",
    dot: "bg-brand-muted",
  },
};

function TransactionStatusBadge({ status }: { status: string }) {
  const key = status.toLowerCase();
  const meta = STATUS_META[key] ?? {
    label: key || "Unknown",
    className: "border-brand-border bg-brand-cream text-brand-muted",
    dot: "bg-brand-muted",
  };
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em]",
        meta.className
      )}
    >
      <span className={cn("size-1.5 rounded-full", meta.dot)} aria-hidden />
      {meta.label}
    </span>
  );
}

interface TransactionsState {
  key: string;
  data: AdminTransactionsResult | null;
  error: string | null;
}

function tabCount(
  tab: TransactionStatusFilter,
  statusCounts: AdminTransactionsResult["statusCounts"]
): number {
  if (tab === "all") return statusCounts.reduce((sum, row) => sum + row.count, 0);
  return statusCounts.find((row) => row.status.toLowerCase() === tab)?.count ?? 0;
}

export function AdminTransactionsManager() {
  const [status, setStatus] = useState<TransactionStatusFilter>("all");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);
  const [reloadToken, setReloadToken] = useState(0);
  const [result, setResult] = useState<TransactionsState | null>(null);

  const rangeInvalid = Boolean(fromDate && toDate && fromDate > toDate);

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("limit", String(PAGE_LIMIT));
    if (status !== "all") params.set("status", status);
    if (search) params.set("search", search);
    if (fromDate && !rangeInvalid) params.set("from", fromDate);
    if (toDate && !rangeInvalid) params.set("to", toDate);
    return params.toString();
  }, [fromDate, page, rangeInvalid, search, status, toDate]);

  const requestKey = `${queryString}#${reloadToken}`;

  useEffect(() => {
    let cancelled = false;
    authFetch<unknown>(`/admin/transactions?${queryString}`).then((res) => {
      if (cancelled) return;
      if (!res.ok) {
        setResult({
          key: requestKey,
          data: null,
          error:
            res.status === 403
              ? "Admin access is required to view the payment ledger."
              : describeApiError(res, "We couldn't load transactions right now."),
        });
        return;
      }
      setResult({
        key: requestKey,
        data: normalizeAdminTransactionsPayload(res.data),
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
  const counts = result?.data?.statusCounts ?? null;
  const hasFilters =
    search !== "" || status !== "all" || fromDate !== "" || toDate !== "";

  const retry = () => setReloadToken((token) => token + 1);

  const changeStatus = (next: TransactionStatusFilter) => {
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
    setFromDate("");
    setToDate("");
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <DashboardHeader
        eyebrow={
          <>
            <ShieldCheck className="size-3.5" aria-hidden />
            Admin console
          </>
        }
        title="Transactions"
        description="Every payment attempt on Bechedaw, joined with its order, buyer and seller. Search by transaction, order, member or listing and narrow the ledger by status or date."
      />

      {data ? (
        <section
          aria-label="Transaction summary"
          className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4"
        >
          <StatCard
            label="Transactions in view"
            value={formatCount(data.summary.totalTransactions)}
            hint={`${formatCount(data.summary.paidCount)} paid · ${formatCount(
              data.summary.refundedCount
            )} refunded`}
            icon={CreditCard}
            accent="cream"
          />
          <StatCard
            label="Paid volume"
            value={formatPrice(data.summary.paidVolume)}
            hint="Total value of paid transactions"
            icon={ArrowDownLeft}
            accent="lime"
          />
          <StatCard
            label="Refunded volume"
            value={formatPrice(data.summary.refundedVolume)}
            hint="Total value returned to buyers"
            icon={ArrowUpRight}
            accent="violet"
          />
          <StatCard
            label="Ledger volume"
            value={formatPrice(data.summary.totalVolume)}
            hint="Every transaction in the current filter"
            icon={Wallet}
            accent="plum"
          />
        </section>
      ) : null}

      {/* Filters */}
      <section className="space-y-4 rounded-[1.5rem] border border-brand-border bg-brand-surface p-4 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_24px_56px_-36px_rgba(36,19,47,0.4)] sm:p-5">
        <div role="group" aria-label="Filter transactions by status" className="flex flex-wrap gap-2">
          {TABS.map((tab) => {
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
                {counts ? (
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold leading-none",
                      active ? "bg-brand-lime text-brand-plum" : "bg-brand-cream text-brand-muted"
                    )}
                  >
                    {tabCount(tab.value, counts)}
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
            <label htmlFor="admin-transactions-search" className="sr-only">
              Search transactions
            </label>
            <input
              id="admin-transactions-search"
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search transaction ID, order, buyer, seller or listing…"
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

        <div className="grid gap-2.5 sm:grid-cols-2 lg:max-w-xl">
          <div>
            <label
              htmlFor="admin-transactions-from"
              className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-muted"
            >
              Transaction from
            </label>
            <input
              id="admin-transactions-from"
              type="date"
              value={fromDate}
              max={toDate || undefined}
              onChange={(event) => {
                setFromDate(event.target.value);
                setPage(1);
              }}
              aria-invalid={rangeInvalid}
              className={cn(
                "h-11 w-full rounded-full border bg-brand-cream/50 px-4 text-sm text-brand-plum focus-visible:bg-brand-surface focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-brand-violet/20",
                rangeInvalid ? "border-destructive/70" : "border-brand-border focus-visible:border-brand-violet"
              )}
            />
          </div>
          <div>
            <label
              htmlFor="admin-transactions-to"
              className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-muted"
            >
              Transaction to
            </label>
            <input
              id="admin-transactions-to"
              type="date"
              value={toDate}
              min={fromDate || undefined}
              onChange={(event) => {
                setToDate(event.target.value);
                setPage(1);
              }}
              aria-invalid={rangeInvalid}
              className={cn(
                "h-11 w-full rounded-full border bg-brand-cream/50 px-4 text-sm text-brand-plum focus-visible:bg-brand-surface focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-brand-violet/20",
                rangeInvalid ? "border-destructive/70" : "border-brand-border focus-visible:border-brand-violet"
              )}
            />
          </div>
        </div>

        {rangeInvalid ? (
          <p
            role="alert"
            className="rounded-xl border border-[#fecdca] bg-[#fef3f2]/70 px-3.5 py-2.5 text-[13px] font-medium text-[#b42318]"
          >
            The start date must be on or before the end date — adjust the range to filter the
            ledger.
          </p>
        ) : null}
      </section>

      {/* Results */}
      {loading ? (
        <TransactionsSkeleton />
      ) : error || !data ? (
        <DashboardStatePanel
          icon={TriangleAlert}
          tone="danger"
          title="We couldn't load transactions"
          text={error || "Something went wrong while fetching the payment ledger."}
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
      ) : data.transactions.length === 0 ? (
        hasFilters ? (
          <DashboardStatePanel
            icon={Search}
            title="No transactions match these filters"
            text="Try another status, a wider date range or a different search term — or clear the filters to see the whole ledger."
          >
            <Button
              type="button"
              onClick={clearFilters}
              className="h-11 rounded-full bg-brand-plum px-5 text-sm font-semibold text-brand-cream hover:bg-brand-plum/90"
            >
              Clear filters
            </Button>
          </DashboardStatePanel>
        ) : (
          <DashboardStatePanel
            icon={CreditCard}
            title="No transactions yet"
            text="When buyers pay for orders through Stripe, every payment record — pending, paid, failed or refunded — will appear here with its order, buyer and seller."
          />
        )
      ) : (
        <>
          <div className="hidden grid-cols-[minmax(0,1.1fr)_minmax(0,1.35fr)_minmax(0,1.2fr)_minmax(0,1.2fr)_auto] gap-4 px-5 pb-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-muted xl:grid">
            <span>Transaction</span>
            <span>Order</span>
            <span>Buyer</span>
            <span>Seller</span>
            <span className="text-right">Amount</span>
          </div>

          <ul aria-label="Transactions" className="space-y-3.5">
            {data.transactions.map((transaction) => (
              <TransactionRow key={transaction.id} transaction={transaction} />
            ))}
          </ul>

          <Pagination
            page={data.pagination.page}
            totalPages={data.pagination.totalPages}
            total={data.pagination.total}
            limit={data.pagination.limit}
            shown={data.transactions.length}
            noun="transactions"
            onPage={(next) => setPage(next)}
          />
        </>
      )}
    </div>
  );
}

function TransactionRow({ transaction }: { transaction: AdminTransaction }) {
  const method = METHOD_LABELS[transaction.method.toLowerCase()] ?? transaction.method;
  return (
    <li className="rounded-[1.4rem] border border-brand-border bg-brand-surface p-4 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_20px_44px_-34px_rgba(36,19,47,0.4)] sm:p-5">
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1.35fr)_minmax(0,1.2fr)_minmax(0,1.2fr)_auto] xl:items-start xl:gap-4">
        {/* Transaction */}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <TransactionStatusBadge status={transaction.status} />
            <span className="rounded-full bg-brand-cream px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-brand-muted">
              {method}
            </span>
          </div>
          <p className="mt-2 break-all font-mono text-xs font-semibold text-brand-plum">
            {transaction.transactionId || transaction.id}
          </p>
          <p className="mt-1 text-xs text-brand-muted">{formatDateTime(transaction.createdAt)}</p>
        </div>

        {/* Order */}
        <div className="min-w-0">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-muted xl:hidden">
            Order
          </p>
          <p className="mt-1 truncate text-sm font-semibold text-brand-plum xl:mt-0">
            {transaction.listingTitle}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[11px] font-semibold text-brand-muted">
              {transaction.orderId ? formatOrderRef(transaction.orderId) : "No order"}
            </span>
            {transaction.orderStatus ? (
              <OrderStatusBadge status={transaction.orderStatus} />
            ) : null}
          </div>
        </div>

        {/* Buyer */}
        <div className="min-w-0">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-muted xl:hidden">
            Buyer
          </p>
          <p className="mt-1 truncate text-sm font-semibold text-brand-plum xl:mt-0">
            {transaction.buyer.name || "Bechedaw buyer"}
          </p>
          {transaction.buyer.email ? (
            <p className="mt-0.5 break-all text-xs text-brand-muted">{transaction.buyer.email}</p>
          ) : null}
        </div>

        {/* Seller */}
        <div className="min-w-0">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-muted xl:hidden">
            Seller
          </p>
          <p className="mt-1 truncate text-sm font-semibold text-brand-plum xl:mt-0">
            {transaction.seller.businessName || transaction.seller.name || "Bechedaw seller"}
          </p>
          <p className="mt-0.5 break-all text-xs text-brand-muted">
            {transaction.seller.businessName && transaction.seller.name
              ? `${transaction.seller.name}${transaction.seller.email ? ` · ${transaction.seller.email}` : ""}`
              : transaction.seller.email || "No email on file"}
          </p>
        </div>

        {/* Amount */}
        <div className="flex items-baseline justify-between gap-3 border-t border-brand-border pt-3 xl:block xl:border-0 xl:pt-0 xl:text-right">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-muted xl:hidden">
            Amount
          </span>
          <span className="font-display text-lg font-bold tracking-[-0.02em] text-brand-plum">
            {formatPrice(transaction.amount)}
          </span>
        </div>
      </div>
    </li>
  );
}

function TransactionsSkeleton() {
  return (
    <div aria-label="Loading transactions" className="space-y-3.5">
      {[0, 1, 2, 3].map((item) => (
        <div
          key={item}
          className="h-[196px] animate-pulse rounded-[1.4rem] border border-brand-border bg-brand-surface xl:h-[108px]"
        />
      ))}
    </div>
  );
}
