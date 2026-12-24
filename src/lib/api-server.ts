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

interface JsonResult {
  ok: boolean;
  status: number;
  body: unknown;
}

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
  if (!/^[0-9a-fA-F]{24}$/.test(trimmed)) return { kind: "not-found" };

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
