"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  ImageOff,
  LoaderCircle,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Star,
  Trash2,
  TriangleAlert,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { DashboardStatePanel, StatusBadge } from "@/components/dashboard/ui";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  authFetch,
  describeApiError,
  normalizeMyListingsPayload,
  type ListingCounts,
  type ManagedListing,
  type MyListingsResult,
} from "@/lib/dashboard-api";
import { formatCount, formatListingDate, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

const PAGE_LIMIT = 6;

type StatusFilter = "all" | "approved" | "pending" | "rejected" | "sold";
type SortKey = "newest" | "price-asc" | "price-desc" | "popular";

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "newest", label: "Newest first" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "popular", label: "Most viewed" },
];

const TABS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "approved", label: "Approved" },
  { value: "pending", label: "Pending" },
  { value: "rejected", label: "Rejected" },
  { value: "sold", label: "Sold" },
];

interface ListingsResult {
  key: string;
  data: MyListingsResult | null;
  error: string | null;
}

function tabCount(tab: StatusFilter, counts: ListingCounts | null): number | null {
  if (!counts) return null;
  if (tab === "all") {
    return counts.pending + counts.approved + counts.rejected + counts.sold + counts.active;
  }
  return counts[tab];
}

export function SellerListingsManager() {
  const [status, setStatus] = useState<StatusFilter>("all");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortKey>("newest");
  const [page, setPage] = useState(1);
  const [reloadToken, setReloadToken] = useState(0);
  const [result, setResult] = useState<ListingsResult | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ManagedListing | null>(null);
  const [deleting, setDeleting] = useState(false);

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("limit", String(PAGE_LIMIT));
    params.set("sort", sort);
    if (status !== "all") params.set("status", status);
    if (search) params.set("search", search);
    return params.toString();
  }, [page, search, sort, status]);

  const requestKey = `${queryString}#${reloadToken}`;

  useEffect(() => {
    let cancelled = false;
    authFetch<unknown>(`/listings/mine?${queryString}`).then((res) => {
      if (cancelled) return;
      if (!res.ok) {
        setResult({
          key: requestKey,
          data: null,
          error:
            res.status === 403
              ? "Your seller account isn't approved yet. Listing tools unlock after an admin approves you."
              : describeApiError(res, "We couldn't load your listings right now."),
        });
        return;
      }
      setResult({ key: requestKey, data: normalizeMyListingsPayload(res.data), error: null });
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

  const changeStatus = (next: StatusFilter) => {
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

  const changeSort = (value: string) => {
    setSort(value as SortKey);
    setPage(1);
  };

  const confirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    const res = await authFetch(`/listings/${deleteTarget.id}`, { method: "DELETE" });
    setDeleting(false);

    if (!res.ok) {
      toast.error(describeApiError(res, "We couldn't delete this listing."));
      return;
    }

    toast.success(res.message || "Listing deleted.");
    const wasLastItemOnPage = data !== null && data.listings.length === 1 && page > 1;
    setDeleteTarget(null);
    if (wasLastItemOnPage) {
      setPage((current) => Math.max(1, current - 1));
    } else {
      retry();
    }
  };

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <span className="eyebrow">
            <Package className="size-3.5" aria-hidden />
            Seller dashboard
          </span>
          <h1 className="mt-4 font-display text-[1.9rem] font-bold leading-[1.05] tracking-[-0.035em] text-brand-plum sm:text-[2.3rem]">
            My listings
          </h1>
          <p className="mt-2.5 max-w-2xl text-[15px] leading-relaxed text-brand-muted">
            Create, edit and track every item in your shop. Edits to a live listing send it
            back for a quick admin check.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          <Button
            asChild
            className="group h-11 rounded-full bg-brand-plum px-5 text-sm font-semibold text-brand-cream hover:bg-brand-plum/90"
          >
            <Link href="/dashboard/seller/listings/new">
              <Plus className="size-4" aria-hidden />
              New listing
            </Link>
          </Button>
        </div>
      </header>

      {/* Filters */}
      <section className="space-y-4 rounded-[1.5rem] border border-brand-border bg-brand-surface p-4 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_24px_56px_-36px_rgba(36,19,47,0.4)] sm:p-5">
        <div
          role="group"
          aria-label="Filter listings by status"
          className="flex flex-wrap gap-2"
        >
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

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <form onSubmit={submitSearch} role="search" className="flex min-w-0 flex-1 items-center gap-2">
            <div className="relative min-w-0 flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-brand-muted"
                aria-hidden
              />
              <label htmlFor="seller-listings-search" className="sr-only">
                Search your listings
              </label>
              <Input
                id="seller-listings-search"
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search your listings by title or location…"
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

          <div className="flex items-center gap-2">
            <label htmlFor="seller-listings-sort" className="sr-only">
              Sort listings
            </label>
            <Select value={sort} onValueChange={changeSort}>
              <SelectTrigger
                id="seller-listings-sort"
                className="h-11 w-full rounded-full border-brand-border bg-brand-cream/50 px-4 text-sm text-brand-plum focus-visible:border-brand-violet focus-visible:ring-3 focus-visible:ring-brand-violet/20 sm:w-[190px]"
              >
                <SelectValue placeholder="Sort listings" />
              </SelectTrigger>
              <SelectContent
                position="popper"
                sideOffset={6}
                className="rounded-2xl border border-brand-border bg-brand-surface p-1.5 shadow-[0_24px_48px_-24px_rgba(36,19,47,0.45)]"
              >
                {SORT_OPTIONS.map((option) => (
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
      </section>

      {/* Results */}
      {loading ? (
        <ListingsSkeleton />
      ) : error || !data ? (
        <DashboardStatePanel
          icon={TriangleAlert}
          tone="danger"
          title="We couldn't load your listings"
          text={error || "Something went wrong while fetching your listings."}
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
            text="Try a different status, another search term, or clear the filters to see everything in your shop."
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
            title="You haven't listed anything yet"
            text="Create your first listing — add a few photos, a price and an honest description. An admin reviews it before buyers can see it."
          >
            <Button
              asChild
              className="h-11 rounded-full bg-brand-plum px-5 text-sm font-semibold text-brand-cream hover:bg-brand-plum/90"
            >
              <Link href="/dashboard/seller/listings/new">
                <Plus className="size-4" aria-hidden />
                Create your first listing
              </Link>
            </Button>
          </DashboardStatePanel>
        )
      ) : (
        <>
          <ul aria-label="Your listings" className="space-y-3.5">
            {data.listings.map((listing) => {
              const isPublic = listing.status === "approved" || listing.status === "active";
              return (
                <li
                  key={listing.id}
                  className="rounded-[1.4rem] border border-brand-border bg-brand-surface p-3 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_20px_44px_-34px_rgba(36,19,47,0.4)] sm:p-3.5"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                    <div className="relative h-32 w-full shrink-0 overflow-hidden rounded-[1.05rem] bg-[#efeaf2] sm:h-[86px] sm:w-[104px]">
                      {listing.images[0] ? (
                        <Image
                          src={listing.images[0]}
                          alt=""
                          fill
                          sizes="(min-width: 640px) 104px, 100vw"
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
                      </div>
                      <h2 className="mt-2 font-display text-[1.08rem] font-semibold leading-snug tracking-[-0.015em] text-brand-plum">
                        {listing.title}
                      </h2>
                      <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-brand-muted">
                        <span className="text-[13px] font-semibold text-brand-plum">
                          {formatPrice(listing.price)}
                        </span>
                        <span>{listing.categoryName || "Uncategorised"}</span>
                        <span>{listing.location || "No location"}</span>
                        <span className="inline-flex items-center gap-1">
                          <Eye className="size-3.5" aria-hidden />
                          {formatCount(listing.views)} views
                        </span>
                        {listing.createdAt ? <span>{formatListingDate(listing.createdAt)}</span> : null}
                      </p>

                      {listing.status === "rejected" ? (
                        <p className="mt-2.5 rounded-xl border border-[#fecdca] bg-[#fef3f2]/70 px-3 py-2 text-xs leading-relaxed text-[#7a271a]">
                          <strong className="font-semibold">Reviewer note:</strong>{" "}
                          {listing.rejectionReason || "No reason was provided. Edit the listing and resubmit it for review."}
                        </p>
                      ) : null}
                      {listing.status === "pending" ? (
                        <p className="mt-2.5 text-xs leading-relaxed text-brand-muted">
                          Hidden from buyers until an admin approves it.
                        </p>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 sm:w-[104px] sm:flex-col sm:items-stretch">
                      <Button
                        asChild
                        size="sm"
                        variant="outline"
                        className="h-9 rounded-full border-brand-border bg-brand-surface px-3.5 text-xs font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-cream hover:text-brand-plum"
                      >
                        <Link href={`/dashboard/seller/listings/${listing.id}/edit`}>
                          <Pencil className="size-3.5" aria-hidden />
                          Edit
                        </Link>
                      </Button>
                      {isPublic ? (
                        <Button
                          asChild
                          size="sm"
                          variant="outline"
                          className="h-9 rounded-full border-brand-border bg-brand-surface px-3.5 text-xs font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-cream hover:text-brand-plum"
                        >
                          <Link href={`/listings/${listing.id}`}>
                            <ExternalLink className="size-3.5" aria-hidden />
                            View
                          </Link>
                        </Button>
                      ) : null}
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setDeleteTarget(listing)}
                        className="h-9 rounded-full border-[#fecdca] bg-brand-surface px-3.5 text-xs font-semibold text-[#b42318] hover:bg-[#fef3f2] hover:text-[#912018]"
                      >
                        <Trash2 className="size-3.5" aria-hidden />
                        Delete
                      </Button>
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
            onPage={(next) => setPage(next)}
          />
        </>
      )}

      {/* Delete confirmation */}
      <Dialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeleteTarget(null);
        }}
      >
        <DialogContent className="rounded-[1.5rem] border border-brand-border bg-brand-surface p-6 text-brand-plum shadow-[0_32px_64px_-24px_rgba(36,19,47,0.5)] sm:max-w-md">
          <DialogHeader className="text-left">
            <DialogTitle className="font-display text-xl font-semibold tracking-[-0.02em] text-brand-plum">
              Delete this listing?
            </DialogTitle>
            <DialogDescription className="text-sm leading-relaxed text-brand-muted">
              {deleteTarget ? (
                <>
                  &ldquo;{deleteTarget.title}&rdquo; will be removed permanently and
                  can&apos;t be restored. Listings with an order in progress can&apos;t be
                  deleted.
                </>
              ) : null}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-2 flex-row justify-end gap-2 border-0 bg-transparent p-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={deleting}
              className="h-10 rounded-full border-brand-border bg-brand-surface px-4 text-[13px] font-semibold text-brand-plum hover:bg-brand-cream hover:text-brand-plum"
            >
              Keep listing
            </Button>
            <Button
              type="button"
              onClick={confirmDelete}
              disabled={deleting}
              className="h-10 rounded-full bg-[#b42318] px-4 text-[13px] font-semibold text-white hover:bg-[#912018]"
            >
              {deleting ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden />
              ) : (
                <Trash2 className="size-4" aria-hidden />
              )}
              {deleting ? "Deleting…" : "Delete listing"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ListingsSkeleton() {
  return (
    <div aria-label="Loading your listings" className="space-y-3.5">
      {[0, 1, 2].map((item) => (
        <div
          key={item}
          className="h-[168px] animate-pulse rounded-[1.4rem] border border-brand-border bg-brand-surface sm:h-[116px]"
        />
      ))}
    </div>
  );
}

interface PaginationProps {
  page: number;
  totalPages: number;
  total: number;
  limit: number;
  shown: number;
  onPage: (page: number) => void;
  noun?: string;
}

export function Pagination({
  page,
  totalPages,
  total,
  limit,
  shown,
  onPage,
  noun = "listings",
}: PaginationProps) {
  if (totalPages <= 1) {
    return (
      <p className="px-1 text-xs text-brand-muted">
        Showing {shown} of {formatCount(total)} {noun}
      </p>
    );
  }

  const start = total === 0 ? 0 : (page - 1) * limit + 1;
  const end = Math.min(total, start + shown - 1);

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-col gap-3 rounded-[1.3rem] border border-brand-border bg-brand-surface px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="text-xs text-brand-muted">
        Showing <span className="font-semibold text-brand-plum">{formatCount(start)}</span>–
        <span className="font-semibold text-brand-plum">{formatCount(end)}</span> of{" "}
        <span className="font-semibold text-brand-plum">{formatCount(total)}</span> {noun}
      </p>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPage(page - 1)}
          className="h-9 rounded-full border-brand-border bg-brand-surface px-3.5 text-xs font-semibold text-brand-plum hover:bg-brand-cream hover:text-brand-plum"
        >
          <ChevronLeft className="size-4" aria-hidden />
          Previous
        </Button>
        <span className="px-1 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-brand-muted">
          Page {page} of {totalPages}
        </span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPage(page + 1)}
          className="h-9 rounded-full border-brand-border bg-brand-surface px-3.5 text-xs font-semibold text-brand-plum hover:bg-brand-cream hover:text-brand-plum"
        >
          Next
          <ChevronRight className="size-4" aria-hidden />
        </Button>
      </div>
    </nav>
  );
}
