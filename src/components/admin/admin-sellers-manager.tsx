"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Image from "next/image";
import {
  BadgeCheck,
  Ban,
  Check,
  Clock3,
  ExternalLink,
  Eye,
  FileText,
  ImageOff,
  LoaderCircle,
  PauseCircle,
  PlayCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  Store,
  TriangleAlert,
  UserX,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import {
  DashboardHeader,
  DashboardStatePanel,
  OrderStatusBadge,
  PaymentStatusBadge,
  StatusBadge,
  getInitials,
} from "@/components/dashboard/ui";
import { Pagination } from "@/components/dashboard/pagination";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  LEGACY_DOCUMENT_MESSAGE,
  authFetch,
  describeApiError,
  fetchSellerDocument,
  normalizeAdminSellerDetailPayload,
  normalizeAdminSellersPayload,
  type AdminSeller,
  type AdminSellerDetail,
  type AdminSellerStatusFilter,
  type AdminSellersResult,
} from "@/lib/dashboard-api";
import { formatCount, formatDateTime, formatListingDate, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

const PAGE_LIMIT = 6;
const REJECT_MAX = 500;

const TABS: { value: AdminSellerStatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];

type SellerAction = "approve" | "reject" | "suspend" | "unsuspend" | "ban" | "unban";
type SellerAccessAction = "suspend" | "unsuspend" | "ban" | "unban";

interface SellersResult {
  key: string;
  data: AdminSellersResult | null;
  error: string | null;
}

interface SellerDetailState {
  id: string;
  loading: boolean;
  data: AdminSellerDetail | null;
  error: string | null;
}

const ACCESS_COPY: Record<
  SellerAccessAction,
  { success: string; failure: string }
> = {
  suspend: {
    success: "Seller suspended.",
    failure: "We couldn't suspend this seller.",
  },
  unsuspend: {
    success: "Seller suspension lifted.",
    failure: "We couldn't lift the suspension.",
  },
  ban: {
    success: "Seller banned.",
    failure: "We couldn't ban this seller.",
  },
  unban: {
    success: "Seller ban lifted.",
    failure: "We couldn't lift the ban.",
  },
};

function tabCount(
  tab: AdminSellerStatusFilter,
  counts: AdminSellersResult["counts"] | null
): number | null {
  if (!counts) return null;
  if (tab === "all") return counts.pending + counts.approved + counts.rejected;
  return counts[tab];
}

function formatDateOrFallback(value: string | null | undefined, fallback: string): string {
  if (!value) return fallback;
  return formatListingDate(value) || fallback;
}

export function AdminSellersManager({
  initialStatus = "all",
}: {
  initialStatus?: AdminSellerStatusFilter;
}) {
  const [status, setStatus] = useState<AdminSellerStatusFilter>(initialStatus);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [reloadToken, setReloadToken] = useState(0);
  const [result, setResult] = useState<SellersResult | null>(null);
  const [busy, setBusy] = useState<{ id: string; action: SellerAction } | null>(null);

  const [rejectTarget, setRejectTarget] = useState<AdminSeller | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectError, setRejectError] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState(false);

  const [detail, setDetail] = useState<SellerDetailState | null>(null);
  const [accessBusy, setAccessBusy] = useState<{
    id: string;
    action: SellerAccessAction;
  } | null>(null);
  const [banTarget, setBanTarget] = useState<AdminSeller | null>(null);
  const [banError, setBanError] = useState<string | null>(null);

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
    authFetch<unknown>(`/admin/sellers?${queryString}`).then((res) => {
      if (cancelled) return;
      if (!res.ok) {
        setResult({
          key: requestKey,
          data: null,
          error:
            res.status === 403
              ? "Admin access is required to review seller applications."
              : describeApiError(res, "We couldn't load seller applications right now."),
        });
        return;
      }
      setResult({ key: requestKey, data: normalizeAdminSellersPayload(res.data), error: null });
    });
    return () => {
      cancelled = true;
    };
  }, [queryString, requestKey]);

  const loading = result?.key !== requestKey;
  const data = result?.key === requestKey ? result.data : null;
  const error = result?.key === requestKey ? result.error : null;
  const counts = result?.data?.counts ?? null;
  const hasFilters = search !== "" || status !== "all";

  const retry = () => setReloadToken((token) => token + 1);

  /** Refresh after a decision; step back a page if the last card on it left the view. */
  const refreshAfter = (leavesView: boolean) => {
    if (leavesView && data !== null && data.sellers.length === 1 && page > 1) {
      setPage((current) => Math.max(1, current - 1));
    } else {
      retry();
    }
  };

  const changeStatus = (next: AdminSellerStatusFilter) => {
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

  const approveSeller = async (seller: AdminSeller) => {
    if (busy) return;
    setBusy({ id: seller.id, action: "approve" });
    const res = await authFetch(`/admin/sellers/${seller.id}`, {
      method: "PATCH",
      body: JSON.stringify({ action: "approve" }),
    });
    setBusy(null);

    if (!res.ok) {
      toast.error(describeApiError(res, "We couldn't approve this seller."));
      return;
    }

    toast.success(res.message || "Seller approved.", {
      description: `${seller.businessName || seller.application?.businessName || seller.name} can now publish listings.`,
    });
    refreshAfter(status !== "all");
  };

  const changeAccess = async (seller: AdminSeller, action: SellerAccessAction) => {
    if (accessBusy) return;
    setAccessBusy({ id: seller.id, action });
    const res = await authFetch<{ seller?: unknown }>(`/admin/sellers/${seller.id}/access`, {
      method: "PATCH",
      body: JSON.stringify({ action }),
    });
    setAccessBusy(null);

    if (!res.ok) {
      toast.error(describeApiError(res, ACCESS_COPY[action].failure));
      return;
    }

    toast.success(res.message || ACCESS_COPY[action].success, {
      description:
        action === "suspend"
          ? "They can still buy, but can't list new items or fulfil orders while suspended."
          : action === "ban"
            ? "They can no longer sign in to Bechedaw."
            : "Their seller tools are available again.",
    });
    setBanTarget(null);
    setBanError(null);
    refreshAfter(false);
  };

  const openDetail = (seller: AdminSeller) => {
    setDetail({ id: seller.id, loading: true, data: null, error: null });
    authFetch<unknown>(`/admin/sellers/${seller.id}`).then((res) => {
      setDetail((current) => {
        if (!current || current.id !== seller.id) return current;
        if (!res.ok) {
          return {
            ...current,
            loading: false,
            error: describeApiError(res, "We couldn't load this seller's listings and sales."),
          };
        }
        const parsed = normalizeAdminSellerDetailPayload(res.data);
        if (!parsed) {
          return {
            ...current,
            loading: false,
            error: "This seller's details came back in an unexpected format. Please try again.",
          };
        }
        return { id: seller.id, loading: false, data: parsed, error: null };
      });
    });
  };

  const openReject = (seller: AdminSeller) => {
    setRejectTarget(seller);
    setRejectReason("");
    setRejectError(null);
  };

  const confirmReject = async () => {
    if (!rejectTarget || rejecting) return;
    const reason = rejectReason.trim();
    if (!reason) {
      setRejectError("Tell the seller why their application was rejected.");
      return;
    }
    if (reason.length > REJECT_MAX) {
      setRejectError(`Keep the reason under ${REJECT_MAX} characters (${reason.length}/${REJECT_MAX}).`);
      return;
    }

    setRejecting(true);
    const res = await authFetch(`/admin/sellers/${rejectTarget.id}`, {
      method: "PATCH",
      body: JSON.stringify({ action: "reject", rejectionReason: reason }),
    });
    setRejecting(false);

    if (!res.ok) {
      setRejectError(describeApiError(res, "We couldn't reject this application. Please try again."));
      return;
    }

    toast.success(res.message || "Seller application rejected.", {
      description: "The seller will see your note and can update their details to reapply.",
    });
    const leavesView = status !== "all";
    setRejectTarget(null);
    refreshAfter(leavesView);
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
        title="Seller applications"
        description="Review everyone who wants to open a shop. Approved sellers can publish listings that you moderate; rejected applicants see your note and can fix their details and reapply."
      />

      {/* Filters */}
      <section className="space-y-4 rounded-[1.5rem] border border-brand-border bg-brand-surface p-4 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_24px_56px_-36px_rgba(36,19,47,0.4)] sm:p-5">
        <div role="group" aria-label="Filter sellers by status" className="flex flex-wrap gap-2">
          {TABS.map((tab) => {
            const active = status === tab.value;
            const count = tabCount(tab.value, counts);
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
            <label htmlFor="admin-sellers-search" className="sr-only">
              Search seller applications
            </label>
            <Input
              id="admin-sellers-search"
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search by name, email or shop name…"
              className="h-11 rounded-full border-brand-border bg-brand-cream/50 pl-10 pr-9 text-sm text-brand-plum placeholder:text-brand-muted/70 focus-visible:border-brand-violet focus-visible:bg-brand-surface focus-visible:ring-3 focus-visible:ring-brand-violet/20"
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
      </section>

      {/* Results */}
      {loading ? (
        <SellersSkeleton />
      ) : error || !data ? (
        <DashboardStatePanel
          icon={TriangleAlert}
          tone="danger"
          title="We couldn't load seller applications"
          text={error || "Something went wrong while fetching applications."}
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
      ) : data.sellers.length === 0 ? (
        hasFilters ? (
          <DashboardStatePanel
            icon={Search}
            title="No seller applications match these filters"
            text="Try another status or a different search term — or clear the filters to see every seller account."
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
            icon={Store}
            title="No seller applications yet"
            text="When members register as sellers or apply from their buyer dashboard, their shop details will show up here for review."
          >
            <Button
              asChild
              variant="outline"
              className="h-11 rounded-full border-brand-border bg-brand-surface px-5 text-sm font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-cream hover:text-brand-plum"
            >
              <a href="/dashboard/admin/listings?status=pending">Moderate pending listings</a>
            </Button>
          </DashboardStatePanel>
        )
      ) : (
        <>
          <ul aria-label="Seller applications" className="space-y-3.5">
            {data.sellers.map((seller) => {
              const application = seller.application;
              const shopName = seller.businessName || application?.businessName || "";
              const shopDescription =
                seller.businessDescription || application?.businessDescription || "";
              const reviewedBy = application?.reviewedBy ?? null;
              const rowBusy = busy?.id === seller.id;
              const approveBusy = rowBusy && busy?.action === "approve";
              const isRejected = seller.sellerStatus === "rejected";
              const isApproved = seller.sellerStatus === "approved";
              const isPending = seller.sellerStatus === "pending";
              const accessRowBusy = accessBusy?.id === seller.id;
              const activeAccess = accessRowBusy ? accessBusy?.action : null;
              const suspended = seller.isSuspended;
              const banned = seller.isBanned;

              return (
                <li
                  key={seller.id}
                  className="rounded-[1.4rem] border border-brand-border bg-brand-surface p-4 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_20px_44px_-34px_rgba(36,19,47,0.4)] sm:p-5"
                >
                  <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:gap-6">
                    <div className="min-w-0 flex-1 space-y-4">
                      {/* Identity */}
                      <div className="flex items-start gap-3">
                        <span
                          className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-full bg-brand-violet/10 font-display text-sm font-semibold text-brand-violet"
                          aria-hidden
                        >
                          {seller.profileImage ? (
                            <Image
                              src={seller.profileImage}
                              alt=""
                              width={48}
                              height={48}
                              unoptimized
                              className="size-full object-cover"
                            />
                          ) : (
                            getInitials(seller.name)
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="break-words font-display text-[1.1rem] font-semibold leading-snug tracking-[-0.015em] text-brand-plum">
                              {seller.name}
                            </h2>
                            <StatusBadge status={seller.sellerStatus} />
                            {seller.isBanned ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#b42318] px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-white">
                                <Ban className="size-3" aria-hidden />
                                Banned
                              </span>
                            ) : seller.isSuspended ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#f5d9a8] px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#93370d]">
                                <PauseCircle className="size-3" aria-hidden />
                                Suspended
                              </span>
                            ) : null}
                          </div>
                          <p className="mt-1 break-words text-xs text-brand-muted">
                            {seller.email}
                            {seller.phone ? ` · ${seller.phone}` : ""}
                          </p>
                          {seller.address ? (
                            <p className="mt-0.5 break-words text-xs text-brand-muted">
                              {seller.address}
                            </p>
                          ) : null}
                        </div>
                      </div>

                      {/* Application details */}
                      <dl className="grid gap-3.5 rounded-2xl bg-brand-cream/70 p-4 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
                        <div className="min-w-0">
                          <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
                            Shop name
                          </dt>
                          <dd className="mt-1 break-words text-sm font-semibold text-brand-plum">
                            {shopName || "Not provided yet"}
                          </dd>
                        </div>
                        <div className="min-w-0">
                          <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
                            NID / document
                          </dt>
                          <dd className="mt-1 break-words text-sm text-brand-plum">
                            {application?.nidOrDocument || "Not on file"}
                            {application?.documentUploaded && application.documentLegacy ? (
                              <span
                                role="status"
                                className="mt-1.5 block text-xs font-medium leading-relaxed text-[#93370d]"
                              >
                                {LEGACY_DOCUMENT_MESSAGE}
                              </span>
                            ) : application?.documentUploaded ? (
                              <SellerDocumentAction key={seller.id} sellerId={seller.id} />
                            ) : null}
                          </dd>
                        </div>
                        <div className="min-w-0 sm:col-span-2">
                          <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
                            What they&apos;ll sell
                          </dt>
                          <dd className="mt-1 break-words text-sm leading-relaxed text-brand-muted">
                            {shopDescription || "No shop description was provided."}
                          </dd>
                        </div>
                      </dl>

                      {isPending && !application ? (
                        <p className="flex items-start gap-2 rounded-xl border border-[#f5d9a8] bg-[#fff8ea] px-3.5 py-2.5 text-xs leading-relaxed text-[#93370d]">
                          <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                          <span>
                            This account registered as a seller but hasn&apos;t submitted shop
                            details yet. You can still approve them or reject the account with a
                            note.
                          </span>
                        </p>
                      ) : null}

                      {isRejected ? (
                        <div className="rounded-2xl border border-[#fecdca] bg-[#fef3f2]/70 px-4 py-3">
                          <p className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#b42318]">
                            <XCircle className="size-3.5" aria-hidden />
                            Reason sent to the seller
                          </p>
                          <p className="mt-1 break-words text-sm leading-relaxed text-[#7a271a]">
                            {application?.rejectionReason ||
                              "No reason was recorded. Approving this account lets the seller list items straight away."}
                          </p>
                        </div>
                      ) : null}

                      {/* Review trail */}
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-brand-muted">
                        <span className="inline-flex items-center gap-1.5">
                          <FileText className="size-3.5 text-brand-violet" aria-hidden />
                          {application
                            ? `Applied ${formatDateOrFallback(
                                application.updatedAt ?? application.createdAt,
                                "recently"
                              )}`
                            : `Account created ${formatDateOrFallback(seller.createdAt, "recently")}`}
                        </span>
                        {reviewedBy && application?.reviewedAt ? (
                          <span className="flex min-w-0 max-w-full items-start gap-1.5">
                            <BadgeCheck className="mt-0.5 size-3.5 shrink-0 text-brand-violet" aria-hidden />
                            <span className="min-w-0 break-words">
                              {isRejected ? "Rejected" : "Approved"} by{" "}
                              <span className="font-medium text-brand-plum">
                                {reviewedBy.name || reviewedBy.email}
                              </span>
                              {reviewedBy.name && reviewedBy.email
                                ? ` (${reviewedBy.email})`
                                : ""}{" "}
                              on {formatDateOrFallback(application.reviewedAt, "recently")}
                            </span>
                          </span>
                        ) : isPending && application ? (
                          <span className="inline-flex items-center gap-1.5">
                            <Clock3 className="size-3.5 text-brand-violet" aria-hidden />
                            Waiting for a decision
                          </span>
                        ) : null}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-wrap items-center gap-2 lg:w-[148px] lg:shrink-0 lg:flex-col lg:items-stretch">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => openDetail(seller)}
                        className="h-9 rounded-full border-brand-border bg-brand-surface px-3.5 text-xs font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-cream hover:text-brand-plum"
                      >
                        <Eye className="size-3.5" aria-hidden />
                        Listings &amp; sales
                      </Button>

                      {isPending || isRejected ? (
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => approveSeller(seller)}
                          disabled={busy !== null}
                          className="h-9 rounded-full bg-brand-plum px-3.5 text-xs font-semibold text-brand-cream hover:bg-brand-plum/90"
                        >
                          {approveBusy ? (
                            <LoaderCircle className="size-3.5 animate-spin" aria-hidden />
                          ) : (
                            <Check className="size-3.5" aria-hidden />
                          )}
                          {isRejected ? "Approve" : "Approve seller"}
                        </Button>
                      ) : null}

                      {isPending ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => openReject(seller)}
                          disabled={busy !== null}
                          className="h-9 rounded-full border-[#fecdca] bg-brand-surface px-3.5 text-xs font-semibold text-[#b42318] hover:bg-[#fef3f2] hover:text-[#912018]"
                        >
                          <UserX className="size-3.5" aria-hidden />
                          Reject
                        </Button>
                      ) : null}

                      {isApproved ? (
                        <span className="inline-flex items-center justify-center gap-1.5 rounded-full bg-brand-lime/45 px-3 py-2 text-center text-xs font-semibold text-brand-plum">
                          <BadgeCheck className="size-3.5" aria-hidden />
                          Approved to sell
                        </span>
                      ) : null}

                      {isApproved && banned ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => changeAccess(seller, "unban")}
                          disabled={accessBusy !== null}
                          className="h-9 rounded-full border-brand-border bg-brand-surface px-3.5 text-xs font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-cream hover:text-brand-plum"
                        >
                          {activeAccess === "unban" ? (
                            <LoaderCircle className="size-3.5 animate-spin" aria-hidden />
                          ) : (
                            <PlayCircle className="size-3.5" aria-hidden />
                          )}
                          Unban seller
                        </Button>
                      ) : null}

                      {isApproved && !banned && suspended ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => changeAccess(seller, "unsuspend")}
                          disabled={accessBusy !== null}
                          className="h-9 rounded-full border-brand-border bg-brand-surface px-3.5 text-xs font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-cream hover:text-brand-plum"
                        >
                          {activeAccess === "unsuspend" ? (
                            <LoaderCircle className="size-3.5 animate-spin" aria-hidden />
                          ) : (
                            <PlayCircle className="size-3.5" aria-hidden />
                          )}
                          Lift suspension
                        </Button>
                      ) : null}

                      {isApproved && !banned && !suspended ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => changeAccess(seller, "suspend")}
                          disabled={accessBusy !== null}
                          className="h-9 rounded-full border-[#f5d9a8] bg-brand-surface px-3.5 text-xs font-semibold text-[#93370d] hover:bg-[#fff8ea] hover:text-[#7a2e0e]"
                        >
                          {activeAccess === "suspend" ? (
                            <LoaderCircle className="size-3.5 animate-spin" aria-hidden />
                          ) : (
                            <PauseCircle className="size-3.5" aria-hidden />
                          )}
                          Suspend seller
                        </Button>
                      ) : null}

                      {isApproved && !banned ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setBanError(null);
                            setBanTarget(seller);
                          }}
                          disabled={accessBusy !== null}
                          className="h-9 rounded-full border-[#fecdca] bg-brand-surface px-3.5 text-xs font-semibold text-[#b42318] hover:bg-[#fef3f2] hover:text-[#912018]"
                        >
                          <Ban className="size-3.5" aria-hidden />
                          Ban seller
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
            shown={data.sellers.length}
            noun="sellers"
            onPage={(next) => setPage(next)}
          />
        </>
      )}

      {/* Reject confirmation dialog */}
      <Dialog
        open={rejectTarget !== null}
        onOpenChange={(open) => {
          if (!open && !rejecting) setRejectTarget(null);
        }}
      >
        <DialogContent className="rounded-[1.5rem] border border-brand-border bg-brand-surface p-6 text-brand-plum shadow-[0_32px_64px_-24px_rgba(36,19,47,0.5)] sm:max-w-lg">
          <DialogHeader className="text-left">
            <DialogTitle className="font-display text-xl font-semibold tracking-[-0.02em] text-brand-plum">
              Reject this seller application?
            </DialogTitle>
            <DialogDescription className="text-sm leading-relaxed text-brand-muted">
              {rejectTarget ? (
                <>
                  <span className="font-medium text-brand-plum">{rejectTarget.name}</span>
                  {rejectTarget.businessName || rejectTarget.application?.businessName
                    ? ` (${rejectTarget.businessName || rejectTarget.application?.businessName})`
                    : ""}{" "}
                  won&apos;t be able to publish listings. They&apos;ll see your note on their
                  dashboard and can update their details and reapply.
                </>
              ) : null}
            </DialogDescription>
          </DialogHeader>

          <div className="mt-1 space-y-2">
            <Label
              htmlFor="admin-seller-reject-reason"
              className="text-[13px] font-semibold text-brand-plum"
            >
              Reason for the applicant
            </Label>
            <Textarea
              id="admin-seller-reject-reason"
              rows={4}
              value={rejectReason}
              maxLength={REJECT_MAX}
              onChange={(event) => {
                setRejectReason(event.target.value);
                if (rejectError) setRejectError(null);
              }}
              placeholder="e.g. The shop description is too vague, or the document reference can't be verified."
              aria-invalid={Boolean(rejectError)}
              aria-describedby={
                rejectError
                  ? "admin-seller-reject-reason-error"
                  : "admin-seller-reject-reason-hint"
              }
              className="min-h-28 rounded-2xl border-brand-border bg-brand-cream/50 px-4 py-3 text-[15px] leading-relaxed text-brand-plum placeholder:text-brand-muted/70 focus-visible:border-brand-violet focus-visible:bg-brand-surface focus-visible:ring-3 focus-visible:ring-brand-violet/20 aria-invalid:border-destructive/70"
            />
            {rejectError ? (
              <p
                id="admin-seller-reject-reason-error"
                role="alert"
                className="text-[13px] font-medium text-destructive"
              >
                {rejectError}
              </p>
            ) : (
              <p
                id="admin-seller-reject-reason-hint"
                className="text-xs leading-relaxed text-brand-muted"
              >
                Be clear about what to change — the applicant sees this note word for word.{" "}
                <span className="font-mono text-[11px]">
                  {rejectReason.trim().length}/{REJECT_MAX}
                </span>
              </p>
            )}
          </div>

          <DialogFooter className="mt-2 flex-row justify-end gap-2 border-0 bg-transparent p-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setRejectTarget(null)}
              disabled={rejecting}
              className="h-10 rounded-full border-brand-border bg-brand-surface px-4 text-[13px] font-semibold text-brand-plum hover:bg-brand-cream hover:text-brand-plum"
            >
              Keep application
            </Button>
            <Button
              type="button"
              onClick={confirmReject}
              disabled={rejecting}
              className="h-10 rounded-full bg-[#b42318] px-4 text-[13px] font-semibold text-white hover:bg-[#912018]"
            >
              {rejecting ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden />
              ) : (
                <UserX className="size-4" aria-hidden />
              )}
              {rejecting ? "Rejecting…" : "Reject application"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Ban confirmation dialog */}
      <Dialog
        open={banTarget !== null}
        onOpenChange={(open) => {
          if (!open && !accessBusy) {
            setBanTarget(null);
            setBanError(null);
          }
        }}
      >
        <DialogContent className="rounded-[1.5rem] border border-brand-border bg-brand-surface p-6 text-brand-plum shadow-[0_32px_64px_-24px_rgba(36,19,47,0.5)] sm:max-w-lg">
          <DialogHeader className="text-left">
            <DialogTitle className="font-display text-xl font-semibold tracking-[-0.02em] text-brand-plum">
              Ban this seller?
            </DialogTitle>
            <DialogDescription className="text-sm leading-relaxed text-brand-muted">
              {banTarget ? (
                <>
                  <span className="font-medium text-brand-plum">{banTarget.name}</span>
                  {banTarget.businessName || banTarget.application?.businessName
                    ? ` (${banTarget.businessName || banTarget.application?.businessName})`
                    : ""}{" "}
                  won&apos;t be able to sign in, buy or sell on Bechedaw. Their listings are
                  hidden from buyers and existing orders stay on record. You can unban the account
                  later.
                </>
              ) : null}
            </DialogDescription>
          </DialogHeader>

          {banError ? (
            <p
              role="alert"
              className="rounded-xl border border-[#fecdca] bg-[#fef3f2]/70 px-3.5 py-2.5 text-[13px] font-medium leading-relaxed text-[#b42318]"
            >
              {banError}
            </p>
          ) : null}

          <DialogFooter className="mt-2 flex-row justify-end gap-2 border-0 bg-transparent p-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setBanTarget(null);
                setBanError(null);
              }}
              disabled={accessBusy !== null}
              className="h-10 rounded-full border-brand-border bg-brand-surface px-4 text-[13px] font-semibold text-brand-plum hover:bg-brand-cream hover:text-brand-plum"
            >
              Keep account active
            </Button>
            <Button
              type="button"
              onClick={() => {
                if (banTarget) void changeAccess(banTarget, "ban");
              }}
              disabled={accessBusy !== null}
              className="h-10 rounded-full bg-[#b42318] px-4 text-[13px] font-semibold text-white hover:bg-[#912018]"
            >
              {accessBusy?.action === "ban" ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden />
              ) : (
                <Ban className="size-4" aria-hidden />
              )}
              {accessBusy?.action === "ban" ? "Banning…" : "Ban seller"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Seller detail dialog: listings + sales */}
      <Dialog
        open={detail !== null}
        onOpenChange={(open) => {
          if (!open) setDetail(null);
        }}
      >
        <DialogContent className="max-h-[88vh] overflow-y-auto rounded-[1.5rem] border border-brand-border bg-brand-surface p-5 text-brand-plum shadow-[0_32px_64px_-24px_rgba(36,19,47,0.5)] sm:max-w-2xl sm:p-6">
          <DialogHeader className="text-left">
            <DialogTitle className="font-display text-xl font-semibold tracking-[-0.02em] text-brand-plum">
              {detail?.data
                ? detail.data.seller.businessName || detail.data.seller.name
                : "Seller listings & sales"}
            </DialogTitle>
            <DialogDescription className="text-sm leading-relaxed text-brand-muted">
              {detail?.data
                ? `${detail.data.seller.name}${
                    detail.data.seller.email ? ` · ${detail.data.seller.email}` : ""
                  }`
                : "Their listings on Bechedaw and every order buyers placed for them."}
            </DialogDescription>
          </DialogHeader>

          {detail?.loading ? (
            <div aria-label="Loading seller details" className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {[0, 1, 2, 3, 4, 5].map((item) => (
                  <div
                    key={item}
                    className="h-[72px] animate-pulse rounded-2xl border border-brand-border bg-brand-cream/60"
                  />
                ))}
              </div>
              <div className="h-36 animate-pulse rounded-2xl border border-brand-border bg-brand-cream/60" />
              <div className="h-36 animate-pulse rounded-2xl border border-brand-border bg-brand-cream/60" />
            </div>
          ) : detail?.error || !detail?.data ? (
            <div className="rounded-2xl border border-[#fecdca] bg-[#fef3f2]/70 px-4 py-5 text-center">
              <p className="text-sm font-medium leading-relaxed text-[#b42318]">
                {detail?.error || "We couldn't load this seller's details."}
              </p>
            </div>
          ) : (
            <SellerDetailBody detail={detail.data} />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SellerDetailBody({ detail }: { detail: AdminSellerDetail }) {
  const { seller, listings, sales, stats } = detail;

  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        <DetailStat label="Listings" value={formatCount(stats.listings)} />
        <DetailStat label="Live now" value={formatCount(stats.liveListings)} />
        <DetailStat label="Sold listings" value={formatCount(stats.soldListings)} />
        <DetailStat label="Orders received" value={formatCount(stats.orders)} />
        <DetailStat label="Paid orders" value={formatCount(stats.paidOrders)} />
        <DetailStat label="Sales revenue" value={formatPrice(stats.revenue)} highlight />
      </dl>

      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge status={seller.sellerStatus} />
        {seller.isBanned ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#b42318] px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-white">
            <Ban className="size-3" aria-hidden />
            Banned
          </span>
        ) : seller.isSuspended ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#f5d9a8] px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#93370d]">
            <PauseCircle className="size-3" aria-hidden />
            Suspended
          </span>
        ) : null}
        {seller.businessName ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-brand-cream px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-brand-muted">
            <Store className="size-3" aria-hidden />
            {seller.businessName}
          </span>
        ) : null}
      </div>

      {seller.businessDescription ? (
        <p className="rounded-2xl bg-brand-cream/70 px-4 py-3 text-sm leading-relaxed text-brand-muted">
          {seller.businessDescription}
        </p>
      ) : null}

      {seller.application?.documentUploaded ? (
        <section
          aria-label="Seller verification document"
          className="rounded-2xl border border-brand-border bg-brand-cream/40 p-3.5"
        >
          <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
            NID / business document
          </h3>
          {seller.application.documentLegacy ? (
            <p
              role="status"
              className="mt-1.5 rounded-xl border border-[#f5d9a8] bg-[#fff8ea] px-3.5 py-2.5 text-xs font-medium leading-relaxed text-[#93370d]"
            >
              {LEGACY_DOCUMENT_MESSAGE}
            </p>
          ) : (
            <>
              <p className="mt-1 text-xs leading-relaxed text-brand-muted">
                Stored privately by the seller. Opening it fetches the file securely from
                Bechedaw for admin review only.
              </p>
              <SellerDocumentAction key={seller.id} sellerId={seller.id} />
            </>
          )}
        </section>
      ) : seller.application?.nidOrDocument ? (
        <p className="rounded-2xl bg-brand-cream/70 px-4 py-3 text-sm leading-relaxed text-brand-muted">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
            Document on file:{" "}
          </span>
          {seller.application.nidOrDocument}
        </p>
      ) : null}

      <section aria-label="Seller listings" className="rounded-2xl border border-brand-border p-3.5">
        <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
          Listings ({formatCount(listings.length)})
        </h3>
        {listings.length === 0 ? (
          <p className="mt-2 rounded-xl bg-brand-cream/60 px-3 py-4 text-center text-xs leading-relaxed text-brand-muted">
            {seller.sellerStatus === "approved"
              ? "This seller hasn't published any listings yet."
              : "Listings appear here once the seller is approved and starts publishing."}
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-brand-border">
            {listings.map((listing) => (
              <li key={listing.id} className="flex items-center gap-3 py-2.5">
                <span className="relative grid size-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-[#efeaf2] text-brand-muted" aria-hidden>
                  {listing.images[0] ? (
                    <Image
                      src={listing.images[0]}
                      alt=""
                      fill
                      sizes="44px"
                      unoptimized
                      className="object-cover"
                    />
                  ) : (
                    <ImageOff className="size-4" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-brand-plum">
                    {listing.title}
                  </p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-brand-muted">
                    <span className="font-semibold text-brand-plum">
                      {formatPrice(listing.price)}
                    </span>
                    <StatusBadge status={listing.status} />
                    {listing.createdAt ? (
                      <span>Added {formatListingDate(listing.createdAt)}</span>
                    ) : null}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-label="Seller sales" className="rounded-2xl border border-brand-border p-3.5">
        <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
          Sales ({formatCount(sales.length)})
        </h3>
        {sales.length === 0 ? (
          <p className="mt-2 rounded-xl bg-brand-cream/60 px-3 py-4 text-center text-xs leading-relaxed text-brand-muted">
            No orders yet. When a buyer checks out one of this seller&apos;s listings, the sale
            will show up here.
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-brand-border">
            {sales.map((order) => (
              <li key={order.id} className="flex items-start gap-3 py-2.5">
                <span className="relative grid size-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-[#efeaf2] text-brand-muted" aria-hidden>
                  {order.listing?.image ? (
                    <Image
                      src={order.listing.image}
                      alt=""
                      fill
                      sizes="44px"
                      unoptimized
                      className="object-cover"
                    />
                  ) : (
                    <ImageOff className="size-4" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-brand-plum">
                    {order.listing?.title || "Bechedaw listing"}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-brand-muted">
                    Buyer:{" "}
                    <span className="font-medium text-brand-plum">
                      {order.buyer?.name || "Bechedaw member"}
                    </span>
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <OrderStatusBadge status={order.status} />
                    <PaymentStatusBadge status={order.paymentStatus} />
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-brand-muted">
                      {formatDateTime(order.createdAt)}
                    </span>
                  </div>
                </div>
                <span className="shrink-0 font-display text-sm font-bold tracking-[-0.02em] text-brand-plum">
                  {formatPrice(order.amount)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

/**
 * Admin-only control that downloads a seller's private NID / business document
 * as an authenticated blob from the Bechedaw API and opens it in a new tab.
 * The local blob URL is revoked when it is replaced or the panel closes.
 */
function SellerDocumentAction({ sellerId }: { sellerId: string }) {
  const [busy, setBusy] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const openDocument = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    const res = await fetchSellerDocument(sellerId);
    setBusy(false);
    if (!res.ok || !res.data) {
      setError(
        describeApiError(
          res,
          "We couldn't load this document right now. Ask the seller to upload it again."
        )
      );
      return;
    }
    const objectUrl = URL.createObjectURL(res.data.blob);
    setPreviewUrl(objectUrl);
    window.open(objectUrl, "_blank", "noopener,noreferrer");
  };

  return (
    <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
      <button
        type="button"
        onClick={() => void openDocument()}
        disabled={busy}
        className="inline-flex h-8 items-center gap-1.5 rounded-full border border-brand-violet/30 bg-brand-surface px-3 text-xs font-semibold text-brand-violet transition-colors hover:border-brand-violet hover:bg-brand-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet disabled:opacity-60"
      >
        {busy ? (
          <LoaderCircle className="size-3.5 animate-spin" aria-hidden />
        ) : (
          <Eye className="size-3.5" aria-hidden />
        )}
        {busy ? "Loading document…" : previewUrl ? "View document again" : "View document"}
      </button>
      {previewUrl ? (
        <a
          href={previewUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs font-semibold text-brand-violet underline decoration-brand-violet/40 underline-offset-4 transition-colors hover:text-brand-plum focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
        >
          <ExternalLink className="size-3.5" aria-hidden />
          Open in a new tab
        </a>
      ) : null}
      {error ? (
        <span role="alert" className="basis-full text-xs font-medium leading-relaxed text-[#b42318]">
          {error}
        </span>
      ) : null}
    </span>
  );
}

function DetailStat({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl px-3.5 py-3",
        highlight ? "bg-brand-plum text-brand-cream" : "bg-brand-cream/70"
      )}
    >
      <dt
        className={cn(
          "font-mono text-[10px] font-semibold uppercase tracking-[0.14em]",
          highlight ? "text-brand-lime" : "text-brand-muted"
        )}
      >
        {label}
      </dt>
      <dd className="mt-1 font-display text-lg font-bold tracking-[-0.02em]">{value}</dd>
    </div>
  );
}

function SellersSkeleton() {
  return (
    <div aria-label="Loading seller applications" className="space-y-3.5">
      {[0, 1].map((item) => (
        <div
          key={item}
          className="h-[340px] animate-pulse rounded-[1.4rem] border border-brand-border bg-brand-surface lg:h-[272px]"
        />
      ))}
    </div>
  );
}
