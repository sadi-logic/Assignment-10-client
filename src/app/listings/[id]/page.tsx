import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  BadgeCheck,
  ChevronRight,
  Clock,
  Eye,
  Home,
  MapPin,
  PackageSearch,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
} from "lucide-react";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Reveal } from "@/components/motion/reveal";
import { BuyNowButton } from "@/components/listings/buy-now-button";
import { ListingGallery } from "@/components/listings/listing-gallery";
import { ListingGrid } from "@/components/listings/listing-grid";
import { ListingReviews } from "@/components/reviews/listing-reviews";
import { StarRating } from "@/components/reviews/star-rating";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { getListing, getListingReviews, getRelatedListings } from "@/lib/api-server";
import { conditionMeta, toCardData } from "@/lib/api";
import {
  formatCount,
  formatListingDate,
  formatPrice,
  listedAgo,
  pluralize,
} from "@/lib/format";

interface ListingPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: ListingPageProps): Promise<Metadata> {
  const { id } = await params;
  const result = await getListing(id);

  if (result.kind === "not-found") {
    return { title: "Listing not found" };
  }
  if (result.kind === "error") {
    return { title: "Listing unavailable" };
  }

  const { listing } = result;
  const description =
    listing.description.length > 155
      ? `${listing.description.slice(0, 152).trimEnd()}…`
      : listing.description;

  return {
    title: listing.title,
    description,
    openGraph: {
      title: listing.title,
      description,
      images: listing.images[0] ? [listing.images[0]] : undefined,
    },
  };
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "S";
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export default async function ListingDetailPage({ params }: ListingPageProps) {
  const { id } = await params;
  const result = await getListing(id);

  if (result.kind === "not-found") notFound();
  if (result.kind === "error") return <ListingUnavailable />;

  const { listing } = result;
  const [related, reviews] = await Promise.all([
    listing.category?.slug
      ? getRelatedListings(listing.category.slug, listing.id, 4)
      : Promise.resolve([]),
    getListingReviews(listing.id, 6),
  ]);

  const meta = conditionMeta(listing.condition);
  const ago = listedAgo(listing.createdAt);
  const listedDate = formatListingDate(listing.createdAt);
  const rating = reviews?.summary ?? null;
  const sellerRating = reviews?.sellerRating ?? null;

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
                {listing.category && (
                  <>
                    <li aria-hidden>
                      <ChevronRight className="size-3.5" />
                    </li>
                    <li>
                      <Link
                        href={`/listings?category=${listing.category.slug}`}
                        className="rounded-full px-1.5 py-1 transition-colors hover:text-brand-plum focus-visible:outline-2 focus-visible:outline-brand-violet"
                      >
                        {listing.category.name}
                      </Link>
                    </li>
                  </>
                )}
                <li aria-hidden>
                  <ChevronRight className="size-3.5" />
                </li>
                <li aria-current="page" className="min-w-0">
                  <span className="line-clamp-1 max-w-[46vw] px-1.5 py-1 font-medium text-brand-plum sm:max-w-xs">
                    {listing.title}
                  </span>
                </li>
              </ol>
            </nav>

            <div className="mt-5 grid grid-cols-1 gap-x-10 lg:grid-cols-[minmax(0,1fr)_390px] xl:gap-x-14">
              {/* Title + meta */}
              <header className="lg:col-start-1 lg:row-start-1">
                <div className="flex flex-wrap items-center gap-2">
                  {listing.category && (
                    <Link
                      href={`/listings?category=${listing.category.slug}`}
                      className="eyebrow transition-colors hover:border-brand-violet/50"
                    >
                      {listing.category.name}
                    </Link>
                  )}
                  {meta.label && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-border bg-brand-surface px-3 py-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-brand-plum">
                      <span className={meta.dot + " size-1.5 rounded-full"} aria-hidden />
                      {meta.label}
                    </span>
                  )}
                  {listing.isFeatured && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-lime px-3 py-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-brand-plum">
                      <Sparkles className="size-3" aria-hidden />
                      Featured
                    </span>
                  )}
                </div>

                <h1 className="mt-4 font-display text-[2rem] font-bold leading-[1.08] tracking-[-0.035em] text-brand-plum sm:text-[2.5rem] lg:text-[2.65rem]">
                  {listing.title}
                </h1>

                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-brand-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="size-4 text-brand-violet" aria-hidden />
                    {listing.location}
                  </span>
                  {ago && (
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="size-4 text-brand-violet" aria-hidden />
                      {ago}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5">
                    <Eye className="size-4 text-brand-violet" aria-hidden />
                    {pluralize(listing.views, "view")}
                  </span>
                  {rating && rating.count > 0 ? (
                    <a
                      href="#reviews"
                      aria-label={`Rated ${rating.average.toFixed(1)} out of 5 from ${pluralize(rating.count, "review")} - jump to reviews`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-brand-border bg-brand-surface px-2.5 py-1 text-xs font-semibold text-brand-plum transition-colors hover:border-brand-violet/40 hover:bg-brand-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
                    >
                      <StarRating
                        value={rating.average}
                        size="sm"
                        label={`Rated ${rating.average.toFixed(1)} out of 5 stars`}
                      />
                      {rating.average.toFixed(1)}
                      <span className="font-normal text-brand-muted">
                        ({formatCount(rating.count)})
                      </span>
                    </a>
                  ) : null}
                </div>
              </header>

              {/* Gallery */}
              <div className="mt-6 lg:col-start-1 lg:row-start-2">
                <ListingGallery
                  images={listing.images}
                  title={listing.title}
                  conditionLabel={meta.label || undefined}
                  conditionDot={meta.dot}
                />
              </div>

              {/* Purchase card */}
              <aside className="mt-8 lg:sticky lg:top-24 lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:mt-0 lg:self-start">
                <div className="overflow-hidden rounded-[1.75rem] border border-brand-border bg-brand-surface shadow-[0_1px_2px_rgba(36,19,47,0.04),0_30px_60px_-38px_rgba(36,19,47,0.5)]">
                  <div className="p-6">
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-violet">
                      Price
                    </p>
                    <p className="mt-1.5 font-display text-[2.3rem] font-bold leading-none tracking-[-0.035em] text-brand-plum">
                      {formatPrice(listing.price)}
                    </p>

                    <div className="mt-5">
                      <BuyNowButton
                        listingId={listing.id}
                        title={listing.title}
                        price={listing.price}
                        image={listing.images[0] ?? ""}
                        sellerId={listing.seller?.id ?? ""}
                      />
                    </div>

                    {listing.seller && (
                      <div className="mt-6 border-t border-brand-border pt-5">
                        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
                          Sold by
                        </p>
                        <div className="mt-3 flex items-center gap-3">
                          <Avatar className="size-11 border border-brand-border">
                            {listing.seller.image ? (
                              <AvatarImage src={listing.seller.image} alt="" />
                            ) : null}
                            <AvatarFallback className="bg-brand-plum text-xs font-semibold text-brand-cream">
                              {getInitials(listing.seller.name)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-display text-[15px] font-semibold tracking-[-0.01em] text-brand-plum">
                              {listing.seller.name}
                            </p>
                            <p className="truncate text-xs text-brand-muted">
                              {listing.seller.businessName || "Community seller"}
                            </p>
                          </div>
                          {listing.seller.verified && (
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-brand-lime/70 px-2.5 py-1 text-[11px] font-semibold text-brand-plum">
                              <BadgeCheck className="size-3.5" aria-hidden />
                              Verified
                            </span>
                          )}
                        </div>

                        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                          {sellerRating && sellerRating.count > 0 ? (
                            <span className="inline-flex items-center gap-1.5 text-xs text-brand-muted">
                              <StarRating
                                value={sellerRating.average}
                                size="sm"
                                label={`Shop rated ${sellerRating.average.toFixed(1)} out of 5 from ${pluralize(sellerRating.count, "review")}`}
                              />
                              <span className="font-semibold text-brand-plum">
                                {sellerRating.average.toFixed(1)}
                              </span>
                              <span>({formatCount(sellerRating.count)})</span>
                            </span>
                          ) : (
                            <span className="text-xs text-brand-muted">
                              New shop &middot; no reviews yet
                            </span>
                          )}
                          {listing.seller.id ? (
                            <Link
                              href={`/sellers/${listing.seller.id}`}
                              className="inline-flex items-center gap-1 rounded-full text-xs font-semibold text-brand-violet underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
                            >
                              View shop &amp; reviews
                              <ArrowRight className="size-3.5" aria-hidden />
                            </Link>
                          ) : null}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="border-t border-brand-border bg-brand-cream/70 px-6 py-4">
                    <ul className="space-y-2.5 text-[13px] leading-snug text-brand-muted">
                      <li className="flex items-start gap-2.5">
                        <ShieldCheck
                          className="mt-0.5 size-4 shrink-0 text-brand-violet"
                          aria-hidden
                        />
                        Reviewed and approved by Bechedaw moderators
                      </li>
                      <li className="flex items-start gap-2.5">
                        <BadgeCheck
                          className="mt-0.5 size-4 shrink-0 text-brand-violet"
                          aria-hidden
                        />
                        {listing.seller?.verified
                          ? "Sold by a verified seller"
                          : "Sold by a Bechedaw community member"}
                      </li>
                    </ul>
                  </div>
                </div>
              </aside>

              {/* Description + details */}
              <div className="mt-10 lg:col-start-1 lg:row-start-3">
                <section
                  aria-labelledby="description-heading"
                  className="surface-card p-6 sm:p-8"
                >
                  <h2
                    id="description-heading"
                    className="font-display text-xl font-semibold tracking-[-0.02em] text-brand-plum sm:text-2xl"
                  >
                    Description
                  </h2>
                  {listing.description ? (
                    <p className="mt-4 whitespace-pre-line text-[15px] leading-[1.8] text-brand-plum/85">
                      {listing.description}
                    </p>
                  ) : (
                    <p className="mt-4 text-[15px] leading-relaxed text-brand-muted">
                      The seller hasn&apos;t added a description for this listing yet.
                    </p>
                  )}

                  <Separator className="my-7 bg-brand-border" />

                  <h3 className="sr-only">Listing details</h3>
                  <dl className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3">
                    <DetailItem label="Category">
                      {listing.category ? (
                        <Link
                          href={`/listings?category=${listing.category.slug}`}
                          className="text-brand-violet underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
                        >
                          {listing.category.name}
                        </Link>
                      ) : (
                        "—"
                      )}
                    </DetailItem>
                    <DetailItem label="Condition">{meta.label || "—"}</DetailItem>
                    <DetailItem label="Location">{listing.location}</DetailItem>
                    <DetailItem label="Listed">{listedDate || "—"}</DetailItem>
                    <DetailItem label="Views">{formatCount(listing.views)}</DetailItem>
                    <DetailItem label="Listing ref">
                      <span className="font-mono text-[13px] tracking-wide">
                        #{listing.id.slice(-6).toUpperCase()}
                      </span>
                    </DetailItem>
                  </dl>
                </section>
              </div>
            </div>

            {/* Reviews */}
            <div className="mt-16 sm:mt-20">
              <ListingReviews listingId={listing.id} initial={reviews} />
            </div>

            {/* Related listings */}
            {related.length > 0 && listing.category && (
              <section aria-labelledby="related-heading" className="mt-16 sm:mt-20">
                <Reveal className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <span className="eyebrow">Keep browsing</span>
                    <h2
                      id="related-heading"
                      className="mt-4 font-display text-2xl font-bold leading-[1.08] tracking-[-0.03em] text-brand-plum sm:text-[1.9rem]"
                    >
                      More in {listing.category.name}
                    </h2>
                  </div>
                  <Button
                    asChild
                    variant="outline"
                    className="group h-11 w-fit shrink-0 rounded-full border-brand-border bg-brand-surface px-5 text-sm font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-surface hover:text-brand-plum"
                  >
                    <Link href={`/listings?category=${listing.category.slug}`}>
                      View all {listing.category.name}
                      <ArrowRight
                        className="size-4 transition-transform duration-300 group-hover:translate-x-0.5"
                        aria-hidden
                      />
                    </Link>
                  </Button>
                </Reveal>

                <div className="mt-8">
                  <ListingGrid
                    listings={related.map(toCardData)}
                    className="lg:grid-cols-4"
                  />
                </div>
              </section>
            )}
          </div>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}

function DetailItem({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
        {label}
      </dt>
      <dd className="mt-1.5 text-sm font-medium text-brand-plum">{children}</dd>
    </div>
  );
}

function ListingUnavailable() {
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
              This listing is taking a moment
            </h1>
            <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-brand-muted">
              We couldn&apos;t load the listing details just now. Check your connection and
              try again — the item may still be available.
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
                  <PackageSearch className="size-4" aria-hidden />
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
