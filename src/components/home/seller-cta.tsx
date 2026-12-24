import Link from "next/link";
import { ArrowRight, Check, Store } from "lucide-react";
import { Reveal } from "@/components/motion/reveal";
import { Button } from "@/components/ui/button";

const PERKS = [
  {
    title: "Free seller application",
    description:
      "Create your account, choose the seller role and tell us a little about what you sell.",
  },
  {
    title: "Admin-reviewed before you list",
    description:
      "Our team checks every application, so buyers trust the sellers they find here.",
  },
  {
    title: "Reach neighbours already looking",
    description:
      "Your listings appear in search and category browsing for local buyers shopping nearby.",
  },
] as const;

export function SellerCta() {
  return (
    <section
      id="sell"
      aria-labelledby="seller-cta-heading"
      className="scroll-mt-20 bg-brand-cream pb-20 pt-4 sm:pb-24 lg:pb-28"
    >
      <div className="container-page">
        <Reveal>
          <div className="relative overflow-hidden rounded-[2rem] bg-brand-lime px-6 py-10 text-brand-plum sm:rounded-[2.5rem] sm:px-10 sm:py-14 lg:px-16 lg:py-16">
            {/* Decorative shapes — solid brand colors only */}
            <div
              aria-hidden
              className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full border-[36px] border-brand-plum/[0.07]"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute -bottom-24 right-24 hidden size-52 rounded-full bg-brand-cream/40 lg:block"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute bottom-8 left-[46%] hidden size-20 rounded-[1.5rem] bg-[radial-gradient(var(--brand-plum)_1.7px,transparent_1.7px)] [background-size:12px_12px] opacity-20 xl:block"
            />

            <div className="relative grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-14">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full border border-brand-plum/15 bg-brand-cream/45 px-3.5 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-brand-plum">
                  <Store className="size-3.5" aria-hidden />
                  For sellers
                </span>

                <h2
                  id="seller-cta-heading"
                  className="mt-6 max-w-xl font-display text-3xl font-bold leading-[1.02] tracking-[-0.04em] sm:text-4xl lg:text-[3.1rem]"
                >
                  Got something gathering dust? Give it a second life.
                </h2>
                <p className="mt-4 max-w-xl text-base leading-relaxed text-brand-plum/80 sm:text-[1.05rem]">
                  Apply for a verified seller account and put your pre-loved items in
                  front of neighbours who are already looking. Every listing is reviewed
                  by our team before it goes live.
                </p>

                <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <Button
                    asChild
                    className="group h-12 rounded-full bg-brand-plum pl-6 pr-1.5 text-[0.95rem] font-semibold text-brand-cream shadow-[0_18px_34px_-20px_rgba(36,19,47,0.8)] hover:bg-brand-plum/95 active:scale-[0.98]"
                  >
                    <Link href="/register">
                      Become a seller
                      <span
                        className="ml-2 grid size-9 place-items-center rounded-full bg-brand-lime text-brand-plum transition-transform duration-300 group-hover:translate-x-0.5"
                        aria-hidden
                      >
                        <ArrowRight className="size-4" />
                      </span>
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    className="h-12 rounded-full border-brand-plum/20 bg-transparent px-6 text-[0.95rem] font-semibold text-brand-plum hover:border-brand-plum/40 hover:bg-brand-plum/5 hover:text-brand-plum active:scale-[0.98]"
                  >
                    <Link href="/listings">Explore listings</Link>
                  </Button>
                </div>
              </div>

              <ul className="flex flex-col gap-4 rounded-[1.6rem] border border-brand-plum/10 bg-brand-cream/80 p-5 shadow-[0_28px_56px_-40px_rgba(36,19,47,0.6)] backdrop-blur-sm sm:p-6">
                {PERKS.map((perk) => (
                  <li key={perk.title} className="flex items-start gap-3.5">
                    <span
                      className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-brand-plum text-brand-lime"
                      aria-hidden
                    >
                      <Check className="size-3.5" strokeWidth={3} />
                    </span>
                    <div>
                      <p className="font-display text-[0.98rem] font-semibold tracking-[-0.01em] text-brand-plum">
                        {perk.title}
                      </p>
                      <p className="mt-0.5 text-sm leading-relaxed text-brand-muted">
                        {perk.description}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
