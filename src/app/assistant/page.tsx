import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Compass,
  MessageCircle,
  Search,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Reveal } from "@/components/motion/reveal";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "AI Shopping Assistant",
  description:
    "Bechedaw's AI shopping assistant is on its way — describe what you need in plain language and get matched with admin-approved listings from verified sellers.",
};

const PRIMARY =
  "group h-12 rounded-full bg-brand-plum px-6 text-sm font-semibold text-brand-cream shadow-[0_18px_34px_-18px_rgba(36,19,47,0.75)] hover:bg-brand-plum/95";
const OUTLINE =
  "h-12 rounded-full border-brand-border bg-brand-surface px-6 text-sm font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-cream hover:text-brand-plum";

const FEATURES = [
  {
    icon: MessageCircle,
    title: "Ask in plain language",
    text: "“I need a lightweight laptop under ৳70,000 for university, ideally around Dhanmondi.” No filters or jargon required.",
  },
  {
    icon: ShieldCheck,
    title: "Only approved listings",
    text: "Every suggestion comes from live, admin-approved listings sold by verified sellers — never a rejected or hidden item.",
  },
  {
    icon: Wallet,
    title: "Budget and location aware",
    text: "Tell it what you can spend and where you can pick up. It narrows the catalogue to what actually works for you.",
  },
] as const;

const STEPS = [
  {
    number: "01",
    title: "Describe it",
    text: "Type what you're looking for in everyday words — budget, area, condition and what you'll use it for.",
  },
  {
    number: "02",
    title: "Get a shortlist",
    text: "The assistant reads the marketplace and comes back with a handful of approved listings that fit, with reasons why.",
  },
  {
    number: "03",
    title: "Compare and choose",
    text: "Ask follow-up questions, compare options side by side, then open the listing to take it from there.",
  },
] as const;

export default function AssistantPage() {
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
                  AI Shopping Assistant
                </li>
              </ol>
            </nav>

            <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-center lg:gap-14">
              <div>
                <span className="eyebrow">
                  <Sparkles className="size-3.5" aria-hidden />
                  Coming soon
                </span>
                <h1 className="mt-5 font-display text-[2.4rem] font-bold leading-[1.02] tracking-[-0.045em] text-brand-plum sm:text-5xl lg:text-[3.4rem]">
                  Your AI shopping{" "}
                  <span className="relative isolate inline-block">
                    <span
                      aria-hidden
                      className="absolute inset-x-0 bottom-1 h-3 rounded-full bg-brand-lime/85 sm:bottom-1.5 sm:h-3.5"
                    />
                    <span className="relative">assistant is on its way.</span>
                  </span>
                </h1>
                <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-brand-muted sm:text-base">
                  Soon you&apos;ll be able to describe what you need in plain language and get
                  matched with admin-approved listings from verified sellers — no endless
                  scrolling, no twenty-filter forms.
                </p>
                <div className="mt-7 flex flex-wrap gap-2.5">
                  <Button asChild className={PRIMARY}>
                    <Link href="/listings">
                      <Search className="size-4" aria-hidden />
                      Browse listings for now
                      <ArrowRight
                        className="size-4 transition-transform duration-300 group-hover:translate-x-0.5"
                        aria-hidden
                      />
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className={OUTLINE}>
                    <Link href="/categories">
                      <Compass className="size-4" aria-hidden />
                      Explore categories
                    </Link>
                  </Button>
                </div>
              </div>

              {/* Honest status card instead of a fake chat */}
              <div className="relative overflow-hidden rounded-[1.8rem] border border-brand-border bg-brand-surface p-6 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_36px_72px_-44px_rgba(36,19,47,0.5)] sm:p-7">
                <div
                  aria-hidden
                  className="pointer-events-none absolute -right-14 -top-16 size-48 rounded-full border-[28px] border-brand-lime/30"
                />
                <div className="relative">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="grid size-11 place-items-center rounded-2xl bg-brand-plum text-brand-lime"
                      aria-hidden
                    >
                      <Sparkles className="size-5" />
                    </span>
                    <div>
                      <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-violet">
                        Assistant status
                      </p>
                      <p className="font-display text-lg font-semibold tracking-[-0.02em] text-brand-plum">
                        In development
                      </p>
                    </div>
                  </div>

                  <p className="mt-5 text-sm leading-relaxed text-brand-muted">
                    We&apos;re building the assistant on top of the same approved catalogue you
                    browse today, so it can only ever recommend listings that are actually live.
                    It isn&apos;t enabled on the site yet — when it is, you&apos;ll find it right
                    here and in the header.
                  </p>

                  <div className="mt-5 space-y-2.5">
                    {[
                      "Search grounded in live, approved listings",
                      "Answers in plain, everyday language",
                      "Budget, condition and pickup-area aware",
                    ].map((item) => (
                      <p key={item} className="flex items-start gap-2.5 text-sm text-brand-plum">
                        <BadgeCheck
                          className="mt-0.5 size-4 shrink-0 text-brand-violet"
                          aria-hidden
                        />
                        <span className="leading-relaxed">{item}</span>
                      </p>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* What it will do */}
        <section className="border-y border-brand-border bg-brand-surface/70">
          <div className="container-page py-16 sm:py-20">
            <div className="max-w-2xl">
              <span className="eyebrow">What to expect</span>
              <h2 className="mt-4 font-display text-3xl font-bold tracking-[-0.035em] text-brand-plum sm:text-4xl">
                Shopping that understands you
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-brand-muted">
                Three principles guide how we&apos;re building the assistant — so it&apos;s
                genuinely useful and never a gimmick.
              </p>
            </div>

            <ul className="mt-10 grid gap-4 lg:grid-cols-3">
              {FEATURES.map((feature, index) => {
                const Icon = feature.icon;
                return (
                  <li key={feature.title}>
                    <Reveal delay={index * 0.07} className="h-full">
                      <article className="flex h-full flex-col rounded-[1.5rem] border border-brand-border bg-brand-surface p-6 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_24px_56px_-40px_rgba(36,19,47,0.4)]">
                        <span
                          className="grid size-11 place-items-center rounded-2xl bg-brand-cream text-brand-violet"
                          aria-hidden
                        >
                          <Icon className="size-5" />
                        </span>
                        <h3 className="mt-5 font-display text-xl font-semibold tracking-[-0.02em] text-brand-plum">
                          {feature.title}
                        </h3>
                        <p className="mt-2 flex-1 text-sm leading-relaxed text-brand-muted">
                          {feature.text}
                        </p>
                      </article>
                    </Reveal>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        {/* How it will work */}
        <section className="container-page py-16 sm:py-20">
          <div className="grid gap-9 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)] lg:gap-14">
            <div>
              <span className="eyebrow">How it works</span>
              <h2 className="mt-4 font-display text-3xl font-bold tracking-[-0.035em] text-brand-plum sm:text-4xl">
                From “I need…” to shortlist
              </h2>
              <p className="mt-3 max-w-md text-[15px] leading-relaxed text-brand-muted">
                No prompt engineering, no long forms. Just a conversation that ends in real
                listings.
              </p>
              <p className="mt-6 rounded-2xl border border-brand-border bg-brand-surface px-4 py-3 text-xs leading-relaxed text-brand-muted">
                <strong className="font-semibold text-brand-plum">Until it launches:</strong> the{" "}
                <Link
                  href="/listings"
                  className="font-semibold text-brand-violet underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
                >
                  listing explorer
                </Link>{" "}
                has search, category, price, condition and location filters to help you find the
                same things today.
              </p>
            </div>

            <ol className="grid gap-3.5 sm:grid-cols-3">
              {STEPS.map((step) => (
                <li key={step.number}>
                  <Reveal className="h-full">
                    <article className="flex h-full flex-col rounded-[1.4rem] border border-brand-border bg-brand-surface p-5">
                      <span className="font-mono text-[11px] font-semibold tracking-[0.16em] text-brand-violet">
                        {step.number}
                      </span>
                      <h3 className="mt-3 font-display text-lg font-semibold tracking-[-0.02em] text-brand-plum">
                        {step.title}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-brand-muted">
                        {step.text}
                      </p>
                    </article>
                  </Reveal>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
