import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CreditCard,
  ShieldCheck,
  Sparkles,
  Star,
  type LucideIcon,
} from "lucide-react";
import { Reveal } from "@/components/motion/reveal";

interface TrustTile {
  title: string;
  description: string;
  icon: LucideIcon;
}

const TRUST_TILES: TrustTile[] = [
  {
    title: "Moderated listings",
    description:
      "Every listing is checked for quality and accuracy before it goes live — what you see is what you get.",
    icon: ShieldCheck,
  },
  {
    title: "Secure payments",
    description:
      "Checkout runs through Stripe, so your card details never touch our servers.",
    icon: CreditCard,
  },
  {
    title: "Community reviews",
    description:
      "Honest ratings from buyers who completed a purchase help you shop with confidence.",
    icon: Star,
  },
];

export function WhyChoose() {
  return (
    <section
      id="why-bechedaw"
      aria-labelledby="why-choose-heading"
      className="section-padding scroll-mt-20 bg-brand-cream pt-4 sm:pt-6 lg:pt-8"
    >
      <div className="container-page">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
          <Reveal className="max-w-2xl">
            <span className="eyebrow">
              <ShieldCheck className="size-3.5" aria-hidden />
              Why Bechedaw
            </span>
            <h2
              id="why-choose-heading"
              className="mt-5 font-display text-3xl font-bold leading-[1.05] tracking-[-0.035em] text-brand-plum sm:text-4xl lg:text-[2.9rem]"
            >
              Built on trust, not just listings.
            </h2>
          </Reveal>
          <Reveal delay={0.1} className="max-w-md lg:pb-1">
            <p className="text-base leading-relaxed text-brand-muted">
              Every part of Bechedaw is designed to make buying second-hand feel as safe
              and simple as buying new.
            </p>
          </Reveal>
        </div>

        <div className="mt-10 grid gap-4 sm:mt-12 sm:gap-5 lg:grid-cols-12">
          {/* AI Shopping Assistant */}
          <Reveal className="lg:col-span-7">
            <article className="relative flex h-full flex-col overflow-hidden rounded-[1.8rem] bg-brand-lime p-7 text-brand-plum sm:p-9 lg:p-10">
              <div
                aria-hidden
                className="pointer-events-none absolute -right-16 -top-20 size-60 rounded-full border-[30px] border-brand-plum/[0.07]"
              />
              <div
                aria-hidden
                className="pointer-events-none absolute -bottom-10 right-8 hidden size-24 rotate-12 rounded-[1.8rem] bg-brand-cream/45 lg:block"
              />
              <Sparkles
                aria-hidden
                className="pointer-events-none absolute right-8 top-8 hidden size-16 rotate-6 text-brand-plum/15 sm:block"
              />

              <span className="relative inline-flex w-fit items-center gap-2 rounded-full border border-brand-plum/15 bg-brand-cream/45 px-3.5 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-brand-plum">
                <Sparkles className="size-3.5" aria-hidden />
                Gemini-powered
              </span>

              <h3 className="relative mt-6 max-w-xl font-display text-[1.7rem] font-bold leading-[1.08] tracking-[-0.03em] sm:text-3xl lg:text-[2.15rem]">
                An AI shopping assistant that speaks human.
              </h3>
              <p className="relative mt-4 max-w-xl text-[0.95rem] leading-relaxed text-brand-plum/80 sm:text-base">
                Describe what you need in plain language — our Gemini-powered assistant
                finds matching listings and answers questions so you can decide faster.
              </p>

              <Link
                href="/assistant"
                className="group relative mt-8 inline-flex w-fit items-center gap-2 rounded-full bg-brand-plum py-2 pl-5 pr-2 text-sm font-semibold text-brand-cream transition-colors duration-200 hover:bg-brand-plum/90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-plum"
              >
                Ask the assistant
                <span
                  className="grid size-8 place-items-center rounded-full bg-brand-lime text-brand-plum transition-transform duration-300 group-hover:translate-x-0.5"
                  aria-hidden
                >
                  <ArrowRight className="size-4" />
                </span>
              </Link>
            </article>
          </Reveal>

          {/* Verified Sellers */}
          <Reveal delay={0.08} className="lg:col-span-5">
            <article className="relative flex h-full flex-col overflow-hidden rounded-[1.8rem] bg-brand-plum p-7 text-brand-cream sm:p-9 lg:p-10">
              <div
                aria-hidden
                className="pointer-events-none absolute -bottom-16 -right-16 size-56 rounded-full border-[28px] border-brand-lime/10"
              />
              <div
                aria-hidden
                className="pointer-events-none absolute right-9 top-9 size-20 rounded-[1.6rem] bg-[radial-gradient(var(--brand-lime)_1.7px,transparent_1.7px)] [background-size:12px_12px] opacity-30"
              />

              <span
                className="relative grid size-12 place-items-center rounded-2xl bg-brand-lime text-brand-plum shadow-[0_14px_28px_-14px_rgba(200,241,105,0.7)]"
                aria-hidden
              >
                <BadgeCheck className="size-6" />
              </span>

              <h3 className="relative mt-8 font-display text-2xl font-semibold tracking-[-0.025em] text-brand-cream">
                Verified sellers only
              </h3>
              <p className="relative mt-3 text-[0.95rem] leading-relaxed text-brand-cream/70">
                Every seller is reviewed and approved by our admin team before their first
                listing goes live — so you always know who you&apos;re buying from.
              </p>
            </article>
          </Reveal>

          {/* Trust tiles */}
          {TRUST_TILES.map((tile, index) => {
            const Icon = tile.icon;
            return (
              <Reveal
                key={tile.title}
                delay={0.1 + index * 0.06}
                className="lg:col-span-4"
              >
                <article className="group flex h-full flex-col rounded-[1.8rem] border border-brand-border bg-brand-surface p-7 shadow-[0_1px_2px_rgba(36,19,47,0.03),0_22px_50px_-40px_rgba(36,19,47,0.4)] transition-[border-color,box-shadow] duration-300 hover:border-brand-violet/25 hover:shadow-[0_26px_56px_-36px_rgba(112,69,163,0.45)] sm:p-8">
                  <span
                    className="grid size-11 place-items-center rounded-2xl bg-brand-cream text-brand-plum transition-colors duration-300 group-hover:bg-brand-lime"
                    aria-hidden
                  >
                    <Icon className="size-5" />
                  </span>
                  <h3 className="mt-6 font-display text-xl font-semibold tracking-[-0.02em] text-brand-plum">
                    {tile.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-brand-muted">
                    {tile.description}
                  </p>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
