"use client";

import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { LoaderCircle, Star, TriangleAlert } from "lucide-react";
import { TEXTAREA_CLASS } from "@/components/dashboard/ui";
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
import { authFetch, describeApiError, type MarketplaceOrder } from "@/lib/dashboard-api";
import { formatPrice } from "@/lib/format";
import { normalizeOrderReview, type OrderReview } from "@/lib/reviews";
import { cn } from "@/lib/utils";

const MAX_COMMENT = 1000;
const MIN_COMMENT = 3;

const RATING_WORDS: Record<number, string> = {
  1: "Poor",
  2: "Fair",
  3: "Good",
  4: "Very good",
  5: "Excellent",
};

interface FieldErrors {
  rating?: string;
  comment?: string;
}

export interface ReviewOutcome {
  kind: "created" | "conflict";
  review: OrderReview | null;
  message: string;
}

interface ReviewDialogProps {
  /** Order being reviewed; `null` keeps the dialog closed. Mount with a `key` per order. */
  order: MarketplaceOrder | null;
  onClose: () => void;
  /** Fired after a successful save, or when the server reports the order was already reviewed. */
  onCompleted: (outcome: ReviewOutcome) => void;
}

/**
 * Verified-purchase review dialog for a delivered, paid order. Stars follow the
 * WAI-ARIA radio group pattern (roving tabindex + arrow / Home / End keys).
 */
export function ReviewDialog({ order, onClose, onCompleted }: ReviewDialogProps) {
  const [rating, setRating] = useState(0);
  const [hovered, setHovered] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const starRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const commentRef = useRef<HTMLTextAreaElement | null>(null);

  const display = hovered || rating;
  const tabbable = rating > 0 ? rating : 1;
  const listingTitle = order?.listing?.title || "this order";

  const choose = (value: number, moveFocus = false) => {
    setRating(value);
    setFieldErrors((current) => (current.rating ? { ...current, rating: undefined } : current));
    setFormError(null);
    if (moveFocus) starRefs.current[value]?.focus();
  };

  const handleStarKeyDown = (event: KeyboardEvent<HTMLButtonElement>, value: number) => {
    let next = 0;
    if (event.key === "ArrowRight" || event.key === "ArrowUp") {
      next = value === 5 ? 1 : value + 1;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
      next = value === 1 ? 5 : value - 1;
    } else if (event.key === "Home") {
      next = 1;
    } else if (event.key === "End") {
      next = 5;
    }
    if (!next) return;
    event.preventDefault();
    choose(next, true);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!order || submitting) return;

    const trimmed = comment.trim();
    const nextErrors: FieldErrors = {};
    if (rating < 1 || rating > 5) nextErrors.rating = "Choose a rating from 1 to 5 stars.";
    if (trimmed.length < MIN_COMMENT) {
      nextErrors.comment = `Tell other buyers a little more (at least ${MIN_COMMENT} characters).`;
    } else if (trimmed.length > MAX_COMMENT) {
      nextErrors.comment = `Your review can be at most ${MAX_COMMENT} characters.`;
    }

    if (nextErrors.rating || nextErrors.comment) {
      setFieldErrors(nextErrors);
      setFormError(null);
      if (nextErrors.rating) starRefs.current[tabbable]?.focus();
      else commentRef.current?.focus();
      return;
    }

    setFieldErrors({});
    setFormError(null);
    setSubmitting(true);

    const res = await authFetch<{ review?: unknown }>("/reviews", {
      method: "POST",
      body: JSON.stringify({ orderId: order.id, rating, comment: trimmed }),
    });

    if (res.ok) {
      onCompleted({
        kind: "created",
        review: normalizeOrderReview(res.data?.review),
        message: res.message || "Thanks! Your review is live.",
      });
      return;
    }

    setSubmitting(false);

    if (res.status === 409) {
      onCompleted({
        kind: "conflict",
        review: null,
        message: res.message || "You've already reviewed this order.",
      });
      return;
    }

    const mapped: FieldErrors = {};
    let general = "";
    for (const issue of res.errors) {
      if (issue.path === "rating" && !mapped.rating) mapped.rating = issue.message;
      else if (issue.path === "comment" && !mapped.comment) mapped.comment = issue.message;
      else if (issue.path === "orderId" && !general) general = issue.message;
    }

    if (mapped.rating || mapped.comment) {
      setFieldErrors(mapped);
      if (mapped.rating) starRefs.current[tabbable]?.focus();
      else commentRef.current?.focus();
      return;
    }

    setFormError(
      general || describeApiError(res, "We couldn't publish your review just now. Please try again.")
    );
  };

  return (
    <Dialog
      open={order !== null}
      onOpenChange={(open) => {
        if (!open && !submitting) onClose();
      }}
    >
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-[1.5rem] border border-brand-border bg-brand-surface p-6 text-brand-plum shadow-[0_32px_64px_-24px_rgba(36,19,47,0.5)] sm:max-w-lg">
        <DialogHeader className="text-left">
          <DialogTitle className="font-display text-xl font-semibold tracking-[-0.02em] text-brand-plum">
            Review your purchase
          </DialogTitle>
          <DialogDescription className="text-sm leading-relaxed text-brand-muted">
            {order ? (
              <>
                How was &ldquo;{listingTitle}&rdquo;
                {order.amount ? ` (${formatPrice(order.amount)})` : ""}? Reviews are tied to a
                delivered, paid order and appear on the listing and the seller&apos;s shop page
                with a verified purchase badge.
              </>
            ) : (
              "Share how your purchase went."
            )}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="mt-1 space-y-5">
          {/* Star rating */}
          <div>
            <p id="review-rating-label" className="text-[13px] font-semibold text-brand-plum">
              Your rating <span className="text-[#b42318]" aria-hidden>*</span>
            </p>
            <div
              role="radiogroup"
              aria-labelledby="review-rating-label"
              aria-invalid={Boolean(fieldErrors.rating)}
              aria-describedby={fieldErrors.rating ? "review-rating-error" : "review-rating-hint"}
              onMouseLeave={() => setHovered(0)}
              className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1"
            >
              <div className="flex items-center gap-0.5">
                {[1, 2, 3, 4, 5].map((value) => {
                  const active = value <= display;
                  return (
                    <button
                      key={value}
                      ref={(node) => {
                        starRefs.current[value] = node;
                      }}
                      type="button"
                      role="radio"
                      aria-checked={rating === value}
                      aria-label={value === 1 ? "1 star" : `${value} stars`}
                      tabIndex={value === tabbable ? 0 : -1}
                      disabled={submitting}
                      onClick={() => choose(value)}
                      onMouseEnter={() => setHovered(value)}
                      onKeyDown={(event) => handleStarKeyDown(event, value)}
                      className="grid size-10 place-items-center rounded-full transition-transform duration-150 hover:scale-110 motion-reduce:transform-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-violet disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <Star
                        className={cn(
                          "size-7 transition-colors duration-150",
                          active
                            ? "fill-brand-plum text-brand-plum"
                            : "fill-transparent text-brand-border"
                        )}
                        strokeWidth={1.8}
                        aria-hidden
                      />
                    </button>
                  );
                })}
              </div>
              <p
                id="review-rating-hint"
                aria-live="polite"
                className={cn(
                  "text-sm",
                  display > 0 ? "font-semibold text-brand-plum" : "text-brand-muted"
                )}
              >
                {display > 0 ? `${display} of 5 \u00b7 ${RATING_WORDS[display]}` : "Tap a star to rate"}
              </p>
            </div>
            {fieldErrors.rating ? (
              <p
                id="review-rating-error"
                role="alert"
                className="mt-1.5 text-xs font-medium text-[#b42318]"
              >
                {fieldErrors.rating}
              </p>
            ) : null}
          </div>

          {/* Comment */}
          <div>
            <div className="flex items-baseline justify-between gap-3">
              <Label htmlFor="review-comment" className="text-[13px] font-semibold text-brand-plum">
                Your review <span className="text-[#b42318]" aria-hidden>*</span>
              </Label>
              <span className="font-mono text-[10px] font-semibold tabular-nums tracking-[0.08em] text-brand-muted">
                {comment.length}/{MAX_COMMENT}
              </span>
            </div>
            <Textarea
              ref={commentRef}
              id="review-comment"
              name="comment"
              rows={4}
              value={comment}
              maxLength={MAX_COMMENT}
              disabled={submitting}
              onChange={(event) => {
                setComment(event.target.value);
                if (fieldErrors.comment) {
                  setFieldErrors((current) => ({ ...current, comment: undefined }));
                }
                if (formError) setFormError(null);
              }}
              placeholder="What did you buy, how was the item, and how was the handover with the seller?"
              aria-invalid={Boolean(fieldErrors.comment)}
              aria-describedby={
                fieldErrors.comment ? "review-comment-error" : "review-comment-hint"
              }
              className={cn(TEXTAREA_CLASS, "mt-2 min-h-[132px] resize-y text-base sm:text-[15px]")}
            />
            {fieldErrors.comment ? (
              <p
                id="review-comment-error"
                role="alert"
                className="mt-1.5 text-xs font-medium text-[#b42318]"
              >
                {fieldErrors.comment}
              </p>
            ) : (
              <p id="review-comment-hint" className="mt-1.5 text-xs text-brand-muted">
                At least {MIN_COMMENT} characters. Be honest and specific &mdash; sellers can&apos;t
                edit or remove reviews.
              </p>
            )}
          </div>

          {formError ? (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-2xl border border-[#fecdca] bg-[#fef3f2] px-3.5 py-2.5 text-xs leading-relaxed text-[#b42318]"
            >
              <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              {formError}
            </p>
          ) : null}

          <DialogFooter className="mx-0 mb-0 mt-2 flex-col-reverse gap-2 border-0 bg-transparent p-0 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={submitting}
              className="h-10 rounded-full border-brand-border bg-brand-surface px-4 text-[13px] font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-cream hover:text-brand-plum"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting}
              className="h-10 rounded-full bg-brand-plum px-4 text-[13px] font-semibold text-brand-cream hover:bg-brand-plum/90"
            >
              {submitting ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden />
              ) : (
                <Star className="size-4" aria-hidden />
              )}
              {submitting ? "Publishing\u2026" : "Publish review"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
