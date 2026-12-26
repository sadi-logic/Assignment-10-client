import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  HeartHandshake,
  Leaf,
  ShieldCheck,
  Store,
} from "lucide-react";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Reveal } from "@/components/motion/reveal";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Bechedaw.com is a community buy and sell marketplace in Bangladesh — verified sellers, admin-moderated listings and a second story for pre-loved things.",
};

const PRIMARY =
  "group h-12 rounded-full bg-brand-plum px-6 text-sm font-semibold text-brand-cream shadow-[0_18px_34px_-18px_rgba(36,19,47,0.75)] hover:bg-brand-plum/95";
const OUTLINE =
  "h-12 rounded-full border-brand-border bg-brand-surface px-6 text-sm font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-cream hover:text-brand-plum";

const VALUES = [
  {
    icon: BadgeCheck,
    title: "Verified sellers",
    text: "Every shop is reviewed by our admin team before it can list a single item. Buyers know who they're dealing with.",
  },
  {
    icon: ShieldCheck,
    title: "Moderated listings",
    text: "New and edited listings are checked by a human before going live — and again whenever a seller changes the details.",
  },
  {
    icon: Leaf,
    title: "Things kept in use",
    text: "Good electronics, furniture, books and fashion already exist. Passing them on keeps them out of landfill and money in the community.",
  },
] as const;

const ROADMAP = [
  {
    status: "Live now",
    tone: "live",
    title: "Browsing, seller onboarding & moderation",
    text: "Explore approved listings by category, price, condition and location. Apply for a verified shop and manage your items from a seller dashboard — with an admin review behind every step.",
  },
  {
    status: "Next release",
    tone: "next",
    title: "Secure checkout & order tracking",
    text: "Stripe-powered payments, buyer and seller order dashboards, and clear status updates from payment through pickup.",
  },
  {
    status: "In the works",
    tone: "soon",
    title: "AI shopping assistant & reviews",
    text: "Describe what you're looking for in plain language and get matched with approved listings — plus real buyer reviews once orders are live.",
  },
] as const;

export default function AboutPage() {
  return (
    <>
      <SiteHeader />

      <main id="main-content" className="flex-1 bg-brand-cream">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-[440px] bg-[radial-gradient(var(--brand-border)_1.4px,transparent_1.4px)] [background-size:26px_26px] opacity-70 [mask-image:linear-gradient(to_bottom,black,transparent_88%)]"
          />
          <div className="container-page relative pb-16 pt-7 sm:pb-20 sm:pt-9">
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
                  About Us
                </li>
              </ol>
            </nav>

            <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-end lg:gap-14">
              <div>
                <span className="eyebrow">
                  <HeartHandshake className="size-3.5" aria-hidden />
                  About Bechedaw
                </span>
                <h1 className="mt-5 font-display text-[2.4rem] font-bold leading-[1.02] tracking-[-0.045em] text-brand-plum sm:text-5xl lg:text-[3.5rem]">
                  New homes for things{" "}
                  <span className="relative isolate inline-block">
                    <span
                      aria-hidden
                      className="absolute inset-x-0 bottom-1 h-3 rounded-full bg-brand-lime/85 sm:bottom-1.5 sm:h-3.5"
                    />
                    <span className="relative">worth keeping.</span>
                  </span>
                </h1>
              </div>
              <div>
                <p className="max-w-lg text-[15px] leading-relaxed text-brand-muted sm:text-base">
                  Bechedaw.com is a community buy and sell marketplace for Bangladesh. We bring
                  together people who have quality pre-loved things with people looking for them —
                  and we put human review in front of every seller and every listing, so both
                  sides can trade with confidence.
                </p>
                <div className="mt-6 flex flex-wrap gap-2.5">
                  <Button asChild className={PRIMARY}>
                    <Link href="/listings">
                      Browse listings
                      <ArrowRight
                        className="size-4 transition-transform duration-300 group-hover:translate-x-0.5"
                        aria-hidden
                      />
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className={OUTLINE}>
                    <Link href="/become-seller">Become a seller</Link>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Values */}
        <section className="border-y border-brand-border bg-brand-surface/70">
          <div className="container-page py-16 sm:py-20">
            <div className="max-w-2xl">
              <span className="eyebrow">What we stand for</span>
              <h2 className="mt-4 font-display text-3xl font-bold tracking-[-0.035em] text-brand-plum sm:text-4xl">
                Built on trust, not guesswork
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-brand-muted">
                Classifieds are easy to build and hard to trust. Three ideas shape everything we
                ship at Bechedaw.
              </p>
            </div>

            <ul className="mt-10 grid gap-4 lg:grid-cols-3">
              {VALUES.map((value, index) => {
                const Icon = value.icon;
                return (
                  <li key={value.title}>
                    <Reveal delay={index * 0.07} className="h-full">
                      <article className="flex h-full flex-col rounded-[1.5rem] border border-brand-border bg-brand-surface p-6 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_24px_56px_-40px_rgba(36,19,47,0.4)]">
                        <span
                          className="grid size-11 place-items-center rounded-2xl bg-brand-plum text-brand-lime"
                          aria-hidden
                        >
                          <Icon className="size-5" />
                        </span>
                        <h3 className="mt-5 font-display text-xl font-semibold tracking-[-0.02em] text-brand-plum">
                          {value.title}
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-brand-muted">
                          {value.text}
                        </p>
                      </article>
                    </Reveal>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        {/* Roadmap */}
        <section className="container-page py-16 sm:py-20">
          <div className="grid gap-9 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-14">
            <div>
              <span className="eyebrow">Where we are</span>
              <h2 className="mt-4 font-display text-3xl font-bold tracking-[-0.035em] text-brand-plum sm:text-4xl">
                Honest about what&apos;s live
              </h2>
              <p className="mt-3 max-w-md text-[15px] leading-relaxed text-brand-muted">
                We&apos;d rather ship each piece properly than pretend it&apos;s finished. Here&apos;s
                exactly where Bechedaw stands today.
              </p>
              <Button asChild variant="outline" className={`${OUTLINE} mt-6 h-11 px-5 text-[13px]`}>
                <Link href="/become-seller">
                  <Store className="size-4" aria-hidden />
                  Open a seller shop
                </Link>
              </Button>
            </div>

            <ol className="space-y-3.5">
              {ROADMAP.map((phase) => (
                <li
                  key={phase.title}
                  className="rounded-[1.4rem] border border-brand-border bg-brand-surface p-5 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_20px_44px_-36px_rgba(36,19,47,0.4)] sm:p-6"
                >
                  <span
                    className={
                      phase.tone === "live"
                        ? "inline-flex items-center gap-1.5 rounded-full bg-brand-lime/60 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-plum"
                        : phase.tone === "next"
                          ? "inline-flex items-center gap-1.5 rounded-full bg-brand-violet/10 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-violet"
                          : "inline-flex items-center gap-1.5 rounded-full bg-brand-cream px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-muted"
                    }
                  >
                    <span
                      className={
                        phase.tone === "live"
                          ? "size-1.5 rounded-full bg-brand-plum"
                          : phase.tone === "next"
                            ? "size-1.5 rounded-full bg-brand-violet"
                            : "size-1.5 rounded-full bg-brand-muted"
                      }
                      aria-hidden
                    />
                    {phase.status}
                  </span>
                  <h3 className="mt-3 font-display text-xl font-semibold tracking-[-0.02em] text-brand-plum">
                    {phase.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-brand-muted">{phase.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* CTA */}
        <section className="container-page pb-16 sm:pb-20">
          <div className="relative overflow-hidden rounded-[2rem] border border-brand-border bg-brand-plum px-6 py-10 text-brand-cream shadow-[0_40px_80px_-48px_rgba(36,19,47,0.8)] sm:px-10 sm:py-12">
            <div
              aria-hidden
              className="pointer-events-none absolute -right-16 -top-20 size-64 rounded-full border-[36px] border-brand-lime/20"
            />
            <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-xl">
                <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-lime">
                  Join the community
                </span>
                <h2 className="mt-5 font-display text-3xl font-bold leading-[1.08] tracking-[-0.035em] sm:text-4xl">
                  Something in your home still has a story left to tell.
                </h2>
                <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-brand-cream/75">
                  Shop approved listings from verified sellers, or apply to open your own shop and
                  start listing in minutes.
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2.5">
                <Button
                  asChild
                  className="group h-12 rounded-full bg-brand-lime px-6 text-sm font-semibold text-brand-plum hover:bg-brand-lime/90"
                >
                  <Link href="/listings">
                    Browse listings
                    <ArrowUpRight
                      className="size-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                      aria-hidden
                    />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="h-12 rounded-full border-white/20 bg-transparent px-6 text-sm font-semibold text-brand-cream hover:border-white/40 hover:bg-white/10 hover:text-brand-cream"
                >
                  <Link href="/become-seller">Become a seller</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
