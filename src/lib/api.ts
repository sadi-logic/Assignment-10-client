/**
 * Shared, client-safe helpers for talking to the Bechedaw Express API.
 * Server Components should use `@/lib/api-server` (adds request caching).
 */

export const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface MarketplaceCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  listingCount: number;
}

export interface MarketplaceSeller {
  id: string;
  name: string;
  image: string;
  businessName: string;
  verified: boolean;
}

export interface MarketplaceListing {
  id: string;
  title: string;
  description: string;
  images: string[];
  price: number;
  condition: string;
  conditionLabel: string;
  location: string;
  category: { id: string; name: string; slug: string } | null;
  seller: MarketplaceSeller | null;
  views: number;
  isFeatured: boolean;
  createdAt: string;
}

/** Presentational metadata for the four listing conditions. */
export const CONDITION_META: Record<string, { label: string; dot: string }> = {
  new: { label: "New", dot: "bg-brand-violet" },
  "like-new": { label: "Like new", dot: "bg-brand-lime" },
  used: { label: "Used", dot: "bg-[#b5a6be]" },
  refurbished: { label: "Refurbished", dot: "bg-brand-violet/70" },
};

export function normalizeCondition(value: unknown): string {
  return typeof value === "string"
    ? value.trim().toLowerCase().replace(/[\s_]+/g, "-")
    : "";
}

export function conditionMeta(value: string): { label: string; dot: string } {
  const key = normalizeCondition(value);
  if (CONDITION_META[key]) return CONDITION_META[key];
  const label = key
    ? key.replace(/-/g, " ").replace(/^\w/, (char) => char.toUpperCase())
    : "";
  return { label, dot: "bg-brand-lime" };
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

function record(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

export function normalizeListing(raw: unknown): MarketplaceListing | null {
  const item = record(raw);
  if (!item) return null;

  const id = firstText(item.id, item._id);
  const title = firstText(item.title, item.name);
  const price = typeof item.price === "number" ? item.price : Number(item.price);
  if (!id || !title || !Number.isFinite(price)) return null;

  const images = Array.isArray(item.images)
    ? item.images.filter(
        (value): value is string => typeof value === "string" && value.trim().length > 0
      )
    : [];

  const condition = normalizeCondition(item.condition);

  const categoryRaw = record(item.categoryId) ?? record(item.category);
  const categoryName = categoryRaw ? firstText(categoryRaw.name, categoryRaw.title) : "";
  const category = categoryName
    ? {
        id: categoryRaw ? firstText(categoryRaw._id, categoryRaw.id) : "",
        name: categoryName,
        slug: categoryRaw ? firstText(categoryRaw.slug) : "",
      }
    : null;

  const sellerRaw = record(item.sellerId) ?? record(item.seller);
  const sellerName = sellerRaw ? firstText(sellerRaw.name) : "";
  const seller: MarketplaceSeller | null =
    sellerRaw && sellerName
      ? {
          id: firstText(sellerRaw._id, sellerRaw.id),
          name: sellerName,
          image: firstText(sellerRaw.profileImage, sellerRaw.image),
          businessName: firstText(sellerRaw.businessName),
          verified: normalizeCondition(sellerRaw.sellerStatus) === "approved",
        }
      : null;

  return {
    id,
    title,
    description: text(item.description),
    images,
    price,
    condition,
    conditionLabel: conditionMeta(condition).label,
    location: firstText(item.location) || "Location not shared",
    category,
    seller,
    views: Number.isFinite(Number(item.views)) ? Math.max(0, Number(item.views)) : 0,
    isFeatured: item.isFeatured === true,
    createdAt: firstText(item.createdAt),
  };
}

export function normalizePagination(
  raw: unknown,
  fallback: { page: number; limit: number; count: number }
): Pagination {
  const item = record(raw);
  const pageRaw = Number(item?.page);
  const limitRaw = Number(item?.limit);
  const totalRaw = Number(item?.total);
  const totalPagesRaw = Number(item?.totalPages);

  const page = Number.isFinite(pageRaw) && pageRaw > 0 ? pageRaw : fallback.page;
  const limit = Number.isFinite(limitRaw) && limitRaw > 0 ? limitRaw : fallback.limit;
  const total = Number.isFinite(totalRaw) && totalRaw >= 0 ? totalRaw : fallback.count;
  const totalPages =
    Number.isFinite(totalPagesRaw) && totalPagesRaw >= 0
      ? totalPagesRaw
      : Math.ceil(total / limit);

  return { page, limit, total, totalPages };
}

export function normalizeCategory(raw: unknown): MarketplaceCategory | null {
  const item = record(raw);
  if (!item) return null;

  const id = firstText(item._id, item.id);
  const name = firstText(item.name);
  const slug = firstText(item.slug);
  if (!id || !name || !slug) return null;

  const count = Number(item.listingCount);
  return {
    id,
    name,
    slug,
    description: text(item.description),
    image: firstText(item.image),
    listingCount: Number.isFinite(count) && count > 0 ? count : 0,
  };
}

export function normalizeListingsPayload(payload: unknown): {
  listings: MarketplaceListing[];
  pagination: Pagination | null;
} {
  const root = record(payload);
  const data = record(root?.data) ?? root;
  const rawList = Array.isArray(data?.listings) ? data.listings : [];

  const listings = rawList
    .map(normalizeListing)
    .filter((item): item is MarketplaceListing => item !== null);

  const pagination = record(data?.pagination)
    ? normalizePagination(data?.pagination, {
        page: 1,
        limit: 12,
        count: listings.length,
      })
    : null;

  return { listings, pagination };
}

export function normalizeCategoriesPayload(payload: unknown): MarketplaceCategory[] {
  const root = record(payload);
  const data = record(root?.data) ?? root;
  const rawList = Array.isArray(data?.categories) ? data.categories : [];

  return rawList
    .map(normalizeCategory)
    .filter((item): item is MarketplaceCategory => item !== null);
}

/** Minimal card shape consumed by `ListingCard`. */
export interface CardListing {
  id: string;
  title: string;
  price: number;
  image: string | null;
  location: string;
  condition: string | null;
  category: string | null;
}

export function toCardData(listing: MarketplaceListing): CardListing {
  return {
    id: listing.id,
    title: listing.title,
    price: listing.price,
    image: listing.images[0] ?? null,
    location: listing.location,
    condition: listing.condition || null,
    category: listing.category?.name ?? null,
  };
}
