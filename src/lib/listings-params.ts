/**
 * Single source of truth for the `/listings` URL state.
 * Used by both the Server Component page and the client explorer.
 */

export const PAGE_SIZE = 12;

export const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "popular", label: "Most viewed" },
] as const;

export type ListingSort = (typeof SORT_OPTIONS)[number]["value"];

export const CONDITION_OPTIONS = [
  { value: "new", label: "New" },
  { value: "like-new", label: "Like new" },
  { value: "used", label: "Used" },
  { value: "refurbished", label: "Refurbished" },
] as const;

export type ListingConditionValue = (typeof CONDITION_OPTIONS)[number]["value"];

export interface ListingSearchState {
  search: string;
  category: string;
  conditions: ListingConditionValue[];
  location: string;
  minPrice: string;
  maxPrice: string;
  sort: ListingSort;
  page: number;
}

export type SearchParamInput = Record<string, string | string[] | undefined> | URLSearchParams;

export function emptyListingSearch(): ListingSearchState {
  return {
    search: "",
    category: "",
    conditions: [],
    location: "",
    minPrice: "",
    maxPrice: "",
    sort: "newest",
    page: 1,
  };
}

function firstValue(input: SearchParamInput, key: string): string {
  if (input instanceof URLSearchParams) return input.get(key) ?? "";
  const value = input[key];
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

function isSort(value: string): value is ListingSort {
  return SORT_OPTIONS.some((option) => option.value === value);
}

function isCondition(value: string): value is ListingConditionValue {
  return CONDITION_OPTIONS.some((option) => option.value === value);
}

/** Normalises a price query value to a plain non-negative number string (or ""). */
export function cleanPrice(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) && parsed >= 0 ? String(parsed) : "";
}

export function parseListingSearchParams(input: SearchParamInput): ListingSearchState {
  const rawConditions = firstValue(input, "condition")
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(isCondition);
  const conditions = CONDITION_OPTIONS.map((option) => option.value).filter((value) =>
    rawConditions.includes(value)
  );

  const sortValue = firstValue(input, "sort").trim().toLowerCase();
  const pageRaw = Number(firstValue(input, "page"));

  return {
    search: firstValue(input, "search").trim().slice(0, 120),
    category: firstValue(input, "category").trim().toLowerCase(),
    conditions,
    location: firstValue(input, "location").trim().slice(0, 120),
    minPrice: cleanPrice(firstValue(input, "minPrice")),
    maxPrice: cleanPrice(firstValue(input, "maxPrice")),
    sort: isSort(sortValue) ? sortValue : "newest",
    page: Number.isInteger(pageRaw) && pageRaw > 0 ? pageRaw : 1,
  };
}

/** Builds the canonical `/listings?...` href for a state + partial overrides. */
export function listingsHref(
  state: ListingSearchState,
  overrides: Partial<ListingSearchState> = {}
): string {
  const next = { ...state, ...overrides };
  const params = new URLSearchParams();

  if (next.search) params.set("search", next.search);
  if (next.category) params.set("category", next.category);

  const conditions = CONDITION_OPTIONS.map((option) => option.value).filter((value) =>
    next.conditions.includes(value)
  );
  if (conditions.length > 0) params.set("condition", conditions.join(","));

  if (next.location) params.set("location", next.location);

  const min = cleanPrice(next.minPrice);
  const max = cleanPrice(next.maxPrice);
  if (min) params.set("minPrice", min);
  if (max) params.set("maxPrice", max);

  if (next.sort !== "newest") params.set("sort", next.sort);
  if (next.page > 1) params.set("page", String(next.page));

  const query = params.toString();
  return query ? `/listings?${query}` : "/listings";
}

/** Query string sent to the Express `/api/listings` endpoint. */
export function toListingsApiQuery(state: ListingSearchState): string {
  const params = new URLSearchParams();

  if (state.search) params.set("search", state.search);
  if (state.category) params.set("category", state.category);
  if (state.conditions.length > 0) params.set("condition", state.conditions.join(","));
  if (state.location) params.set("location", state.location);

  const min = cleanPrice(state.minPrice);
  const max = cleanPrice(state.maxPrice);
  if (min) params.set("minPrice", min);
  if (max) params.set("maxPrice", max);

  if (state.sort !== "newest") params.set("sort", state.sort);
  if (state.page > 1) params.set("page", String(state.page));
  params.set("limit", String(PAGE_SIZE));

  return params.toString();
}

/** Number of active filter groups (used for the mobile Filters badge). */
export function countActiveFilters(state: ListingSearchState): number {
  let count = 0;
  if (state.search) count += 1;
  if (state.category) count += 1;
  count += state.conditions.length;
  if (state.location) count += 1;
  if (cleanPrice(state.minPrice)) count += 1;
  if (cleanPrice(state.maxPrice)) count += 1;
  return count;
}
