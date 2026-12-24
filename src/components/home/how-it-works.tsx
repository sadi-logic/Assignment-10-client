import Link from "next/link";
import {
  ArrowRight,
  CreditCard,
  PackageCheck,
  Sparkles,
  Tag,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import { Reveal } from "@/components/motion/reveal";

interface Step {
  number: string;
  title: string;
  description: string;
  icon: LucideIcon;
}

const STEPS: Step[] = [
  {
    number: "01",
    title: "Create your account",
    description:
      "Sign up in seconds as a buyer, or apply for a seller account and get verified by our admin team.",
    icon: UserPlus,
  },
  {
    number: "02",
    title: "List it or find it",
    description:
      "Approved sellers publish listings in minutes. Buyers search, filter and save favourites across eight categories.",
    icon: Tag,
  },
  {
    number: "03",
    title: "Pay securely",
    description:
      "Check out through Stripe's secure payment page. Your card details never touch Bechedaw's servers.",
    icon: CreditCard,
  },
  {
    number: "04",
    title: "Receive & review",
    description:
      "Arrange handover or delivery, then leave an honest rating that helps neighbours buy with confidence.",
    icon: PackageCheck,
  },
];

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="section-padding relative scroll-mt-20 overflow-hidden bg-brand-plum text-brand-cream"
    >
      {/* Solid decorative shapes — no gradient washes */}
      <div
        aria-hidden
        className="pointer-events-none absolute -right-24 -top-28 size-80 rounded-full border-[40px] border-brand-lime/[0.07]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-32 -left-24 size-72 rounded-full border-[34px] border-white/[0.05]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute right-[18%] top-8 hidden size-24 rounded-[2rem] bg-[radial-gradient(var(--brand-lime)_1.7px,transparent_1.7px)] [background-size:13px_13px] opacity-25 lg:block"
      />

      <div className="container-page relative">
        <div className="flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
          <Reveal className="max-w-2xl">
            <span className="eyebrow-dark">
              <Sparkles className="size-3.5" aria-hidden />
              How Bechedaw works
            </span>
            <h2
              id="how-it-works-heading"
              className="mt-5 font-display text-3xl font-bold leading-[1.04] tracking-[-0.035em] text-brand-cream sm:text-4xl lg:text-[2.9rem]"
            >
              From spare room to{" "}
              <span className="text-brand-lime">second home</span> in four simple steps.
            </h2>
          </Reveal>

          <Reveal delay={0.1} className="max-w-md lg:pb-1">
            <p className="text-base leading-relaxed text-brand-cream/70">
              Whether you&apos;re clearing out or hunting for a bargain, Bechedaw keeps
              every step simple, safe and local.
            </p>
            <Link
              href="/listings"
              className="group mt-5 inline-flex items-center gap-2 rounded-full text-sm font-semibold text-brand-lime transition-colors duration-200 hover:text-brand-cream focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-lime"
            >
              Start browsing
              <ArrowRight
                className="size-4 transition-transform duration-300 group-hover:translate-x-0.5"
                aria-hidden
              />
            </Link>
          </Reveal>
        </div>

        <ol className="mt-12 grid gap-4 sm:mt-14 sm:grid-cols-2 lg:mt-16 lg:grid-cols-4 lg:gap-5">
          {STEPS.map((step, index) => {
            const Icon = step.icon;
            return (
              <li key={step.number} className="h-full">
                <Reveal delay={index * 0.08} className="h-full">
                  <article className="group relative flex h-full flex-col rounded-[1.6rem] border border-white/10 bg-white/[0.045] p-6 transition-colors duration-300 hover:border-brand-lime/45 hover:bg-white/[0.07] lg:p-7">
                    <span
                      aria-hidden
                      className="absolute right-6 top-5 font-display text-4xl font-bold leading-none tracking-[-0.04em] text-white/10 transition-colors duration-300 group-hover:text-brand-lime/25"
                    >
                      {step.number}
                    </span>
                    <span
                      className="grid size-12 place-items-center rounded-2xl bg-brand-lime text-brand-plum shadow-[0_12px_26px_-14px_rgba(200,241,105,0.85)] transition-transform duration-300 group-hover:-rotate-6"
                      aria-hidden
                    >
                      <Icon className="size-5" />
                    </span>

                    <h3 className="mt-8 font-display text-xl font-semibold tracking-[-0.02em] text-brand-cream">
                      {step.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-brand-cream/70">
                      {step.description}
                    </p>
                  </article>
                </Reveal>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
