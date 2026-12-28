"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Image from "next/image";
import {
  ImageOff,
  LoaderCircle,
  MessageSquareText,
  RefreshCw,
  Search,
  ShieldCheck,
  Star,
  Trash2,
  TriangleAlert,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Pagination } from "@/components/dashboard/pagination";
import {
  DashboardHeader,
  DashboardStatePanel,
  StatusBadge,
  getInitials,
} from "@/components/dashboard/ui";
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
  normalizeAdminReviewsPayload,
  type AdminReview,
  type AdminReviewsResult,
} from "@/lib/dashboard-api";
import { formatCount, formatDateTime, formatOrderRef } from "@/lib/format";

const PAGE_LIMIT = 10;

interface ReviewsState {
  key: string;
  data: AdminReviewsResult | null;
  error: string | null;
}

export function AdminReviewsManager() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [reloadToken, setReloadToken] = useState(0);
  const [result, setResult] = useState<ReviewsState | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<AdminReview | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("limit", String(PAGE_LIMIT));
    if (search) params.set("search", search);
    return params.toString();
  }, [page, search]);

  const requestKey = `${queryString}#${reloadToken}`;

  useEffect(() => {
    let cancelled = false;
    authFetch<unknown>(`/admin/reviews?${queryString}`).then((res) => {
      if (cancelled) return;
      if (!res.ok) {
        setResult({
          key: requestKey,
          data: null,
          error:
            res.status === 403
              ? "Admin access is required to moderate reviews."
              : describeApiError(res, "We couldn't load reviews right now."),
        });
        return;
      }
      setResult({ key: requestKey, data: normalizeAdminReviewsPayload(res.data), error: null });
    });
    return () => {
      cancelled = true;
    };
  }, [queryString, requestKey]);

  const loading = result?.key !== requestKey;
  const data = result?.key === requestKey ? result.data : null;
  const error = result?.key === requestKey ? result.error : null;
  const hasFilters = search !== "";

  const retry = () => setReloadToken((token) => token + 1);

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSearch(searchInput.trim());
    setPage(1);
  };

  const clearFilters = () => {
    setSearchInput("");
    setSearch("");
    setPage(1);
  };

  const confirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    const res = await authFetch<{ id?: string }>(`/admin/reviews/${deleteTarget.id}`, {
      method: "DELETE",
    });
    setDeleting(false);
    if (!res.ok) {
      setDeleteError(describeApiError(res, "We couldn't remove this review. Please try again."));
      return;
    }
    toast.success(res.message || "Review removed from the marketplace.");
    const lastOnPage = data !== null && data.reviews.length === 1 && page > 1;
    setDeleteTarget(null);
    setDeleteError(null);
    if (lastOnPage) setPage((current) => Math.max(1, current - 1));
    else retry();
  };

  const lowRatings =
    data?.reviews.filter((review) => review.rating <= 2).length ?? 0;

  return (
    <div className="space-y-6">
      <DashboardHeader
        eyebrow={
          <>
            <ShieldCheck className="size-3.5" aria-hidden />
            Admin console
          </>
        }
        title="Reviews"
        description="Every review buyers have left for delivered orders. Search by reviewer, listing or comment, and remove reviews that are abusive or break the community rules."
      />

      {/* Filters */}
      <section className="space-y-4 rounded-[1.5rem] border border-brand-border bg-brand-surface p-4 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_24px_56px_-36px_rgba(36,19,47,0.4)] sm:p-5">
        <form onSubmit={submitSearch} role="search" className="flex items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-brand-muted"
              aria-hidden
            />
            <label htmlFor="admin-reviews-search" className="sr-only">
              Search reviews
            </label>
            <input
              id="admin-reviews-search"
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search by reviewer name, email, listing or comment…"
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

        {data ? (
          <p className="text-xs leading-relaxed text-brand-muted">
            {formatCount(data.pagination.total)}{" "}
            {data.pagination.total === 1 ? "review" : "reviews"} match the current view
            {search ? ` for “${search}”` : ""}.{" "}
            {lowRatings > 0
              ? `${formatCount(lowRatings)} on this page ${
                  lowRatings === 1 ? "is" : "are"
                } rated 1–2 stars — worth a look for abuse or disputes.`
              : "No 1–2 star reviews on this page."}
          </p>
        ) : null}
      </section>

      {/* Results */}
      {loading ? (
        <ReviewsSkeleton />
      ) : error || !data ? (
        <DashboardStatePanel
          icon={TriangleAlert}
          tone="danger"
          title="We couldn't load reviews"
          text={error || "Something went wrong while fetching marketplace reviews."}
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
      ) : data.reviews.length === 0 ? (
        hasFilters ? (
          <DashboardStatePanel
            icon={Search}
            title="No reviews match this search"
            text="Try a reviewer's name, their email, a listing title or a phrase from the comment — or clear the search to see every review."
          >
            <Button
              type="button"
              onClick={clearFilters}
              className="h-11 rounded-full bg-brand-plum px-5 text-sm font-semibold text-brand-cream hover:bg-brand-plum/90"
            >
              Clear search
            </Button>
          </DashboardStatePanel>
        ) : (
          <DashboardStatePanel
            icon={Star}
            title="No reviews yet"
            text="When buyers receive their orders and leave a rating, every review will appear here so you can keep the marketplace trustworthy."
          />
        )
      ) : (
        <>
          <ul aria-label="Reviews" className="space-y-3.5">
            {data.reviews.map((review) => (
              <li
                key={review.id}
                className="rounded-[1.4rem] border border-brand-border bg-brand-surface p-4 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_20px_44px_-34px_rgba(36,19,47,0.4)] sm:p-5"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                  <span
                    className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-full bg-brand-violet/10 font-display text-xs font-semibold text-brand-violet"
                    aria-hidden
                  >
                    {review.reviewer.image ? (
                      <Image
                        src={review.reviewer.image}
                        alt=""
                        width={44}
                        height={44}
                        unoptimized
                        className="size-full object-cover"
                      />
                    ) : (
                      getInitials(review.reviewer.name)
                    )}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <h2 className="break-words text-sm font-semibold text-brand-plum">
                        {review.reviewer.name}
                      </h2>
                      {review.reviewer.email ? (
                        <span className="break-all text-xs text-brand-muted">
                          {review.reviewer.email}
                        </span>
                      ) : null}
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      <StarRating value={review.rating} size="sm" />
                      <span className="font-mono text-[11px] font-semibold text-brand-muted">
                        {review.rating}/5
                      </span>
                      {review.createdAt ? (
                        <span className="text-xs text-brand-muted">
                          {formatDateTime(review.createdAt)}
                        </span>
                      ) : null}
                    </div>

                    <p className="mt-3 break-words whitespace-pre-line rounded-2xl bg-brand-cream/70 px-4 py-3 text-sm leading-relaxed text-brand-plum">
                      {review.comment ? (
                        `“${review.comment}”`
                      ) : (
                        <span className="italic text-brand-muted">
                          No written comment — rating only.
                        </span>
                      )}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-3 rounded-2xl border border-brand-border px-3.5 py-2.5">
                      <span className="relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-xl bg-[#efeaf2] text-brand-muted" aria-hidden>
                        {review.listing.image ? (
                          <Image
                            src={review.listing.image}
                            alt=""
                            fill
                            sizes="40px"
                            unoptimized
                            className="object-cover"
                          />
                        ) : (
                          <ImageOff className="size-4" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-brand-plum">
                          {review.listing.title}
                        </p>
                        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-brand-muted">
                          <span>Listing</span>
                          <StatusBadge status={review.listing.status} />
                          {review.orderId ? (
                            <span className="font-mono font-semibold">
                              Order {formatOrderRef(review.orderId)}
                            </span>
                          ) : null}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 sm:w-[124px] sm:flex-col">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setDeleteError(null);
                        setDeleteTarget(review);
                      }}
                      className="h-9 w-full rounded-full border-[#fecdca] bg-brand-surface px-3.5 text-xs font-semibold text-[#b42318] hover:bg-[#fef3f2] hover:text-[#912018]"
                    >
                      <Trash2 className="size-3.5" aria-hidden />
                      Remove review
                    </Button>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <Pagination
            page={data.pagination.page}
            totalPages={data.pagination.totalPages}
            total={data.pagination.total}
            limit={data.pagination.limit}
            shown={data.reviews.length}
            noun="reviews"
            onPage={(next) => setPage(next)}
          />
        </>
      )}

      {/* Remove confirmation dialog */}
      <Dialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open && !deleting) {
            setDeleteTarget(null);
            setDeleteError(null);
          }
        }}
      >
        <DialogContent className="rounded-[1.5rem] border border-brand-border bg-brand-surface p-6 text-brand-plum shadow-[0_32px_64px_-24px_rgba(36,19,47,0.5)] sm:max-w-lg">
          <DialogHeader className="text-left">
            <DialogTitle className="font-display text-xl font-semibold tracking-[-0.02em] text-brand-plum">
              Remove this review?
            </DialogTitle>
            <DialogDescription className="text-sm leading-relaxed text-brand-muted">
              {deleteTarget ? (
                <>
                  The {deleteTarget.rating}-star review from{" "}
                  <span className="font-medium text-brand-plum">{deleteTarget.reviewer.name}</span>{" "}
                  for &ldquo;{deleteTarget.listing.title}&rdquo; will be deleted permanently. The
                  listing&apos;s rating and the seller&apos;s review list update straight away, and
                  the order itself is kept.
                </>
              ) : null}
            </DialogDescription>
          </DialogHeader>

          {deleteTarget?.comment ? (
            <p className="rounded-2xl bg-brand-cream/70 px-4 py-3 text-xs leading-relaxed text-brand-muted">
              <MessageSquareText className="mr-1.5 inline size-3.5 align-[-2px]" aria-hidden />
              &ldquo;
              {deleteTarget.comment.length > 220
                ? `${deleteTarget.comment.slice(0, 220)}…`
                : deleteTarget.comment}
              &rdquo;
            </p>
          ) : null}

          {deleteError ? (
            <p
              role="alert"
              className="rounded-xl border border-[#fecdca] bg-[#fef3f2]/70 px-3.5 py-2.5 text-[13px] font-medium leading-relaxed text-[#b42318]"
            >
              {deleteError}
            </p>
          ) : null}

          <DialogFooter className="mt-2 flex-row justify-end gap-2 border-0 bg-transparent p-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setDeleteTarget(null);
                setDeleteError(null);
              }}
              disabled={deleting}
              className="h-10 rounded-full border-brand-border bg-brand-surface px-4 text-[13px] font-semibold text-brand-plum hover:bg-brand-cream hover:text-brand-plum"
            >
              Keep review
            </Button>
            <Button
              type="button"
              onClick={() => void confirmDelete()}
              disabled={deleting}
              className="h-10 rounded-full bg-[#b42318] px-4 text-[13px] font-semibold text-white hover:bg-[#912018]"
            >
              {deleting ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden />
              ) : (
                <Trash2 className="size-4" aria-hidden />
              )}
              {deleting ? "Removing…" : "Remove review"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ReviewsSkeleton() {
  return (
    <div aria-label="Loading reviews" className="space-y-3.5">
      {[0, 1, 2].map((item) => (
        <div
          key={item}
          className="h-[260px] animate-pulse rounded-[1.4rem] border border-brand-border bg-brand-surface sm:h-[204px]"
        />
      ))}
    </div>
  );
}
