import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, MessageSquareQuote, Package } from "lucide-react";
import { Reveal } from "@/components/motion/reveal";
import { StarRating } from "@/components/reviews/star-rating";
import { getTestimonials } from "@/lib/api-server";

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "B";
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

/**
 * Homepage testimonials, populated from real 4-5 star reviews written by
 * buyers after delivered orders. Renders nothing until the marketplace has
 * reviews to show, so there is never placeholder social proof.
 */
export async function Testimonials() {
  const reviews = await getTestimonials(3);
  if (reviews.length === 0) return null;

  return (
    <section
      id="testimonials"
      aria-labelledby="testimonials-heading"
      className="scroll-mt-20 border-y border-brand-border/70 bg-brand-surface py-20 sm:py-24 lg:py-28"
    >
      <div className="container-page">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
          <Reveal className="max-w-2xl">
            <span className="eyebrow">
              <MessageSquareQuote className="size-3.5" aria-hidden />
              Community reviews
            </span>
            <h2
              id="testimonials-heading"
              className="mt-5 font-display text-3xl font-bold leading-[1.05] tracking-[-0.035em] text-brand-plum sm:text-4xl lg:text-[2.9rem]"
            >
              Real buyers. Real handovers.
            </h2>
          </Reveal>
          <Reveal delay={0.1} className="max-w-md lg:pb-1">
            <p className="text-base leading-relaxed text-brand-muted">
              Every review below comes from a buyer who paid through Bechedaw and received
              their order — never invented, never bought.
            </p>
          </Reveal>
        </div>

        <ul
          aria-label="Buyer testimonials"
          className="mt-10 grid gap-4 sm:mt-12 sm:gap-5 lg:grid-cols-3"
        >
          {reviews.map((review, index) => (
            <li key={review.id} className="h-full">
              <Reveal delay={0.06 + index * 0.06} className="h-full">
                <figure className="flex h-full flex-col rounded-[1.8rem] border border-brand-border bg-brand-cream/60 p-6 shadow-[0_1px_2px_rgba(36,19,47,0.03),0_22px_50px_-40px_rgba(36,19,47,0.4)] sm:p-7">
                  <div className="flex items-center justify-between gap-3">
                    <StarRating
                      value={review.rating}
                      size="md"
                      label={`${review.reviewer.name} rated ${review.rating} out of 5 stars`}
                    />
                    <span className="inline-flex items-center gap-1 rounded-full bg-brand-lime/60 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-brand-plum">
                      <BadgeCheck className="size-3" aria-hidden />
                      Verified purchase
                    </span>
                  </div>

                  <blockquote className="mt-5 flex-1">
                    <p className="break-words text-[0.97rem] leading-relaxed text-brand-plum">
                      &ldquo;{review.comment}&rdquo;
                    </p>
                  </blockquote>

                  <figcaption className="mt-6 flex items-center gap-3 border-t border-brand-border pt-5">
                    <span
                      className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-brand-violet/10 font-display text-xs font-semibold text-brand-violet"
                      aria-hidden
                    >
                      {review.reviewer.image ? (
                        <Image
                          src={review.reviewer.image}
                          alt=""
                          width={40}
                          height={40}
                          unoptimized
                          className="size-full object-cover"
                        />
                      ) : (
                        initialsOf(review.reviewer.name)
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-brand-plum">
                        {review.reviewer.name}
                      </span>
                      {review.listing?.title ? (
                        <span className="mt-0.5 flex items-center gap-1.5 text-xs text-brand-muted">
                          <Package className="size-3.5 shrink-0 text-brand-violet" aria-hidden />
                          <span className="truncate">Bought {review.listing.title}</span>
                        </span>
                      ) : null}
                    </span>
                  </figcaption>
                </figure>
              </Reveal>
            </li>
          ))}
        </ul>

        <div className="mt-8 flex justify-center">
          <Link
            href="/listings"
            className="group inline-flex items-center gap-2 rounded-full border border-brand-border bg-brand-surface px-5 py-2.5 text-sm font-semibold text-brand-plum transition-colors duration-200 hover:border-brand-plum/25 hover:bg-brand-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
          >
            Shop verified listings
            <ArrowRight
              className="size-4 transition-transform duration-300 group-hover:translate-x-0.5"
              aria-hidden
            />
          </Link>
        </div>
      </div>
    </section>
  );
}
