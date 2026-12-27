import Link from "next/link";
import { BadgeCheck, Star } from "lucide-react";
import { StarRating } from "@/components/reviews/star-rating";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { formatListingDate, pluralize } from "@/lib/format";
import {
  isLiveReviewListing,
  type MarketplaceReview,
  type RatingDistribution,
  type RatingSummary,
} from "@/lib/reviews";
import { cn } from "@/lib/utils";

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "B";
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

/** Big average + star breakdown. Shared by listing, seller and dashboard views. */
export function RatingSummaryPanel({
  summary,
  title = "Community rating",
  className,
}: {
  summary: RatingSummary;
  title?: string;
  className?: string;
}) {
  const total = summary.count;

  return (
    <div
      className={cn(
        "rounded-[1.5rem] border border-brand-border bg-brand-surface p-5 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_22px_50px_-38px_rgba(36,19,47,0.4)] sm:p-6",
        className
      )}
    >
      <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
        {title}
      </p>

      <div className="mt-4 flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-8">
        <div className="flex items-center gap-3 sm:flex-col sm:items-start sm:gap-1.5">
          <p className="font-display text-[2.7rem] font-bold leading-none tracking-[-0.04em] text-brand-plum">
            {total > 0 ? summary.average.toFixed(1) : "\u2014"}
          </p>
          <div>
            <StarRating
              value={total > 0 ? summary.average : 0}
              size="md"
              label={
                total > 0
                  ? `Average rating ${summary.average.toFixed(1)} out of 5 from ${pluralize(total, "review")}`
                  : "No ratings yet"
              }
            />
            <p className="mt-1.5 text-xs text-brand-muted">
              {total > 0
                ? `Based on ${pluralize(total, "verified review")}`
                : "No reviews yet"}
            </p>
          </div>
        </div>

        <ul className="min-w-0 flex-1 space-y-1.5" aria-label="Rating breakdown">
          {([5, 4, 3, 2, 1] as const).map((star) => {
            const value = summary.distribution[String(star) as keyof RatingDistribution] ?? 0;
            const percent = total > 0 ? Math.round((value / total) * 100) : 0;
            return (
              <li
                key={star}
                className="flex items-center gap-2.5 text-xs text-brand-muted"
              >
                <span className="w-11 shrink-0 font-mono text-[10px] font-semibold uppercase tracking-[0.08em]">
                  {star} star
                </span>
                <span
                  className="h-2 flex-1 overflow-hidden rounded-full bg-brand-cream"
                  aria-hidden
                >
                  <span
                    className="block h-full rounded-full bg-brand-plum"
                    style={{ width: `${percent}%` }}
                  />
                </span>
                <span className="w-6 shrink-0 text-right font-mono text-[11px] tabular-nums">
                  {value}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

/** One verified-purchase review card. */
export function ReviewCard({
  review,
  showListing = false,
  className,
}: {
  review: MarketplaceReview;
  /** Show which listing was reviewed (seller shop + seller dashboard views). */
  showListing?: boolean;
  className?: string;
}) {
  const date = formatListingDate(review.createdAt);
  const listing = showListing ? review.listing : null;
  const listingIsLive = isLiveReviewListing(listing);

  return (
    <article
      className={cn(
        "rounded-[1.4rem] border border-brand-border bg-brand-surface p-4 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_18px_40px_-32px_rgba(36,19,47,0.35)] sm:p-5",
        className
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar className="size-10 shrink-0 border border-brand-border">
            {review.reviewer.image ? (
              <AvatarImage src={review.reviewer.image} alt="" />
            ) : null}
            <AvatarFallback className="bg-brand-plum text-xs font-semibold text-brand-cream">
              {initials(review.reviewer.name)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="truncate font-display text-[15px] font-semibold tracking-[-0.01em] text-brand-plum">
                {review.reviewer.name}
              </span>
              {review.verified ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-brand-lime/60 px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.1em] text-brand-plum">
                  <BadgeCheck className="size-3" aria-hidden />
                  Verified purchase
                </span>
              ) : null}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-brand-muted">
              <StarRating
                value={review.rating}
                size="sm"
                label={`Rated ${review.rating} out of 5 stars`}
              />
              {date ? (
                <>
                  <span aria-hidden>&middot;</span>
                  <span>{date}</span>
                </>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      <p className="mt-3.5 whitespace-pre-line break-words text-sm leading-relaxed text-brand-plum/90">
        {review.comment}
      </p>

      {listing ? (
        <p className="mt-3.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 border-t border-brand-border/70 pt-3 text-xs text-brand-muted">
          <span>Reviewed item:</span>
          {listingIsLive ? (
            <Link
              href={`/listings/${listing.id}`}
              className="font-semibold text-brand-violet underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
            >
              {listing.title}
            </Link>
          ) : (
            <span className="font-semibold text-brand-plum">{listing.title}</span>
          )}
          {!listingIsLive && listing.status ? (
            <span>(no longer available)</span>
          ) : null}
        </p>
      ) : null}
    </article>
  );
}

/** Honest empty / unavailable state for review lists. */
export function ReviewsEmptyNote({
  title,
  text,
  className,
}: {
  title: string;
  text: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-start gap-3 rounded-[1.4rem] border border-dashed border-brand-border bg-brand-surface/70 p-5 sm:flex-row sm:items-start sm:gap-4 sm:p-6",
        className
      )}
    >
      <span
        className="grid size-10 shrink-0 place-items-center rounded-2xl bg-brand-cream text-brand-violet"
        aria-hidden
      >
        <Star className="size-4" />
      </span>
      <div>
        <h3 className="font-display text-lg font-semibold tracking-[-0.02em] text-brand-plum">
          {title}
        </h3>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-brand-muted">{text}</p>
      </div>
    </div>
  );
}
