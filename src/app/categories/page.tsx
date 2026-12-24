import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight, ArrowUpRight, ImageOff, RefreshCw, Search, TriangleAlert,
} from "lucide-react";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Reveal } from "@/components/motion/reveal";
import { Button } from "@/components/ui/button";
import { getCategories } from "@/lib/api-server";
import { pluralize } from "@/lib/format";

export const metadata: Metadata = {
  title: "Categories",
  description:
    "Explore Bechedaw.com categories — electronics, furniture, vehicles, books, fashion, home appliances, sports and musical instruments.",
};

export default async function CategoriesPage() {
  const categories = await getCategories();

  return (
    <>
      <SiteHeader />

      <main id="main-content" className="flex-1 bg-brand-cream">
        <div className="relative overflow-hidden">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-[380px] bg-[radial-gradient(var(--brand-border)_1.4px,transparent_1.4px)] [background-size:26px_26px] opacity-70 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]"
          />

          <div className="container-page relative pb-20 pt-7 sm:pb-24 sm:pt-9">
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
                  <span className="px-0.5">/</span>
                </li>
                <li aria-current="page" className="px-1 font-medium text-brand-plum">
                  Categories
                </li>
              </ol>
            </nav>

            <header className="mt-6 max-w-2xl">
              <span className="eyebrow">
                <Search className="size-3.5" aria-hidden />
                Explore by category
              </span>
              <h1 className="mt-5 font-display text-[2.15rem] font-bold leading-[1.04] tracking-[-0.04em] text-brand-plum sm:text-5xl">
                Browse by category
              </h1>
              <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-brand-muted sm:text-base">
                Pick a shelf and start exploring — every listing inside has been checked
                by an admin before going live.
              </p>
            </header>

            <div className="mt-10 sm:mt-12">
              {categories === null ? (
                <CategoryStatePanel
                  icon={TriangleAlert}
                  title="Categories are taking a moment"
                  text="We couldn't reach the marketplace just now. Check your connection and try again."
                >
                  <Button
                    asChild
                    className="h-11 rounded-full bg-brand-plum px-5 text-sm font-semibold text-brand-cream hover:bg-brand-plum/90"
                  >
                    <Link href="/categories">
                      <RefreshCw className="size-4" aria-hidden />
                      Try again
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    className="h-11 rounded-full border-brand-border bg-brand-surface px-5 text-sm font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-surface hover:text-brand-plum"
                  >
                    <Link href="/listings">Browse all listings</Link>
                  </Button>
                </CategoryStatePanel>
              ) : categories.length === 0 ? (
                <CategoryStatePanel
                  icon={ImageOff}
                  title="No categories just yet"
                  text="The marketplace is being set up. In the meantime, you can browse every listing."
                >
                  <Button
                    asChild
                    className="h-11 rounded-full bg-brand-plum px-5 text-sm font-semibold text-brand-cream hover:bg-brand-plum/90"
                  >
                    <Link href="/listings">
                      Browse listings
                      <ArrowRight className="size-4" aria-hidden />
                    </Link>
                  </Button>
                </CategoryStatePanel>
              ) : (
                <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
                  {categories.map((category, index) => (
                    <li key={category.id}>
                      <Reveal delay={index * 0.05} className="h-full">
                        <Link
                          href={`/listings?category=${category.slug}`}
                          className="group flex h-full flex-col overflow-hidden rounded-[1.6rem] border border-brand-border bg-brand-surface p-2.5 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_18px_40px_-30px_rgba(36,19,47,0.35)] transition-[border-color,box-shadow] duration-300 hover:border-brand-violet/35 hover:shadow-[0_2px_4px_rgba(36,19,47,0.05),0_34px_64px_-32px_rgba(112,69,163,0.5)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-violet"
                        >
                          <div className="relative aspect-[16/10] overflow-hidden rounded-[1.2rem] bg-[#efeaf2]">
                            {category.image ? (
                              <Image
                                src={category.image}
                                alt=""
                                fill
                                sizes="(min-width: 1024px) 370px, (min-width: 640px) 46vw, 92vw"
                                loading={index < 3 ? "eager" : "lazy"}
                                className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                              />
                            ) : (
                              <div className="grid size-full place-items-center text-brand-muted">
                                <ImageOff className="size-8" aria-hidden />
                              </div>
                            )}
                            <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-brand-cream/95 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-plum shadow-[0_4px_12px_-6px_rgba(36,19,47,0.45)] backdrop-blur">
                              <span className="size-1.5 rounded-full bg-brand-lime" aria-hidden />
                              {category.listingCount > 0
                                ? pluralize(category.listingCount, "listing")
                                : "Coming soon"}
                            </span>
                          </div>

                          <div className="flex flex-1 flex-col px-3 pb-3 pt-4">
                            <div className="flex items-start justify-between gap-3">
                              <h2 className="font-display text-xl font-semibold leading-tight tracking-[-0.02em] text-brand-plum transition-colors duration-200 group-hover:text-brand-violet">
                                {category.name}
                              </h2>
                              <span
                                className="grid size-9 shrink-0 place-items-center rounded-full border border-brand-border bg-brand-cream text-brand-plum transition-colors duration-300 group-hover:border-brand-plum group-hover:bg-brand-plum group-hover:text-brand-lime"
                                aria-hidden
                              >
                                <ArrowUpRight className="size-4" />
                              </span>
                            </div>
                            {category.description && (
                              <p className="mt-2 text-sm leading-relaxed text-brand-muted">
                                {category.description}
                              </p>
                            )}
                          </div>
                        </Link>
                      </Reveal>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}

function CategoryStatePanel({
  icon: Icon,
  title,
  text,
  children,
}: {
  icon: typeof TriangleAlert;
  title: string;
  text: string;
  children: React.ReactNode;
}) {
  return (
    <div className="relative overflow-hidden rounded-[1.8rem] border border-brand-border bg-brand-surface p-6 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_24px_56px_-36px_rgba(36,19,47,0.4)] sm:p-9">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-12 -top-16 size-44 rounded-full border-[22px] border-brand-lime/35"
      />
      <div className="relative flex flex-col gap-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <span
            className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-cream text-brand-violet"
            aria-hidden
          >
            <Icon className="size-5" />
          </span>
          <div className="max-w-xl">
            <h2 className="font-display text-xl font-semibold tracking-[-0.02em] text-brand-plum sm:text-2xl">
              {title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-brand-muted sm:text-[0.95rem]">
              {text}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">{children}</div>
      </div>
    </div>
  );
}
