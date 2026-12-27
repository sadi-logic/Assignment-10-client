import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Search, ShieldCheck, Sparkles } from "lucide-react";
import { AssistantChat } from "@/components/assistant/assistant-chat";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Reveal } from "@/components/motion/reveal";

export const metadata: Metadata = {
  title: "AI Shopping Assistant",
  description:
    "Describe what you need in plain language and Bechedaw's AI shopping assistant suggests live, admin-approved listings from verified sellers — budgets, pickup areas and follow-up questions included.",
};

const HIGHLIGHTS = [
  "Only live, admin-approved listings — never pending, rejected or sold items",
  "Understands budgets, condition and pickup areas across Bangladesh",
  "Suggests up to four matches with plain-language reasons and follow-up questions",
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
    text: "The assistant checks the live catalogue and suggests up to four approved listings that fit, with a plain-language reason why.",
  },
  {
    number: "03",
    title: "Keep the conversation going",
    text: "Tap a follow-up or ask your own question to compare options, then open the listing page when you're ready to buy.",
  },
] as const;

export default function AssistantPage() {
  return (
    <>
      <SiteHeader />

      <main id="main-content" className="flex-1 bg-brand-cream">
        {/* Hero + live chat */}
        <section className="relative overflow-hidden">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-[440px] bg-[radial-gradient(var(--brand-border)_1.4px,transparent_1.4px)] [background-size:26px_26px] opacity-70 [mask-image:linear-gradient(to_bottom,black,transparent_88%)]"
          />
          <div className="container-page relative pb-16 pt-5 sm:pb-20 sm:pt-7">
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

            <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:items-center lg:gap-12">
              <div>
                <span className="eyebrow">
                  <Sparkles className="size-3.5" aria-hidden />
                  Live now
                </span>
                <h1 className="mt-5 font-display text-[2.4rem] font-bold leading-[1.02] tracking-[-0.045em] text-brand-plum sm:text-5xl lg:text-[3.3rem]">
                  Say what you need. Get{" "}
                  <span className="relative isolate inline-block">
                    <span
                      aria-hidden
                      className="absolute inset-x-0 bottom-1 h-3 rounded-full bg-brand-lime/85 sm:bottom-1.5 sm:h-3.5"
                    />
                    <span className="relative">real listings.</span>
                  </span>
                </h1>
                <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-brand-muted sm:text-base">
                  Bechedaw&apos;s AI shopping assistant reads the live, admin-approved catalogue
                  and suggests up to four items that fit your budget, area and use case. Ask
                  follow-up questions to narrow it down &mdash; then open the listing you like.
                </p>

                <ul className="mt-6 space-y-2.5">
                  {HIGHLIGHTS.map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-sm text-brand-plum">
                      <BadgeCheck
                        className="mt-0.5 size-4 shrink-0 text-brand-violet"
                        aria-hidden
                      />
                      <span className="leading-relaxed">{item}</span>
                    </li>
                  ))}
                </ul>

                <p className="mt-7 text-sm text-brand-muted">
                  No account needed and nothing to install. Prefer filters?{" "}
                  <Link
                    href="/listings"
                    className="inline-flex items-center gap-1 rounded-full font-semibold text-brand-violet underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
                  >
                    <Search className="size-3.5" aria-hidden />
                    Browse all listings
                    <ArrowRight className="size-3.5" aria-hidden />
                  </Link>
                </p>
              </div>

              <div>
                <AssistantChat />
              </div>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="border-t border-brand-border bg-brand-surface/70">
          <div className="container-page py-16 sm:py-20">
            <div className="grid gap-9 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)] lg:gap-14">
              <Reveal>
                <span className="eyebrow">How it works</span>
                <h2 className="mt-4 font-display text-3xl font-bold tracking-[-0.035em] text-brand-plum sm:text-4xl">
                  From &ldquo;I need&hellip;&rdquo; to a shortlist
                </h2>
                <p className="mt-3 max-w-md text-[15px] leading-relaxed text-brand-muted">
                  No prompt engineering and no twenty-filter forms. Just a short conversation that
                  ends in real, approved listings you can open and buy.
                </p>

                <div className="mt-6 rounded-2xl border border-brand-border bg-brand-surface p-4">
                  <p className="flex items-start gap-2.5 text-xs leading-relaxed text-brand-muted">
                    <ShieldCheck
                      className="mt-0.5 size-4 shrink-0 text-brand-violet"
                      aria-hidden
                    />
                    <span>
                      <strong className="font-semibold text-brand-plum">
                        Careful by design.
                      </strong>{" "}
                      The assistant only sees live listings and a short slice of your recent chat.
                      It can&apos;t hold items, take payments or access your account. Always
                      confirm the item on its listing page and pay through Bechedaw&apos;s secure
                      Stripe checkout &mdash; and please don&apos;t share passwords, card numbers
                      or other sensitive details in chat.
                    </span>
                  </p>
                </div>
              </Reveal>

              <ol className="grid gap-3.5 sm:grid-cols-3">
                {STEPS.map((step, index) => (
                  <li key={step.number}>
                    <Reveal delay={index * 0.07} className="h-full">
                      <article className="flex h-full flex-col rounded-[1.4rem] border border-brand-border bg-brand-surface p-5 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_24px_56px_-40px_rgba(36,19,47,0.4)]">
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
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
