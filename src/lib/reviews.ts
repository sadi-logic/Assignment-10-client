/**
 * Client-safe review, rating and seller-shop types + normalizers.
 * Shared by server components (`api-server.ts`), public listing/seller pages
 * and the authenticated buyer + seller dashboard managers.
 */
import { normalizePagination, type Pagination } from "./api";

export type RatingDistribution = Record<"1" | "2" | "3" | "4" | "5", number>;

export interface RatingSummary {
  average: number;
  count: number;
  distribution: RatingDistribution;
}

export interface ReviewReviewer {
  id: string;
  name: string;
  image: string;
}

export interface ReviewListingRef {
  id: string;
  title: string;
  status: string;
  image: string;
}

export interface MarketplaceReview {
  id: string;
  orderId: string;
  rating: number;
  comment: string;
  createdAt: string;
  verified: boolean;
  reviewer: ReviewReviewer;
  listing: ReviewListingRef | null;
}

/** Compact review snapshot embedded in order rows. */
export interface OrderReview {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface ReviewListResult {
  reviews: MarketplaceReview[];
  summary: RatingSummary;
  pagination: Pagination;
}

export interface ListingReviewsResult extends ReviewListResult {
  sellerRating: RatingSummary;
}

export interface MarketplaceSellerProfile {
  id: string;
  name: string;
  businessName: string;
  businessDescription: string;
  profileImage: string;
  verified: boolean;
  memberSince: string | null;
  listingCount: number;
  rating: RatingSummary;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function firstText(...values: unknown[]): string {
  for (const value of values) {
    const result = text(value);
    if (result) return result;
  }
  return "";
}

function wholeNumber(value: unknown): number {
  const numeric = Number(value);
  return Number.isFinite(numeric) && numeric > 0 ? Math.floor(numeric) : 0;
}

/** Fresh zeroed summary - never share a mutable default between calls. */
export function emptyRatingSummary(): RatingSummary {
  return { average: 0, count: 0, distribution: { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 } };
}

export function normalizeRatingSummary(raw: unknown): RatingSummary {
  const item = isRecord(raw) ? raw : {};
  const distributionRaw = isRecord(item.distribution) ? item.distribution : {};
  const distribution: RatingDistribution = {
    "1": wholeNumber(distributionRaw["1"]),
    "2": wholeNumber(distributionRaw["2"]),
    "3": wholeNumber(distributionRaw["3"]),
    "4": wholeNumber(distributionRaw["4"]),
    "5": wholeNumber(distributionRaw["5"]),
  };

  const summed =
    distribution["1"] +
    distribution["2"] +
    distribution["3"] +
    distribution["4"] +
    distribution["5"];
  const suppliedCount = Number(item.count);
  const total =
    Number.isFinite(suppliedCount) && suppliedCount >= 0
      ? Math.floor(suppliedCount)
      : summed;

  const weighted =
    distribution["1"] +
    2 * distribution["2"] +
    3 * distribution["3"] +
    4 * distribution["4"] +
    5 * distribution["5"];
  const suppliedAverage = Number(item.average);
  const rawAverage =
    summed > 0
      ? weighted / summed
      : Number.isFinite(suppliedAverage) && suppliedAverage > 0
        ? suppliedAverage
        : 0;

  return {
    average: total > 0 ? Math.min(5, Math.max(0, Math.round(rawAverage * 10) / 10)) : 0,
    count: total,
    distribution,
  };
}

export function normalizeOrderReview(raw: unknown): OrderReview | null {
  if (!isRecord(raw)) return null;
  const id = firstText(raw.id, raw._id);
  const rating = Number(raw.rating);
  const comment = text(raw.comment);
  if (!id || !comment || !Number.isFinite(rating) || rating < 1 || rating > 5) return null;
  return {
    id,
    rating: Math.round(rating),
    comment,
    createdAt: text(raw.createdAt),
  };
}

export function normalizeReview(raw: unknown): MarketplaceReview | null {
  if (!isRecord(raw)) return null;
  const id = firstText(raw.id, raw._id);
  const ratingValue = Number(raw.rating);
  const comment = text(raw.comment);
  if (!id || !comment || !Number.isFinite(ratingValue) || ratingValue < 1 || ratingValue > 5) {
    return null;
  }

  const reviewerRaw = isRecord(raw.reviewer) ? raw.reviewer : {};
  const reviewer: ReviewReviewer = {
    id: firstText(reviewerRaw.id, reviewerRaw._id),
    name: firstText(reviewerRaw.name) || "Bechedaw buyer",
    image: firstText(reviewerRaw.image),
  };

  const listingRaw = isRecord(raw.listing) ? raw.listing : null;
  const listingTitle = listingRaw ? firstText(listingRaw.title) : "";
  const listing: ReviewListingRef | null =
    listingRaw && listingTitle
      ? {
          id: firstText(listingRaw.id, listingRaw._id),
          title: listingTitle,
          status: firstText(listingRaw.status).toLowerCase(),
          image: firstText(listingRaw.image),
        }
      : null;

  return {
    id,
    orderId: firstText(raw.orderId),
    rating: Math.round(ratingValue),
    comment,
    createdAt: text(raw.createdAt),
    verified: raw.verified !== false,
    reviewer,
    listing,
  };
}

function unwrapData(payload: unknown): Record<string, unknown> {
  const root = isRecord(payload) ? payload : {};
  return isRecord(root.data) ? root.data : root;
}

export function normalizeReviewListPayload(
  payload: unknown,
  fallbackLimit = 10
): ReviewListResult {
  const data = unwrapData(payload);
  const rawList = Array.isArray(data.reviews) ? data.reviews : [];
  const reviews = rawList
    .map(normalizeReview)
    .filter((review): review is MarketplaceReview => review !== null);
  const summary = normalizeRatingSummary(data.summary);
  const pagination = normalizePagination(data.pagination, {
    page: 1,
    limit: fallbackLimit,
    count: summary.count || reviews.length,
  });
  return { reviews, summary, pagination };
}

export function normalizeListingReviewsPayload(
  payload: unknown,
  fallbackLimit = 6
): ListingReviewsResult {
  const data = unwrapData(payload);
  return {
    ...normalizeReviewListPayload(payload, fallbackLimit),
    sellerRating: normalizeRatingSummary(data.sellerRating),
  };
}

export function normalizeSellerProfile(payload: unknown): MarketplaceSellerProfile | null {
  const data = unwrapData(payload);
  const sellerRaw = isRecord(data.seller) ? data.seller : data;
  const id = firstText(sellerRaw.id, sellerRaw._id);
  const name = firstText(sellerRaw.name);
  if (!id || !name) return null;

  return {
    id,
    name,
    businessName: firstText(sellerRaw.businessName),
    businessDescription: firstText(sellerRaw.businessDescription),
    profileImage: firstText(sellerRaw.profileImage),
    verified: sellerRaw.verified !== false,
    memberSince: firstText(sellerRaw.memberSince) || null,
    listingCount: wholeNumber(sellerRaw.listingCount),
    rating: normalizeRatingSummary(sellerRaw.rating),
  };
}

/** Display label for a shop: the business name when set, otherwise the seller's name. */
export function shopName(seller: { businessName?: string; name: string }): string {
  return seller.businessName?.trim() || seller.name;
}

/** Whether a listing reference from a review can be opened on the public site. */
export function isLiveReviewListing(listing: ReviewListingRef | null): boolean {
  return Boolean(listing?.id) && (listing?.status === "approved" || listing?.status === "active");
}
