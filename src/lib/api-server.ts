import "server-only";
import { cache } from "react";
import {
  API_URL,
  normalizeCategoriesPayload,
  normalizeListing,
  normalizeListingsPayload,
  type MarketplaceCategory,
  type MarketplaceListing,
} from "./api";
import {
  normalizeListingReviewsPayload,
  normalizeReview,
  normalizeReviewListPayload,
  normalizeSellerProfile,
  type ListingReviewsResult,
  type MarketplaceReview,
  type MarketplaceSellerProfile,
  type ReviewListResult,
} from "./reviews";

interface JsonResult {
  ok: boolean;
  status: number;
  body: unknown;
}

const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;

async function requestJson(path: string): Promise<JsonResult> {
  try {
    const response = await fetch(`${API_URL}${path}`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    let body: unknown = null;
    try {
      body = await response.json();
    } catch {
      body = null;
    }
    return { ok: response.ok, status: response.status, body };
  } catch {
    return { ok: false, status: 0, body: null };
  }
}

/** Active categories with live listing counts; `null` when the API is unreachable. */
export const getCategories = cache(async (): Promise<MarketplaceCategory[] | null> => {
  const result = await requestJson("/categories");
  if (!result.ok) return null;
  return normalizeCategoriesPayload(result.body);
});

export type ListingResult =
  | { kind: "ok"; listing: MarketplaceListing }
  | { kind: "not-found" }
  | { kind: "error" };

/** Public listing by id. Memoised per request so metadata + page share one fetch. */
export const getListing = cache(async (id: string): Promise<ListingResult> => {
  const trimmed = id.trim();
  if (!OBJECT_ID_PATTERN.test(trimmed)) return { kind: "not-found" };

  const result = await requestJson(`/listings/${trimmed}`);
  if (result.status === 404 || result.status === 400) return { kind: "not-found" };
  if (!result.ok) return { kind: "error" };

  const body = result.body as { data?: { listing?: unknown } } | null;
  const listing = normalizeListing(body?.data?.listing);
  return listing ? { kind: "ok", listing } : { kind: "error" };
});

/** Other approved listings in the same category (best effort — empty on failure). */
export async function getRelatedListings(
  categorySlug: string,
  excludeId: string,
  limit = 4
): Promise<MarketplaceListing[]> {
  if (!categorySlug) return [];

  const params = new URLSearchParams({ category: categorySlug, limit: "12" });
  const result = await requestJson(`/listings?${params.toString()}`);
  if (!result.ok) return [];

  const { listings } = normalizeListingsPayload(result.body);
  return listings.filter((listing) => listing.id !== excludeId).slice(0, limit);
}

/** First page of public reviews for a live listing; `null` when unavailable. */
export const getListingReviews = cache(
  async (id: string, limit = 6): Promise<ListingReviewsResult | null> => {
    const trimmed = id.trim();
    if (!OBJECT_ID_PATTERN.test(trimmed)) return null;

    const params = new URLSearchParams({ page: "1", limit: String(limit) });
    const result = await requestJson(`/listings/${trimmed}/reviews?${params.toString()}`);
    if (!result.ok) return null;
    return normalizeListingReviewsPayload(result.body, limit);
  }
);

export type SellerResult =
  | { kind: "ok"; seller: MarketplaceSellerProfile }
  | { kind: "not-found" }
  | { kind: "error" };

/** Public shop profile for an approved seller. Memoised for metadata + page. */
export const getSellerProfile = cache(async (id: string): Promise<SellerResult> => {
  const trimmed = id.trim();
  if (!OBJECT_ID_PATTERN.test(trimmed)) return { kind: "not-found" };

  const result = await requestJson(`/sellers/${trimmed}`);
  if (result.status === 404 || result.status === 400) return { kind: "not-found" };
  if (!result.ok) return { kind: "error" };

  const seller = normalizeSellerProfile(result.body);
  return seller ? { kind: "ok", seller } : { kind: "error" };
});

/** One page of public reviews left for an approved seller; `null` on failure. */
export async function getSellerReviews(
  id: string,
  page = 1,
  limit = 5
): Promise<ReviewListResult | null> {
  const trimmed = id.trim();
  if (!OBJECT_ID_PATTERN.test(trimmed)) return null;

  const params = new URLSearchParams({
    page: String(Math.max(1, Math.floor(page))),
    limit: String(limit),
  });
  const result = await requestJson(`/sellers/${trimmed}/reviews?${params.toString()}`);
  if (!result.ok) return null;
  return normalizeReviewListPayload(result.body, limit);
}

/** Live listings for one seller's shop (best effort — empty on failure). */
export async function getSellerListings(id: string, limit = 24): Promise<MarketplaceListing[]> {
  const trimmed = id.trim();
  if (!OBJECT_ID_PATTERN.test(trimmed)) return [];

  const params = new URLSearchParams({
    seller: trimmed,
    limit: String(limit),
    sort: "newest",
  });
  const result = await requestJson(`/listings?${params.toString()}`);
  if (!result.ok) return [];
  return normalizeListingsPayload(result.body).listings;
}

/**
 * Real, high-rated reviews for the homepage testimonial section. The API
 * already limits this to six 4-5 star reviews with a written comment; any
 * failure just yields an empty list so the section stays hidden.
 */
export const getTestimonials = cache(async (limit = 3): Promise<MarketplaceReview[]> => {
  const result = await requestJson("/reviews/testimonials");
  if (!result.ok) return [];

  const body = result.body as { data?: { testimonials?: unknown } } | null;
  const rawList = Array.isArray(body?.data?.testimonials) ? body.data.testimonials : [];
  return rawList
    .map(normalizeReview)
    .filter((review): review is MarketplaceReview => review !== null)
    .slice(0, limit);
});
