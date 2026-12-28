"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Image from "next/image";
import {
  Check,
  Eye,
  ImageOff,
  LoaderCircle,
  Package,
  RefreshCw,
  Search,
  ShieldCheck,
  Star,
  Trash2,
  TriangleAlert,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import {
  DashboardHeader,
  DashboardStatePanel,
  StatusBadge,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { MarketplaceCategory } from "@/lib/api";
import {
  authFetch,
  describeApiError,
  normalizeAdminListingsPayload,
  type AdminListingsResult,
  type AdminListingStatusFilter,
  type ListingCounts,
  type ManagedListing,
} from "@/lib/dashboard-api";
import { formatCount, formatListingDate, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

type SortKey = "newest" | "price-asc" | "price-desc" | "popular";
type ModerationAction = "approve" | "reject" | "feature" | "unfeature" | "remove";

const PAGE_LIMIT = 6;
const REJECT_MAX = 500;

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "newest", label: "Newest first" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "popular", label: "Most viewed" },
];

const TABS: { value: AdminListingStatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "sold", label: "Sold" },
  { value: "removed", label: "Removed" },
];

const SELECT_CONTENT =
  "max-h-72 rounded-2xl border border-brand-border bg-brand-surface p-1.5 shadow-[0_24px_48px_-24px_rgba(36,19,47,0.45)]";
const SELECT_ITEM =
  "rounded-xl px-2.5 py-2 text-sm text-brand-plum focus:bg-brand-cream focus:text-brand-plum";

interface ListingsResult {
  key: string;
  data: AdminListingsResult | null;
  error: string | null;
}

function tabCount(tab: AdminListingStatusFilter, counts: ListingCounts | null): number | null {
  if (!counts) return null;
  if (tab === "all") {
    return (
      counts.pending +
      counts.approved +
      counts.rejected +
      counts.sold +
      counts.active +
      counts.removed
    );
  }
  return counts[tab];
}

export function AdminListingsManager({
  initialStatus = "all",
  categories,
}: {
  initialStatus?: AdminListingStatusFilter;
  categories: MarketplaceCategory[];
}) {
  const [status, setStatus] = useState<AdminListingStatusFilter>(initialStatus);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState<SortKey>("newest");
  const [page, setPage] = useState(1);
  const [reloadToken, setReloadToken] = useState(0);
  const [result, setResult] = useState<ListingsResult | null>(null);
  const [busy, setBusy] = useState<{ id: string; action: ModerationAction } | null>(null);

  const [rejectTarget, setRejectTarget] = useState<ManagedListing | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectError, setRejectError] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState(false);

  const [removeTarget, setRemoveTarget] = useState<ManagedListing | null>(null);
  const [removeError, setRemoveError] = useState<string | null>(null);
  const [removing, setRemoving] = useState(false);

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("limit", String(PAGE_LIMIT));
    params.set("sort", sort);
    if (status !== "all") params.set("status", status);
    if (category !== "all") params.set("category", category);
    if (search) params.set("search", search);
    return params.toString();
  }, [category, page, search, sort, status]);

  const requestKey = `${queryString}#${reloadToken}`;

  useEffect(() => {
    let cancelled = false;
    authFetch<unknown>(`/admin/listings?${queryString}`).then((res) => {
      if (cancelled) return;
      if (!res.ok) {
        setResult({
          key: requestKey,
          data: null,
          error:
            res.status === 403
              ? "Admin access is required to moderate listings."
              : describeApiError(res, "We couldn't load listings right now."),
        });
        return;
      }
      setResult({ key: requestKey, data: normalizeAdminListingsPayload(res.data), error: null });
    });
    return () => {
      cancelled = true;
    };
  }, [queryString, requestKey]);

  const loading = result?.key !== requestKey;
  const data = result?.key === requestKey ? result.data : null;
  const error = result?.key === requestKey ? result.error : null;
  const counts = result?.data?.counts ?? null;
  const hasFilters = search !== "" || status !== "all" || category !== "all";

  const retry = () => setReloadToken((token) => token + 1);

  /** Refresh after a status change; step back a page if the last row on it left. */
  const refreshAfter = (leavesView: boolean) => {
    if (leavesView && data !== null && data.listings.length === 1 && page > 1) {
      setPage((current) => Math.max(1, current - 1));
    } else {
      retry();
    }
  };

  const changeStatus = (next: AdminListingStatusFilter) => {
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
    setCategory("all");
    setStatus("all");
    setPage(1);
  };

  const runAction = async (listing: ManagedListing, action: ModerationAction) => {
    if (busy) return;
    setBusy({ id: listing.id, action });
    const res = await authFetch(`/admin/listings/${listing.id}`, {
      method: "PATCH",
      body: JSON.stringify({ action }),
    });
    setBusy(null);

    if (!res.ok) {
      toast.error(describeApiError(res, "We couldn't update this listing."));
      return;
    }

    toast.success(res.message || "Listing updated.");
    const leavesView =
      (action === "approve" && (status === "pending" || status === "rejected")) ||
      (action === "reject" && (status === "pending" || status === "approved")) ||
      (action === "remove" && status !== "removed");
    refreshAfter(leavesView);
  };

  const openRemove = (listing: ManagedListing) => {
    setRemoveTarget(listing);
    setRemoveError(null);
  };

  const confirmRemove = async () => {
    if (!removeTarget || removing) return;
    setRemoving(true);
    const res = await authFetch(`/admin/listings/${removeTarget.id}`, {
      method: "PATCH",
      body: JSON.stringify({ action: "remove" }),
    });
    setRemoving(false);

    if (!res.ok) {
      setRemoveError(describeApiError(res, "We couldn't remove this listing. Please try again."));
      return;
    }

    toast.success(res.message || "Listing removed from the marketplace.", {
      description: "Existing orders and reviews for this listing are kept.",
    });
    const leavesView = status !== "removed";
    setRemoveTarget(null);
    refreshAfter(leavesView);
  };

  const openReject = (listing: ManagedListing) => {
    setRejectTarget(listing);
    setRejectReason("");
    setRejectError(null);
  };

  const confirmReject = async () => {
    if (!rejectTarget || rejecting) return;
    const reason = rejectReason.trim();
    if (!reason) {
      setRejectError("Tell the seller why this listing was rejected.");
      return;
    }
    if (reason.length > REJECT_MAX) {
      setRejectError(`Keep the reason under ${REJECT_MAX} characters (${reason.length}/${REJECT_MAX}).`);
      return;
    }

    setRejecting(true);
    const res = await authFetch(`/admin/listings/${rejectTarget.id}`, {
      method: "PATCH",
      body: JSON.stringify({ action: "reject", rejectionReason: reason }),
    });
    setRejecting(false);

    if (!res.ok) {
      setRejectError(describeApiError(res, "We couldn't reject this listing. Please try again."));
      return;
    }

    toast.success(res.message || "Listing rejected.");
    const leavesView = status === "pending" || status === "approved";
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
        title="Moderate listings"
        description="Every new and edited listing waits here for a quick check. Approve it to publish it, reject it with a clear reason, feature the best finds on the homepage, or remove listings that break the rules while keeping their order history."
      />

      {/* Filters */}
      <section className="space-y-4 rounded-[1.5rem] border border-brand-border bg-brand-surface p-4 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_24px_56px_-36px_rgba(36,19,47,0.4)] sm:p-5">
        <div role="group" aria-label="Filter listings by status" className="flex flex-wrap gap-2">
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

        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
          <form
            onSubmit={submitSearch}
            role="search"
            className="flex min-w-0 flex-1 items-center gap-2"
          >
            <div className="relative min-w-0 flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-brand-muted"
                aria-hidden
              />
              <label htmlFor="admin-listings-search" className="sr-only">
                Search listings
              </label>
              <Input
                id="admin-listings-search"
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search by title, location, category or seller…"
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

          <div className="grid grid-cols-2 gap-2.5 sm:flex sm:items-center">
            <div>
              <label htmlFor="admin-listings-category" className="sr-only">
                Filter by category
              </label>
              <Select
                value={category}
                onValueChange={(value) => {
                  setCategory(value);
                  setPage(1);
                }}
              >
                <SelectTrigger
                  id="admin-listings-category"
                  className="h-11 w-full rounded-full border-brand-border bg-brand-cream/50 px-4 text-sm text-brand-plum focus-visible:border-brand-violet focus-visible:ring-3 focus-visible:ring-brand-violet/20 sm:w-[176px]"
                >
                  <SelectValue placeholder="All categories" />
                </SelectTrigger>
                <SelectContent position="popper" sideOffset={6} className={SELECT_CONTENT}>
                  <SelectItem value="all" className={SELECT_ITEM}>
                    All categories
                  </SelectItem>
                  {categories.map((item) => (
                    <SelectItem key={item.id} value={item.slug} className={SELECT_ITEM}>
                      {item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label htmlFor="admin-listings-sort" className="sr-only">
                Sort listings
              </label>
              <Select
                value={sort}
                onValueChange={(value) => {
                  setSort(value as SortKey);
                  setPage(1);
                }}
              >
                <SelectTrigger
                  id="admin-listings-sort"
                  className="h-11 w-full rounded-full border-brand-border bg-brand-cream/50 px-4 text-sm text-brand-plum focus-visible:border-brand-violet focus-visible:ring-3 focus-visible:ring-brand-violet/20 sm:w-[190px]"
                >
                  <SelectValue placeholder="Sort listings" />
                </SelectTrigger>
                <SelectContent position="popper" sideOffset={6} className={SELECT_CONTENT}>
                  {SORT_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value} className={SELECT_ITEM}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </section>

      {/* Results */}
      {loading ? (
        <ListingsSkeleton />
      ) : error || !data ? (
        <DashboardStatePanel
          icon={TriangleAlert}
          tone="danger"
          title="We couldn't load the moderation queue"
          text={error || "Something went wrong while fetching listings."}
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
      ) : data.listings.length === 0 ? (
        hasFilters ? (
          <DashboardStatePanel
            icon={Search}
            title="No listings match these filters"
            text="Try another status, category or search term — or clear the filters to see every listing on the marketplace."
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
            icon={Package}
            title="No listings to moderate yet"
            text="When sellers submit new listings or edit existing ones, they'll appear here for a quick check before going live."
          />
        )
      ) : (
        <>
          <ul aria-label="Listings for moderation" className="space-y-3.5">
            {data.listings.map((listing) => {
              const isSold = listing.status === "sold";
              const isRejected = listing.status === "rejected";
              const isApproved = listing.status === "approved";
              const isRemoved = listing.status === "removed";
              const rowBusy = busy?.id === listing.id && busy !== null;
              const approveBusy = rowBusy && busy?.action === "approve";
              const featureBusy =
                rowBusy && (busy?.action === "feature" || busy?.action === "unfeature");

              return (
                <li
                  key={listing.id}
                  className="rounded-[1.4rem] border border-brand-border bg-brand-surface p-3 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_20px_44px_-34px_rgba(36,19,47,0.4)] sm:p-3.5"
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
                    <div className="relative h-36 w-full shrink-0 overflow-hidden rounded-[1.05rem] bg-[#efeaf2] sm:h-[96px] sm:w-[124px]">
                      {listing.images[0] ? (
                        <Image
                          src={listing.images[0]}
                          alt=""
                          fill
                          sizes="(min-width: 640px) 124px, 100vw"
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
                        <StatusBadge status={listing.status} />
                        {listing.isFeatured ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-brand-lime/50 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-brand-plum">
                            <Star className="size-3 fill-current" aria-hidden />
                            Featured
                          </span>
                        ) : null}
                        {listing.categoryName ? (
                          <span className="rounded-full bg-brand-cream px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-brand-muted">
                            {listing.categoryName}
                          </span>
                        ) : null}
                      </div>

                      <h2 className="mt-2 font-display text-[1.08rem] font-semibold leading-snug tracking-[-0.015em] text-brand-plum">
                        {listing.title}
                      </h2>

                      <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-brand-muted">
                        <span className="text-[13px] font-semibold text-brand-plum">
                          {formatPrice(listing.price)}
                        </span>
                        <span>{listing.location || "No location"}</span>
                        <span>
                          by{" "}
                          <span className="font-medium text-brand-plum">
                            {listing.sellerBusinessName || listing.sellerName || "Unknown seller"}
                          </span>
                          {listing.sellerEmail ? ` (${listing.sellerEmail})` : ""}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Eye className="size-3.5" aria-hidden />
                          {formatCount(listing.views)} views
                        </span>
                        {listing.createdAt ? (
                          <span>Submitted {formatListingDate(listing.createdAt)}</span>
                        ) : null}
                      </p>

                      {isRejected ? (
                        <p className="mt-2.5 rounded-xl border border-[#fecdca] bg-[#fef3f2]/70 px-3 py-2 text-xs leading-relaxed text-[#7a271a]">
                          <strong className="font-semibold">Rejection note sent to seller:</strong>{" "}
                          {listing.rejectionReason ||
                            "No reason was recorded. Approve it if it looks fine, or reject it again with a clear note."}
                        </p>
                      ) : null}

                      {isRemoved ? (
                        <p className="mt-2.5 rounded-xl border border-brand-border bg-brand-cream/70 px-3 py-2 text-xs leading-relaxed text-brand-muted">
                          <strong className="font-semibold text-brand-plum">Removed from the marketplace.</strong>{" "}
                          Hidden from buyers; order history and reviews are preserved.{" "}
                          {listing.rejectionReason ? `Note: ${listing.rejectionReason}` : ""}
                        </p>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 lg:w-[128px] lg:shrink-0 lg:flex-col lg:items-stretch">
                      {isSold ? (
                        <span className="rounded-full bg-brand-cream px-3 py-2 text-center text-xs leading-relaxed text-brand-muted">
                          Sold — kept as a record, no actions needed.
                        </span>
                      ) : isRemoved ? (
                        <span className="rounded-full bg-brand-cream px-3 py-2 text-center text-xs leading-relaxed text-brand-muted">
                          Removed — hidden from the marketplace.
                        </span>
                      ) : (
                        <>
                          {!isApproved ? (
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => runAction(listing, "approve")}
                              disabled={busy !== null}
                              className="h-9 rounded-full bg-brand-plum px-3.5 text-xs font-semibold text-brand-cream hover:bg-brand-plum/90"
                            >
                              {approveBusy ? (
                                <LoaderCircle className="size-3.5 animate-spin" aria-hidden />
                              ) : (
                                <Check className="size-3.5" aria-hidden />
                              )}
                              Approve
                            </Button>
                          ) : null}

                          {isApproved ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                runAction(listing, listing.isFeatured ? "unfeature" : "feature")
                              }
                              disabled={busy !== null}
                              className="h-9 rounded-full border-brand-border bg-brand-surface px-3.5 text-xs font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-cream hover:text-brand-plum"
                            >
                              {featureBusy ? (
                                <LoaderCircle className="size-3.5 animate-spin" aria-hidden />
                              ) : (
                                <Star
                                  className={cn(
                                    "size-3.5",
                                    listing.isFeatured && "fill-current text-brand-violet"
                                  )}
                                  aria-hidden
                                />
                              )}
                              {listing.isFeatured ? "Unfeature" : "Feature"}
                            </Button>
                          ) : null}

                          {!isRejected ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => openReject(listing)}
                              disabled={busy !== null}
                              className="h-9 rounded-full border-[#fecdca] bg-brand-surface px-3.5 text-xs font-semibold text-[#b42318] hover:bg-[#fef3f2] hover:text-[#912018]"
                            >
                              <XCircle className="size-3.5" aria-hidden />
                              Reject
                            </Button>
                          ) : null}

                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => openRemove(listing)}
                            disabled={busy !== null}
                            className="h-9 rounded-full border-[#fecdca] bg-brand-surface px-3.5 text-xs font-semibold text-[#b42318] hover:bg-[#fef3f2] hover:text-[#912018]"
                          >
                            <Trash2 className="size-3.5" aria-hidden />
                            Remove
                          </Button>
                        </>
                      )}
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
            shown={data.listings.length}
            noun="listings"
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
              Reject this listing?
            </DialogTitle>
            <DialogDescription className="text-sm leading-relaxed text-brand-muted">
              {rejectTarget ? (
                <>
                  &ldquo;{rejectTarget.title}&rdquo; will be hidden from buyers and its seller
                  will see your note so they can fix the issue and resubmit.
                </>
              ) : null}
            </DialogDescription>
          </DialogHeader>

          <div className="mt-1 space-y-2">
            <Label
              htmlFor="admin-reject-reason"
              className="text-[13px] font-semibold text-brand-plum"
            >
              Reason for the seller
            </Label>
            <Textarea
              id="admin-reject-reason"
              rows={4}
              value={rejectReason}
              maxLength={REJECT_MAX}
              onChange={(event) => {
                setRejectReason(event.target.value);
                if (rejectError) setRejectError(null);
              }}
              placeholder="e.g. The photos don't match the item description, or the price looks like a placeholder."
              aria-invalid={Boolean(rejectError)}
              aria-describedby={
                rejectError ? "admin-reject-reason-error" : "admin-reject-reason-hint"
              }
              className="min-h-28 rounded-2xl border-brand-border bg-brand-cream/50 px-4 py-3 text-[15px] leading-relaxed text-brand-plum placeholder:text-brand-muted/70 focus-visible:border-brand-violet focus-visible:bg-brand-surface focus-visible:ring-3 focus-visible:ring-brand-violet/20 aria-invalid:border-destructive/70"
            />
            {rejectError ? (
              <p
                id="admin-reject-reason-error"
                role="alert"
                className="text-[13px] font-medium text-destructive"
              >
                {rejectError}
              </p>
            ) : (
              <p id="admin-reject-reason-hint" className="text-xs leading-relaxed text-brand-muted">
                Be specific and kind — the note is shown to the seller.{" "}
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
              Keep listing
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
                <XCircle className="size-4" aria-hidden />
              )}
              {rejecting ? "Rejecting…" : "Reject listing"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Remove confirmation dialog */}
      <Dialog
        open={removeTarget !== null}
        onOpenChange={(open) => {
          if (!open && !removing) setRemoveTarget(null);
        }}
      >
        <DialogContent className="rounded-[1.5rem] border border-brand-border bg-brand-surface p-6 text-brand-plum shadow-[0_32px_64px_-24px_rgba(36,19,47,0.5)] sm:max-w-lg">
          <DialogHeader className="text-left">
            <DialogTitle className="font-display text-xl font-semibold tracking-[-0.02em] text-brand-plum">
              Remove this listing?
            </DialogTitle>
            <DialogDescription className="text-sm leading-relaxed text-brand-muted">
              {removeTarget ? (
                <>
                  &ldquo;{removeTarget.title}&rdquo; will be taken off the marketplace and hidden
                  from buyers. Existing orders and reviews stay on record, and the seller will be
                  notified. This can&apos;t be undone from the moderation queue.
                </>
              ) : null}
            </DialogDescription>
          </DialogHeader>

          {removeError ? (
            <p
              role="alert"
              className="rounded-xl border border-[#fecdca] bg-[#fef3f2]/70 px-3.5 py-2.5 text-[13px] font-medium leading-relaxed text-[#b42318]"
            >
              {removeError}
            </p>
          ) : (
            <p className="rounded-xl bg-brand-cream/70 px-3.5 py-2.5 text-xs leading-relaxed text-brand-muted">
              Prefer a reversible option? Reject the listing with a note instead so the seller can
              fix it and resubmit.
            </p>
          )}

          <DialogFooter className="mt-2 flex-row justify-end gap-2 border-0 bg-transparent p-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setRemoveTarget(null)}
              disabled={removing}
              className="h-10 rounded-full border-brand-border bg-brand-surface px-4 text-[13px] font-semibold text-brand-plum hover:bg-brand-cream hover:text-brand-plum"
            >
              Keep listing
            </Button>
            <Button
              type="button"
              onClick={confirmRemove}
              disabled={removing}
              className="h-10 rounded-full bg-[#b42318] px-4 text-[13px] font-semibold text-white hover:bg-[#912018]"
            >
              {removing ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden />
              ) : (
                <Trash2 className="size-4" aria-hidden />
              )}
              {removing ? "Removing…" : "Remove listing"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ListingsSkeleton() {
  return (
    <div aria-label="Loading listings for moderation" className="space-y-3.5">
      {[0, 1, 2].map((item) => (
        <div
          key={item}
          className="h-[208px] animate-pulse rounded-[1.4rem] border border-brand-border bg-brand-surface lg:h-[132px]"
        />
      ))}
    </div>
  );
}

