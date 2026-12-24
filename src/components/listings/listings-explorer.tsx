"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft, ArrowUpDown, ChevronLeft, ChevronRight, MapPin,
  PackageSearch, RefreshCw, Search, SlidersHorizontal, Sparkles, TriangleAlert, X,
} from "lucide-react";
import { ListingGrid } from "@/components/listings/listing-grid";
import type { ListingCardData } from "@/components/listings/listing-card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle,
} from "@/components/ui/sheet";
import {
  API_URL, normalizeCategoriesPayload, normalizeListingsPayload, toCardData,
  type MarketplaceCategory, type Pagination,
} from "@/lib/api";
import { formatPrice, pluralize } from "@/lib/format";
import {
  CONDITION_OPTIONS, PAGE_SIZE, SORT_OPTIONS, cleanPrice, countActiveFilters,
  listingsHref, parseListingSearchParams, toListingsApiQuery,
  type ListingSearchState, type ListingSort,
} from "@/lib/listings-params";
import { cn } from "@/lib/utils";

const RESET_FILTERS: Partial<ListingSearchState> = {
  search: "",
  category: "",
  conditions: [],
  location: "",
  minPrice: "",
  maxPrice: "",
  page: 1,
};

interface ListingsResult {
  key: string;
  listings: ListingCardData[];
  pagination: Pagination;
}

type FetchStatus = "loading" | "ready" | "error";

interface FilterPanelProps {
  state: ListingSearchState;
  stateKey: string;
  categories: MarketplaceCategory[] | null;
  onNavigate: (overrides: Partial<ListingSearchState>) => void;
  onClear: () => void;
}

/* ------------------------------------------------------------------ */
/* Filter panel (shared by desktop sidebar and mobile sheet)           */
/* ------------------------------------------------------------------ */

function FilterPanel({ state, stateKey, categories, onNavigate, onClear }: FilterPanelProps) {
  const baseId = useId();
  const [locationDraft, setLocationDraft] = useState(state.location);
  const [minDraft, setMinDraft] = useState(state.minPrice);
  const [maxDraft, setMaxDraft] = useState(state.maxPrice);
  const [priceError, setPriceError] = useState<string | null>(null);
  const [prevKey, setPrevKey] = useState(stateKey);

  // Re-sync drafts whenever the URL state changes (back/forward, chips, etc.).
  if (prevKey !== stateKey) {
    setPrevKey(stateKey);
    setLocationDraft(state.location);
    setMinDraft(state.minPrice);
    setMaxDraft(state.maxPrice);
    setPriceError(null);
  }

  const activeCount = countActiveFilters(state);

  const toggleCategory = (slug: string) => {
    onNavigate({ category: state.category === slug ? "" : slug, page: 1 });
  };

  const toggleCondition = (value: string, checked: boolean) => {
    const next = new Set<string>(state.conditions);
    if (checked) next.add(value);
    else next.delete(value);
    const ordered = CONDITION_OPTIONS.map((option) => option.value).filter((option) =>
      next.has(option)
    );
    onNavigate({ conditions: ordered, page: 1 });
  };

  const submitDetails = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextMin = cleanPrice(minDraft);
    const nextMax = cleanPrice(maxDraft);
    if (nextMin && nextMax && Number(nextMin) > Number(nextMax)) {
      setPriceError("Minimum price can't be higher than maximum price.");
      return;
    }
    setPriceError(null);
    onNavigate({
      location: locationDraft.trim().slice(0, 120),
      minPrice: nextMin,
      maxPrice: nextMax,
      page: 1,
    });
  };

  const categoryTotal = categories
    ? categories.reduce((sum, category) => sum + category.listingCount, 0)
    : null;

  return (
    <div className="rounded-[1.6rem] border border-brand-border bg-brand-surface p-5 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_22px_44px_-34px_rgba(36,19,47,0.35)]">
      <div className="flex items-center justify-between gap-3">
        <p className="font-display text-base font-semibold tracking-[-0.01em] text-brand-plum">
          Filters
        </p>
        {activeCount > 0 && (
          <span className="rounded-full bg-brand-lime px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-brand-plum">
            {activeCount} active
          </span>
        )}
      </div>

      {/* Categories */}
      <div className="mt-5">
        <p className="mb-2 px-1 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
          Category
        </p>
        {categories === null ? (
          <div className="space-y-1.5" aria-hidden>
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="shimmer h-9 rounded-xl bg-[#efeaf2]" />
            ))}
          </div>
        ) : (
          <ul className="space-y-0.5">
            <li>
              <button
                type="button"
                onClick={() => onNavigate({ category: "", page: 1 })}
                aria-pressed={!state.category}
                className={filterButtonClass(!state.category)}
              >
                <span className="truncate">All listings</span>
                {categoryTotal !== null && (
                  <span className={countClass(!state.category)}>{categoryTotal}</span>
                )}
              </button>
            </li>
            {categories.map((category) => {
              const active = state.category === category.slug;
              return (
                <li key={category.id}>
                  <button
                    type="button"
                    onClick={() => toggleCategory(category.slug)}
                    aria-pressed={active}
                    className={filterButtonClass(active)}
                  >
                    <span className="truncate">{category.name}</span>
                    <span className={countClass(active)}>{category.listingCount}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Condition */}
      <div className="mt-6 border-t border-brand-border/80 pt-5">
        <p className="mb-2 px-1 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
          Condition
        </p>
        <ul className="space-y-0.5">
          {CONDITION_OPTIONS.map((option) => {
            const id = `${baseId}-condition-${option.value}`;
            const checked = state.conditions.includes(option.value);
            return (
              <li key={option.value}>
                <label
                  htmlFor={id}
                  className="flex cursor-pointer items-center gap-2.5 rounded-xl px-1.5 py-1.5 text-[13.5px] font-medium text-brand-plum/85 transition-colors duration-150 hover:bg-brand-cream hover:text-brand-plum"
                >
                  <Checkbox
                    id={id}
                    checked={checked}
                    onCheckedChange={(value) => toggleCondition(option.value, value === true)}
                    className="border-brand-border data-checked:border-brand-plum data-checked:bg-brand-plum data-checked:text-brand-lime"
                  />
                  {option.label}
                </label>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Location + price */}
      <form onSubmit={submitDetails} className="mt-6 border-t border-brand-border/80 pt-5">
        <p className="mb-2 px-1 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
          Location &amp; price
        </p>

        <Label htmlFor={`${baseId}-location`} className="sr-only">
          Location
        </Label>
        <div className="relative">
          <MapPin
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-brand-violet"
            aria-hidden
          />
          <Input
            id={`${baseId}-location`}
            type="text"
            value={locationDraft}
            onChange={(event) => setLocationDraft(event.target.value)}
            placeholder="e.g. Dhanmondi, Dhaka"
            autoComplete="off"
            maxLength={120}
            className="h-11 rounded-xl border-brand-border bg-brand-cream/50 pl-9 pr-3 text-sm text-brand-plum placeholder:text-brand-muted/80 focus-visible:border-brand-violet focus-visible:bg-brand-surface focus-visible:ring-3 focus-visible:ring-brand-violet/20"
          />
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <div className="relative">
            <Label htmlFor={`${baseId}-min`} className="sr-only">
              Minimum price
            </Label>
            <span
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-brand-violet"
              aria-hidden
            >
              ৳
            </span>
            <Input
              id={`${baseId}-min`}
              type="number"
              inputMode="numeric"
              min={0}
              step={100}
              value={minDraft}
              onChange={(event) => setMinDraft(event.target.value)}
              placeholder="Min"
              className="h-11 rounded-xl border-brand-border bg-brand-cream/50 pl-7 pr-3 text-sm text-brand-plum placeholder:text-brand-muted/80 focus-visible:border-brand-violet focus-visible:bg-brand-surface focus-visible:ring-3 focus-visible:ring-brand-violet/20"
            />
          </div>
          <div className="relative">
            <Label htmlFor={`${baseId}-max`} className="sr-only">
              Maximum price
            </Label>
            <span
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-brand-violet"
              aria-hidden
            >
              ৳
            </span>
            <Input
              id={`${baseId}-max`}
              type="number"
              inputMode="numeric"
              min={0}
              step={100}
              value={maxDraft}
              onChange={(event) => setMaxDraft(event.target.value)}
              placeholder="Max"
              className="h-11 rounded-xl border-brand-border bg-brand-cream/50 pl-7 pr-3 text-sm text-brand-plum placeholder:text-brand-muted/80 focus-visible:border-brand-violet focus-visible:bg-brand-surface focus-visible:ring-3 focus-visible:ring-brand-violet/20"
            />
          </div>
        </div>
        {priceError && (
          <p role="alert" className="mt-2 text-xs font-medium text-destructive">
            {priceError}
          </p>
        )}

        <Button
          type="submit"
          className="mt-4 h-11 w-full rounded-full bg-brand-plum text-sm font-semibold text-brand-cream hover:bg-brand-plum/90"
        >
          Apply filters
        </Button>
        {activeCount > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="mt-2 w-full rounded-full py-2 text-xs font-semibold text-brand-violet transition-colors hover:text-brand-plum focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
          >
            Clear all filters
          </button>
        )}
      </form>
    </div>
  );
}

function filterButtonClass(active: boolean) {
  return cn(
    "flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-[13.5px] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet",
    active
      ? "bg-brand-plum text-brand-cream shadow-[0_10px_22px_-14px_rgba(36,19,47,0.7)]"
      : "text-brand-plum/85 hover:bg-brand-cream hover:text-brand-plum"
  );
}

function countClass(active: boolean) {
  return cn(
    "shrink-0 font-mono text-[10.5px] font-semibold tabular-nums",
    active ? "text-brand-lime" : "text-brand-muted"
  );
}

/* ------------------------------------------------------------------ */
/* Main explorer                                                       */
/* ------------------------------------------------------------------ */

export function ListingsExplorer() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const paramsString = searchParams.toString();
  const state = parseListingSearchParams(new URLSearchParams(paramsString));
  const apiQuery = toListingsApiQuery(state);
  const activeCount = countActiveFilters(state);

  const [categories, setCategories] = useState<MarketplaceCategory[] | null>(null);
  const [result, setResult] = useState<ListingsResult | null>(null);
  const [failedKey, setFailedKey] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [searchDraft, setSearchDraft] = useState(state.search);
  const [prevSearch, setPrevSearch] = useState(state.search);

  // The result's key encodes the exact URL query + retry token it was fetched
  // for, so the loading/error state can be derived without setting state
  // synchronously inside the fetch effect.
  const requestKey = `${apiQuery}#${reloadToken}`;
  const status: FetchStatus =
    failedKey === requestKey ? "error" : result?.key === requestKey ? "ready" : "loading";
  const requestedPage = state.page;

  if (prevSearch !== state.search) {
    setPrevSearch(state.search);
    setSearchDraft(state.search);
  }

  const navigate = (overrides: Partial<ListingSearchState>) => {
    router.push(listingsHref(state, overrides), { scroll: false });
  };

  const clearFilters = () => navigate(RESET_FILTERS);

  // Categories for the filter panel (client-side so the page shell stays static).
  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API_URL}/categories`, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
      cache: "no-store",
    })
      .then((response) => {
        if (!response.ok) throw new Error(`Categories request failed (${response.status})`);
        return response.json() as Promise<unknown>;
      })
      .then((payload) => {
        setCategories(normalizeCategoriesPayload(payload));
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setCategories([]);
      });
    return () => controller.abort();
  }, []);

  // Listings for the current URL state (and retry attempts).
  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    fetch(`${API_URL}/listings?${apiQuery}`, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
      cache: "no-store",
    })
      .then((response) => {
        if (!response.ok) throw new Error(`Listings request failed (${response.status})`);
        return response.json() as Promise<unknown>;
      })
      .then((payload) => {
        if (!active) return;
        const { listings, pagination } = normalizeListingsPayload(payload);
        setResult({
          key: requestKey,
          listings: listings.map(toCardData),
          pagination: pagination ?? {
            page: requestedPage,
            limit: PAGE_SIZE,
            total: listings.length,
            totalPages: listings.length > 0 ? 1 : 0,
          },
        });
      })
      .catch(() => {
        if (!active || controller.signal.aborted) return;
        setFailedKey(requestKey);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [apiQuery, requestKey, requestedPage]);

  // Scroll back to the top of the results when the page number changes.
  const resultsAnchorRef = useRef<HTMLDivElement>(null);
  const lastPageRef = useRef(state.page);
  useEffect(() => {
    if (lastPageRef.current === state.page) return;
    lastPageRef.current = state.page;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    resultsAnchorRef.current?.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "start",
    });
  }, [state.page]);

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    navigate({ search: searchDraft.trim().slice(0, 120), page: 1 });
  };

  const activeCategory = state.category
    ? categories?.find((category) => category.slug === state.category) ?? null
    : null;

  const heading = activeCategory
    ? activeCategory.name
    : state.search
      ? `Results for “${state.search}”`
      : "Browse listings";

  const subtitle = activeCategory?.description
    ? activeCategory.description
    : "Every listing is checked by an admin before it goes live — filter by category, condition, price and neighbourhood.";

  const total = result?.pagination.total ?? 0;

  return (
    <div className="relative overflow-hidden bg-brand-cream">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[360px] bg-[radial-gradient(var(--brand-border)_1.4px,transparent_1.4px)] [background-size:26px_26px] opacity-70 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]"
      />

      {/* Page heading */}
      <div className="relative border-b border-brand-border/80">
        <div className="container-page pb-8 pt-7 sm:pb-10 sm:pt-9">
          <nav aria-label="Breadcrumb">
            <ol className="flex items-center gap-1.5 text-[13px] text-brand-muted">
              <li>
                <Link
                  href="/"
                  className="rounded-full px-1 transition-colors hover:text-brand-plum focus-visible:outline-2 focus-visible:outline-brand-violet"
                >
                  Home
                </Link>
              </li>
              <li aria-hidden>
                <ChevronRight className="size-3.5" />
              </li>
              <li aria-current="page" className="px-1 font-medium text-brand-plum">
                Listings
              </li>
            </ol>
          </nav>

          <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <span className="eyebrow">
                <Sparkles className="size-3.5" aria-hidden />
                Marketplace
              </span>
              <h1 className="mt-4 font-display text-[2.1rem] font-bold leading-[1.04] tracking-[-0.04em] text-brand-plum sm:text-[2.6rem] lg:text-[2.9rem]">
                {heading}
              </h1>
              <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-brand-muted sm:text-base">
                {subtitle}
              </p>
            </div>
            <p
              role="status"
              aria-live="polite"
              className="shrink-0 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-violet"
            >
              {status === "loading" && result
                ? "Updating results…"
                : status === "error"
                  ? "Results unavailable"
                  : result
                    ? pluralize(total, "listing")
                    : "Loading listings…"}
            </p>
          </div>
        </div>
      </div>

      <div className="container-page relative pb-20 pt-7 sm:pb-24 sm:pt-9">
        <div className="grid gap-8 lg:grid-cols-[264px_minmax(0,1fr)] lg:gap-10 xl:grid-cols-[280px_minmax(0,1fr)]">
          {/* Desktop filter sidebar */}
          <aside className="hidden lg:block" aria-label="Filter listings">
            <div className="sticky top-24">
              <FilterPanel
                state={state}
                stateKey={paramsString}
                categories={categories}
                onNavigate={navigate}
                onClear={clearFilters}
              />
            </div>
          </aside>

          {/* Results column */}
          <section aria-label="Listing results" className="min-w-0">
            {/* Toolbar */}
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <form onSubmit={submitSearch} role="search" className="relative min-w-0 flex-1">
                <label htmlFor="listings-search" className="sr-only">
                  Search listings
                </label>
                <Search
                  className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-brand-muted"
                  aria-hidden
                />
                <Input
                  id="listings-search"
                  type="search"
                  name="search"
                  value={searchDraft}
                  onChange={(event) => setSearchDraft(event.target.value)}
                  placeholder="Search bikes, sofas, laptops…"
                  autoComplete="off"
                  maxLength={120}
                  className="h-12 rounded-full border-brand-border bg-brand-surface pl-11 pr-24 text-sm text-brand-plum shadow-[0_1px_2px_rgba(36,19,47,0.04)] placeholder:text-brand-muted focus-visible:border-brand-violet focus-visible:ring-3 focus-visible:ring-brand-violet/20"
                />
                <Button
                  type="submit"
                  className="absolute right-1.5 top-1/2 h-9 -translate-y-1/2 rounded-full bg-brand-plum px-4 text-[13px] font-semibold text-brand-cream hover:bg-brand-plum/90"
                >
                  Search
                </Button>
              </form>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setFiltersOpen(true)}
                  className="h-12 rounded-full border-brand-border bg-brand-surface px-4 text-sm font-semibold text-brand-plum hover:border-brand-violet/40 hover:bg-brand-surface hover:text-brand-plum lg:hidden"
                >
                  <SlidersHorizontal className="size-4 text-brand-violet" aria-hidden />
                  Filters
                  {activeCount > 0 && (
                    <span className="grid min-w-5 place-items-center rounded-full bg-brand-lime px-1.5 py-0.5 text-[11px] font-bold text-brand-plum">
                      {activeCount}
                    </span>
                  )}
                </Button>

                <Select
                  value={state.sort}
                  onValueChange={(value) => navigate({ sort: value as ListingSort, page: 1 })}
                >
                  <SelectTrigger
                    aria-label="Sort listings"
                    className="h-12 w-full min-w-0 rounded-full border-brand-border bg-brand-surface px-4 text-sm font-medium text-brand-plum focus-visible:border-brand-violet focus-visible:ring-3 focus-visible:ring-brand-violet/20 sm:w-[182px]"
                  >
                    <ArrowUpDown className="size-4 text-brand-violet" aria-hidden />
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent align="end">
                    {SORT_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Active filter chips */}
            {activeCount > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {state.search && (
                  <FilterChip
                    label={`“${state.search}”`}
                    onRemove={() => navigate({ search: "", page: 1 })}
                  />
                )}
                {state.category && (
                  <FilterChip
                    label={activeCategory?.name ?? state.category}
                    onRemove={() => navigate({ category: "", page: 1 })}
                  />
                )}
                {state.conditions.map((condition) => {
                  const option = CONDITION_OPTIONS.find((item) => item.value === condition);
                  return (
                    <FilterChip
                      key={condition}
                      label={option?.label ?? condition}
                      onRemove={() =>
                        navigate({
                          conditions: state.conditions.filter((item) => item !== condition),
                          page: 1,
                        })
                      }
                    />
                  );
                })}
                {state.location && (
                  <FilterChip
                    label={state.location}
                    onRemove={() => navigate({ location: "", page: 1 })}
                  />
                )}
                {cleanPrice(state.minPrice) && (
                  <FilterChip
                    label={`Min ${formatPrice(Number(state.minPrice))}`}
                    onRemove={() => navigate({ minPrice: "", page: 1 })}
                  />
                )}
                {cleanPrice(state.maxPrice) && (
                  <FilterChip
                    label={`Max ${formatPrice(Number(state.maxPrice))}`}
                    onRemove={() => navigate({ maxPrice: "", page: 1 })}
                  />
                )}
                <button
                  type="button"
                  onClick={clearFilters}
                  className="ml-1 rounded-full px-2 py-1 text-xs font-semibold text-brand-violet underline-offset-4 transition-colors hover:text-brand-plum hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
                >
                  Clear all
                </button>
              </div>
            )}

            {/* Results */}
            <div
              ref={resultsAnchorRef}
              className="mt-6 scroll-mt-28"
              aria-live="polite"
              aria-busy={status === "loading"}
            >
              {status === "error" ? (
                <ResultsPanel>
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                    <span
                      className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-cream text-brand-violet"
                      aria-hidden
                    >
                      <TriangleAlert className="size-5" />
                    </span>
                    <div className="max-w-xl">
                      <h2 className="font-display text-xl font-semibold tracking-[-0.02em] text-brand-plum sm:text-2xl">
                        Listings are taking a moment
                      </h2>
                      <p className="mt-2 text-sm leading-relaxed text-brand-muted sm:text-[0.95rem]">
                        We couldn&apos;t reach the marketplace just now. Check your connection
                        and try again.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <Button
                      type="button"
                      onClick={() => setReloadToken((value) => value + 1)}
                      className="h-11 rounded-full bg-brand-plum px-5 text-sm font-semibold text-brand-cream hover:bg-brand-plum/90"
                    >
                      <RefreshCw className="size-4" aria-hidden />
                      Try again
                    </Button>
                    <Button
                      asChild
                      variant="outline"
                      className="h-11 rounded-full border-brand-border bg-brand-surface px-5 text-sm font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-surface hover:text-brand-plum"
                    >
                      <Link href="/">Back to home</Link>
                    </Button>
                  </div>
                </ResultsPanel>
              ) : !result ? (
                <ResultsSkeleton />
              ) : result.listings.length === 0 ? (
                result.pagination.total > 0 && state.page > 1 ? (
                  <ResultsPanel>
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                      <span
                        className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-cream text-brand-violet"
                        aria-hidden
                      >
                        <PackageSearch className="size-5" />
                      </span>
                      <div className="max-w-xl">
                        <h2 className="font-display text-xl font-semibold tracking-[-0.02em] text-brand-plum sm:text-2xl">
                          No listings on this page
                        </h2>
                        <p className="mt-2 text-sm leading-relaxed text-brand-muted sm:text-[0.95rem]">
                          There are {pluralize(result.pagination.total, "listing")} in total —
                          head back to the first page to keep browsing.
                        </p>
                      </div>
                    </div>
                    <div>
                      <Button
                        type="button"
                        onClick={() => navigate({ page: 1 })}
                        className="h-11 rounded-full bg-brand-plum px-5 text-sm font-semibold text-brand-cream hover:bg-brand-plum/90"
                      >
                        <ArrowLeft className="size-4" aria-hidden />
                        Back to page 1
                      </Button>
                    </div>
                  </ResultsPanel>
                ) : (
                  <ResultsPanel>
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                      <span
                        className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-lime text-brand-plum"
                        aria-hidden
                      >
                        <PackageSearch className="size-5" />
                      </span>
                      <div className="max-w-xl">
                        <h2 className="font-display text-xl font-semibold tracking-[-0.02em] text-brand-plum sm:text-2xl">
                          No listings match those filters
                        </h2>
                        <p className="mt-2 text-sm leading-relaxed text-brand-muted sm:text-[0.95rem]">
                          Try widening your price range, checking another category or
                          clearing a filter — new finds land every day.
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      {activeCount > 0 && (
                        <Button
                          type="button"
                          onClick={clearFilters}
                          className="h-11 rounded-full bg-brand-plum px-5 text-sm font-semibold text-brand-cream hover:bg-brand-plum/90"
                        >
                          Clear all filters
                        </Button>
                      )}
                      <Button
                        asChild
                        variant="outline"
                        className="h-11 rounded-full border-brand-border bg-brand-surface px-5 text-sm font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-surface hover:text-brand-plum"
                      >
                        <Link href="/categories">Browse categories</Link>
                      </Button>
                    </div>
                  </ResultsPanel>
                )
              ) : (
                <>
                  <div
                    className={cn(
                      "transition-opacity duration-200",
                      status === "loading" && "opacity-55"
                    )}
                  >
                    <ListingGrid
                      key={result.key}
                      listings={result.listings}
                      eagerCount={3}
                      className="xl:grid-cols-3"
                    />
                  </div>

                  <Pagination
                    page={result.pagination.page}
                    totalPages={result.pagination.totalPages}
                    onPageChange={(page) => navigate({ page })}
                  />
                </>
              )}
            </div>
          </section>
        </div>
      </div>

      {/* Mobile filter sheet */}
      <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
        <SheetContent
          side="left"
          className="w-[min(340px,calc(100vw-2.5rem))] gap-0 border-brand-border bg-brand-cream p-0 sm:max-w-sm"
        >
          <SheetHeader className="border-b border-brand-border px-5 py-4">
            <SheetTitle className="font-display text-lg font-semibold tracking-[-0.02em] text-brand-plum">
              Filter listings
            </SheetTitle>
            <SheetDescription className="text-[13px] text-brand-muted">
              Narrow things down, then close this panel to see your matches.
            </SheetDescription>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto px-4 py-4">
            <FilterPanel
              state={state}
              stateKey={paramsString}
              categories={categories}
              onNavigate={navigate}
              onClear={clearFilters}
            />
          </div>
          <div className="border-t border-brand-border bg-brand-surface px-4 py-3">
            <Button
              type="button"
              onClick={() => setFiltersOpen(false)}
              className="h-11 w-full rounded-full bg-brand-plum text-sm font-semibold text-brand-cream hover:bg-brand-plum/90"
            >
              {result ? `Show ${pluralize(result.pagination.total, "listing")}` : "Show results"}
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Small pieces                                                        */
/* ------------------------------------------------------------------ */

function FilterChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-brand-violet/25 bg-brand-surface py-1 pl-3 pr-1 text-xs font-semibold text-brand-plum">
      <span className="max-w-[190px] truncate">{label}</span>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove filter ${label}`}
        className="grid size-5 place-items-center rounded-full text-brand-muted transition-colors hover:bg-brand-plum hover:text-brand-lime focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-violet"
      >
        <X className="size-3" aria-hidden />
      </button>
    </span>
  );
}

function ResultsPanel({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative overflow-hidden rounded-[1.8rem] border border-brand-border bg-brand-surface p-6 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_24px_56px_-36px_rgba(36,19,47,0.4)] sm:p-9">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-12 -top-16 size-44 rounded-full border-[22px] border-brand-lime/35"
      />
      <div className="relative flex flex-col gap-6">{children}</div>
    </div>
  );
}

function pageItems(current: number, totalPages: number): (number | "gap")[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }
  const pages = new Set<number>([1, totalPages, current - 1, current, current + 1]);
  if (current <= 3) [2, 3, 4].forEach((page) => pages.add(page));
  if (current >= totalPages - 2) {
    [totalPages - 3, totalPages - 2, totalPages - 1].forEach((page) => pages.add(page));
  }
  const sorted = Array.from(pages)
    .filter((page) => page >= 1 && page <= totalPages)
    .sort((a, b) => a - b);

  const items: (number | "gap")[] = [];
  let previous = 0;
  for (const page of sorted) {
    if (page - previous > 1) items.push("gap");
    items.push(page);
    previous = page;
  }
  return items;
}

function Pagination({
  page,
  totalPages,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}) {
  if (totalPages <= 1) return null;

  return (
    <nav aria-label="Pagination" className="mt-10 flex flex-wrap items-center justify-center gap-2">
      <button
        type="button"
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1}
        aria-label="Previous page"
        className="inline-flex h-10 items-center gap-1 rounded-full border border-brand-border bg-brand-surface px-4 text-sm font-semibold text-brand-plum transition-colors hover:border-brand-violet/40 disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
      >
        <ChevronLeft className="size-4" aria-hidden />
        <span className="hidden sm:inline">Previous</span>
      </button>

      <ul className="flex items-center gap-1.5">
        {pageItems(page, totalPages).map((item, index) =>
          item === "gap" ? (
            <li
              key={`gap-${index}`}
              aria-hidden
              className="px-1 font-mono text-sm text-brand-muted"
            >
              …
            </li>
          ) : (
            <li key={item}>
              <button
                type="button"
                onClick={() => onPageChange(item)}
                aria-label={`Page ${item}`}
                aria-current={item === page ? "page" : undefined}
                className={cn(
                  "grid size-10 place-items-center rounded-full border text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet",
                  item === page
                    ? "border-brand-plum bg-brand-plum text-brand-cream"
                    : "border-brand-border bg-brand-surface text-brand-plum hover:border-brand-violet/40"
                )}
              >
                {item}
              </button>
            </li>
          )
        )}
      </ul>

      <button
        type="button"
        onClick={() => onPageChange(page + 1)}
        disabled={page >= totalPages}
        aria-label="Next page"
        className="inline-flex h-10 items-center gap-1 rounded-full border border-brand-border bg-brand-surface px-4 text-sm font-semibold text-brand-plum transition-colors hover:border-brand-violet/40 disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
      >
        <span className="hidden sm:inline">Next</span>
        <ChevronRight className="size-4" aria-hidden />
      </button>
    </nav>
  );
}

function ResultsSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading listings"
      className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:gap-6 xl:grid-cols-3"
    >
      {Array.from({ length: 6 }).map((_, index) => (
        <div
          key={index}
          className="rounded-[1.6rem] border border-brand-border bg-brand-surface p-2.5"
        >
          <div className="shimmer aspect-[4/3] rounded-[1.15rem] bg-[#efeaf2]" />
          <div className="px-2 pb-3 pt-4">
            <div className="flex items-center justify-between gap-3">
              <div className="shimmer h-3 w-20 rounded-full bg-[#efeaf2]" />
              <div className="shimmer h-3 w-16 rounded-full bg-[#efeaf2]" />
            </div>
            <div className="shimmer mt-4 h-4 w-11/12 rounded-full bg-[#efeaf2]" />
            <div className="shimmer mt-2 h-4 w-2/3 rounded-full bg-[#efeaf2]" />
            <div className="mt-7 flex items-center justify-between">
              <div className="shimmer h-6 w-24 rounded-full bg-[#efeaf2]" />
              <div className="shimmer size-9 rounded-full bg-[#efeaf2]" />
            </div>
          </div>
        </div>
      ))}
      <span className="sr-only">Loading listings…</span>
    </div>
  );
}

/** Suspense fallback for the `/listings` page shell. */
export function ListingsExplorerSkeleton() {
  return (
    <div className="bg-brand-cream" aria-hidden>
      <div className="border-b border-brand-border/80">
        <div className="container-page pb-8 pt-7 sm:pb-10 sm:pt-9">
          <div className="shimmer h-3.5 w-28 rounded-full bg-[#efeaf2]" />
          <div className="shimmer mt-6 h-8 w-24 rounded-full bg-[#efeaf2]" />
          <div className="shimmer mt-4 h-10 w-72 max-w-full rounded-2xl bg-[#efeaf2]" />
          <div className="shimmer mt-4 h-4 w-[30rem] max-w-full rounded-full bg-[#efeaf2]" />
        </div>
      </div>
      <div className="container-page pb-20 pt-7 sm:pb-24 sm:pt-9">
        <div className="grid gap-8 lg:grid-cols-[264px_minmax(0,1fr)] lg:gap-10 xl:grid-cols-[280px_minmax(0,1fr)]">
          <div className="hidden lg:block">
            <div className="shimmer h-[430px] rounded-[1.6rem] bg-[#efeaf2] opacity-60" />
          </div>
          <div>
            <div className="shimmer h-12 w-full rounded-full bg-[#efeaf2] opacity-70" />
            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:gap-6 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <div
                  key={index}
                  className="rounded-[1.6rem] border border-brand-border bg-brand-surface p-2.5"
                >
                  <div className="shimmer aspect-[4/3] rounded-[1.15rem] bg-[#efeaf2]" />
                  <div className="px-2 pb-3 pt-4">
                    <div className="shimmer h-3 w-20 rounded-full bg-[#efeaf2]" />
                    <div className="shimmer mt-4 h-4 w-11/12 rounded-full bg-[#efeaf2]" />
                    <div className="shimmer mt-6 h-6 w-24 rounded-full bg-[#efeaf2]" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
