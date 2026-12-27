import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Home,
  Package,
  RefreshCw,
  ShieldCheck,
  Star,
  Store,
  TriangleAlert,
} from "lucide-react";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Reveal } from "@/components/motion/reveal";
import { ListingGrid } from "@/components/listings/listing-grid";
import {
  RatingSummaryPanel,
  ReviewCard,
  ReviewsEmptyNote,
} from "@/components/reviews/review-parts";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  getSellerListings,
  getSellerProfile,
  getSellerReviews,
} from "@/lib/api-server";
import { toCardData } from "@/lib/api";
import { formatCount, formatListingDate, pluralize } from "@/lib/format";
import { shopName, type ReviewListResult } from "@/lib/reviews";

const REVIEWS_PER_PAGE = 5;
const SHOP_LISTINGS_LIMIT = 24;

interface SellerPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export async function generateMetadata({ params }: SellerPageProps): Promise<Metadata> {
  const { id } = await params;
  const result = await getSellerProfile(id);

  if (result.kind === "not-found") {
    return { title: "Shop not found" };
  }
  if (result.kind === "error") {
    return { title: "Shop unavailable" };
  }

  const { seller } = result;
  const label = shopName(seller);
  const description =
    seller.businessDescription ||
    `Browse live listings and verified buyer reviews from ${label} on Bechedaw.`;

  return {
    title: label,
    description,
    openGraph: {
      title: label,
      description,
      images: seller.profileImage ? [seller.profileImage] : undefined,
    },
  };
}

function parsePage(value: string | string[] | undefined): number {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw) return 1;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < 1) return 1;
  return Math.min(parsed, 10_000);
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "S";
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

/** Fetches the requested reviews page, clamping out-of-range pages to the last valid one. */
async function loadSellerReviews(
  id: string,
  requestedPage: number
): Promise<{ reviews: ReviewListResult | null; page: number }> {
  const first = await getSellerReviews(id, requestedPage, REVIEWS_PER_PAGE);
  if (!first) return { reviews: null, page: requestedPage };

  const totalPages = first.pagination.totalPages;
  if (totalPages === 0 && requestedPage > 1) {
    const clamped = await getSellerReviews(id, 1, REVIEWS_PER_PAGE);
    return { reviews: clamped ?? first, page: 1 };
  }
  if (totalPages > 0 && requestedPage > totalPages) {
    const clamped = await getSellerReviews(id, totalPages, REVIEWS_PER_PAGE);
    return { reviews: clamped ?? first, page: totalPages };
  }
  return { reviews: first, page: requestedPage };
}

export default async function SellerShopPage({ params, searchParams }: SellerPageProps) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const requestedPage = parsePage(query.page);

  const result = await getSellerProfile(id);
  if (result.kind === "not-found") notFound();
  if (result.kind === "error") return <SellerUnavailable />;

  const { seller } = result;
  const [reviewsResult, listings] = await Promise.all([
    loadSellerReviews(seller.id, requestedPage),
    getSellerListings(seller.id, SHOP_LISTINGS_LIMIT),
  ]);
  const { reviews, page } = reviewsResult;
  const displayName = shopName(seller);
  const memberSince = seller.memberSince ? formatListingDate(seller.memberSince) : "";
  const ratingCount = reviews?.summary.count ?? seller.rating.count;
  const pagination = reviews?.pagination ?? null;
  const totalPages = pagination?.totalPages ?? 0;

  return (
    <>
      <SiteHeader />

      <main id="main-content" className="flex-1 bg-brand-cream">
        <div className="relative overflow-hidden">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(var(--brand-border)_1.4px,transparent_1.4px)] [background-size:26px_26px] opacity-60 [mask-image:linear-gradient(to_bottom,black,transparent_88%)]"
          />

          <div className="container-page relative pb-16 pt-5 sm:pt-7 lg:pb-24">
            {/* Breadcrumb */}
            <nav aria-label="Breadcrumb">
              <ol className="flex flex-wrap items-center gap-1 text-[13px] text-brand-muted">
                <li>
                  <Link
                    href="/"
                    className="inline-flex items-center gap-1.5 rounded-full px-1.5 py-1 transition-colors hover:text-brand-plum focus-visible:outline-2 focus-visible:outline-brand-violet"
                  >
                    <Home className="size-3.5" aria-hidden />
                    Home
                  </Link>
                </li>
                <li aria-hidden>
                  <ChevronRight className="size-3.5" />
                </li>
                <li>
                  <Link
                    href="/listings"
                    className="rounded-full px-1.5 py-1 transition-colors hover:text-brand-plum focus-visible:outline-2 focus-visible:outline-brand-violet"
                  >
                    Listings
                  </Link>
                </li>
                <li aria-hidden>
                  <ChevronRight className="size-3.5" />
                </li>
                <li aria-current="page" className="min-w-0">
                  <span className="line-clamp-1 max-w-[46vw] px-1.5 py-1 font-medium text-brand-plum sm:max-w-xs">
                    {displayName}
                  </span>
                </li>
              </ol>
            </nav>

            {/* Shop header */}
            <Reveal className="mt-5">
              <section
                aria-labelledby="shop-heading"
                className="rounded-[1.9rem] border border-brand-border bg-brand-surface p-6 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_30px_60px_-40px_rgba(36,19,47,0.45)] sm:p-8"
              >
                <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-10">
                  <div className="min-w-0">
                    <span className="eyebrow">
                      <Store className="size-3.5" aria-hidden />
                      Verified shop
                    </span>

                    <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-center">
                      <Avatar className="size-[72px] shrink-0 border border-brand-border sm:size-20">
                        {seller.profileImage ? (
                          <AvatarImage src={seller.profileImage} alt="" />
                        ) : null}
                        <AvatarFallback className="bg-brand-plum font-display text-xl font-semibold text-brand-cream">
                          {getInitials(seller.name)}
                        </AvatarFallback>
                      </Avatar>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h1
                            id="shop-heading"
                            className="font-display text-[1.9rem] font-bold leading-[1.08] tracking-[-0.035em] text-brand-plum sm:text-[2.3rem]"
                          >
                            {displayName}
                          </h1>
                          {seller.verified ? (
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-brand-lime/70 px-2.5 py-1 text-[11px] font-semibold text-brand-plum">
                              <BadgeCheck className="size-3.5" aria-hidden />
                              Verified seller
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-1.5 text-sm text-brand-muted">
                          {seller.businessName ? `Run by ${seller.name}` : "Community seller"}
                        </p>
                      </div>
                    </div>

                    {seller.businessDescription ? (
                      <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-brand-plum/85">
                        {seller.businessDescription}
                      </p>
                    ) : (
                      <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-brand-muted">
                        This seller hasn&apos;t written a shop description yet. Every listing is
                        checked by Bechedaw moderators before it goes live.
                      </p>
                    )}

                    <ul className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-brand-muted">
                      {memberSince ? (
                        <li className="inline-flex items-center gap-1.5">
                          <CalendarDays className="size-4 text-brand-violet" aria-hidden />
                          Member since {memberSince}
                        </li>
                      ) : null}
                      <li className="inline-flex items-center gap-1.5">
                        <Package className="size-4 text-brand-violet" aria-hidden />
                        {pluralize(seller.listingCount, "live listing")}
                      </li>
                      <li className="inline-flex items-center gap-1.5">
                        <Star className="size-4 text-brand-violet" aria-hidden />
                        {ratingCount > 0
                          ? `${pluralize(ratingCount, "verified review")}`
                          : "No reviews yet"}
                      </li>
                    </ul>

                    <div className="mt-7 flex flex-wrap items-center gap-3">
                      <Button
                        asChild
                        className="group h-11 rounded-full bg-brand-plum px-5 text-sm font-semibold text-brand-cream hover:bg-brand-plum/90"
                      >
                        <a href="#listings">
                          Browse live listings
                          <ArrowRight
                            className="size-4 transition-transform duration-300 group-hover:translate-x-0.5"
                            aria-hidden
                          />
                        </a>
                      </Button>
                      <Button
                        asChild
                        variant="outline"
                        className="h-11 rounded-full border-brand-border bg-brand-surface px-5 text-sm font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-cream hover:text-brand-plum"
                      >
                        <a href="#reviews">
                          <Star className="size-4" aria-hidden />
                          Read reviews
                        </a>
                      </Button>
                    </div>
                  </div>

                  <RatingSummaryPanel summary={seller.rating} title="Shop rating" />
                </div>
              </section>
            </Reveal>

            {/* Live listings */}
            <section
              id="listings"
              aria-labelledby="shop-listings-heading"
              className="mt-16 scroll-mt-24 sm:mt-20"
            >
              <Reveal className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <span className="eyebrow">
                    <Package className="size-3.5" aria-hidden />
                    Shop shelf
                  </span>
                  <h2
                    id="shop-listings-heading"
                    className="mt-4 font-display text-2xl font-bold leading-[1.08] tracking-[-0.03em] text-brand-plum sm:text-[1.9rem]"
                  >
                    Live listings
                  </h2>
                </div>
                {seller.listingCount > 0 ? (
                  <p className="text-sm text-brand-muted">
                    {pluralize(seller.listingCount, "item")} approved and available now
                  </p>
                ) : null}
              </Reveal>

              <div className="mt-8">
                {listings.length > 0 ? (
                  <>
                    <ListingGrid
                      listings={listings.map(toCardData)}
                      eagerCount={2}
                      className="lg:grid-cols-3"
                    />
                    {seller.listingCount > listings.length ? (
                      <p className="mt-6 text-sm text-brand-muted">
                        Showing the newest {formatCount(listings.length)} of{" "}
                        {pluralize(seller.listingCount, "live listing")}.
                      </p>
                    ) : null}
                  </>
                ) : (
                  <div className="flex flex-col items-start gap-3 rounded-[1.4rem] border border-dashed border-brand-border bg-brand-surface/70 p-5 sm:flex-row sm:items-start sm:gap-4 sm:p-6">
                    <span
                      className="grid size-10 shrink-0 place-items-center rounded-2xl bg-brand-cream text-brand-violet"
                      aria-hidden
                    >
                      <Package className="size-4" />
                    </span>
                    <div>
                      <h3 className="font-display text-lg font-semibold tracking-[-0.02em] text-brand-plum">
                        Nothing on the shelf right now
                      </h3>
                      <p className="mt-1 max-w-2xl text-sm leading-relaxed text-brand-muted">
                        {displayName} doesn&apos;t have any live listings at the moment. Check back
                        soon, or{" "}
                        <Link
                          href="/listings"
                          className="font-semibold text-brand-violet underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
                        >
                          browse all listings
                        </Link>{" "}
                        in the meantime.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* Reviews */}
            <section
              id="reviews"
              aria-labelledby="shop-reviews-heading"
              className="mt-16 scroll-mt-24 sm:mt-20"
            >
              <Reveal className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <span className="eyebrow">
                    <ShieldCheck className="size-3.5" aria-hidden />
                    Verified reviews
                  </span>
                  <h2
                    id="shop-reviews-heading"
                    className="mt-4 font-display text-2xl font-bold leading-[1.08] tracking-[-0.03em] text-brand-plum sm:text-[1.9rem]"
                  >
                    What buyers say about {displayName}
                  </h2>
                </div>
                {reviews && reviews.summary.count > 0 ? (
                  <p className="text-sm text-brand-muted">
                    From buyers whose paid orders were marked delivered
                  </p>
                ) : null}
              </Reveal>

              <div className="mt-8 max-w-4xl">
                {!reviews ? (
                  <ReviewsEmptyNote
                    title="Reviews are taking a moment"
                    text="We couldn't load this shop's reviews just now. Refresh the page to try again."
                  />
                ) : reviews.summary.count === 0 || reviews.reviews.length === 0 ? (
                  <ReviewsEmptyNote
                    title="No reviews yet"
                    text={`${displayName} hasn't received any verified reviews yet. Reviews can only be left by buyers whose paid orders were marked delivered.`}
                  />
                ) : (
                  <>
                    <ul aria-label={`Reviews for ${displayName}`} className="space-y-3.5">
                      {reviews.reviews.map((review) => (
                        <li key={review.id}>
                          <ReviewCard review={review} showListing />
                        </li>
                      ))}
                    </ul>

                    {totalPages > 1 ? (
                      <nav
                        aria-label="Review pages"
                        className="mt-7 flex flex-wrap items-center justify-between gap-3"
                      >
                        {page > 1 ? (
                          <Button
                            asChild
                            variant="outline"
                            className="h-11 rounded-full border-brand-border bg-brand-surface px-5 text-sm font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-cream hover:text-brand-plum"
                          >
                            <Link href={`/sellers/${seller.id}?page=${page - 1}#reviews`}>
                              <ChevronLeft className="size-4" aria-hidden />
                              Newer reviews
                            </Link>
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            variant="outline"
                            disabled
                            className="h-11 rounded-full border-brand-border bg-brand-surface px-5 text-sm font-semibold text-brand-plum disabled:opacity-45"
                          >
                            <ChevronLeft className="size-4" aria-hidden />
                            Newer reviews
                          </Button>
                        )}

                        <p
                          className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-brand-muted"
                          aria-live="polite"
                        >
                          Page {page} of {totalPages}
                        </p>

                        {page < totalPages ? (
                          <Button
                            asChild
                            variant="outline"
                            className="h-11 rounded-full border-brand-border bg-brand-surface px-5 text-sm font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-cream hover:text-brand-plum"
                          >
                            <Link href={`/sellers/${seller.id}?page=${page + 1}#reviews`}>
                              Older reviews
                              <ChevronRight className="size-4" aria-hidden />
                            </Link>
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            variant="outline"
                            disabled
                            className="h-11 rounded-full border-brand-border bg-brand-surface px-5 text-sm font-semibold text-brand-plum disabled:opacity-45"
                          >
                            Older reviews
                            <ChevronRight className="size-4" aria-hidden />
                          </Button>
                        )}
                      </nav>
                    ) : null}
                  </>
                )}
              </div>
            </section>
          </div>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}

function SellerUnavailable() {
  return (
    <>
      <SiteHeader />
      <main id="main-content" className="flex flex-1 items-center bg-brand-cream">
        <div className="container-page py-20 sm:py-28">
          <div className="mx-auto max-w-2xl rounded-[1.9rem] border border-brand-border bg-brand-surface p-7 text-center shadow-[0_1px_2px_rgba(36,19,47,0.04),0_30px_60px_-40px_rgba(36,19,47,0.45)] sm:p-12">
            <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-brand-cream text-brand-violet">
              <TriangleAlert className="size-6" aria-hidden />
            </span>
            <h1 className="mt-6 font-display text-3xl font-bold leading-[1.06] tracking-[-0.035em] text-brand-plum sm:text-[2.4rem]">
              This shop is taking a moment
            </h1>
            <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-brand-muted">
              We couldn&apos;t load the shop profile just now. Check your connection and try again
              &mdash; the seller may still have live listings.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Button
                asChild
                className="h-11 rounded-full bg-brand-plum px-5 text-sm font-semibold text-brand-cream hover:bg-brand-plum/90"
              >
                <Link href="/listings">
                  <RefreshCw className="size-4" aria-hidden />
                  Browse listings
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                className="h-11 rounded-full border-brand-border bg-brand-surface px-5 text-sm font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-surface hover:text-brand-plum"
              >
                <Link href="/">
                  <Home className="size-4" aria-hidden />
                  Back to home
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
