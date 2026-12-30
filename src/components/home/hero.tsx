"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Check,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  gentleFloat,
  heroContainer,
  heroCopy,
  heroCta,
  heroHighlight,
  heroImageReveal,
  heroLine,
  heroMainImage,
} from "@/lib/motion";

const TRUST_POINTS = ["Verified sellers", "Moderated listings", "Secure payments"] as const;

const HERO_IMAGE_MAIN =
  "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1200&q=80";
const HERO_IMAGE_INSET =
  "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80";

export function Hero() {
  return (
    <section
      aria-labelledby="hero-heading"
      className="relative overflow-hidden bg-brand-cream"
    >
      {/* Subtle dot grid backdrop — fades out before the fold ends */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(var(--brand-border)_1.4px,transparent_1.4px)] [background-size:26px_26px] opacity-70 [mask-image:linear-gradient(to_bottom,black,transparent_78%)]"
      />

      <div className="container-page relative pb-16 pt-8 sm:pb-24 sm:pt-12 lg:pb-28 lg:pt-14">
        <div className="grid items-center gap-14 lg:grid-cols-[1.04fr_0.96fr] lg:gap-10 xl:gap-16">
          {/* Copy */}
          <motion.div
            variants={heroContainer}
            initial="hidden"
            animate="visible"
            className="relative z-10 flex flex-col items-start"
          >
            <motion.span variants={heroCopy} className="eyebrow">
              <span className="size-1.5 rounded-full bg-brand-lime ring-2 ring-brand-plum/10" aria-hidden />
              Community marketplace
            </motion.span>

            <h1
              id="hero-heading"
              className="mt-6 font-display text-[2.65rem] font-bold leading-[1.02] tracking-[-0.045em] text-brand-plum min-[420px]:text-[3.05rem] sm:text-6xl lg:text-[4.1rem] xl:text-[4.7rem]"
            >
              <span className="-mb-[0.1em] block overflow-hidden pb-[0.1em]">
                <motion.span variants={heroLine} className="block">
                  Give pre-loved
                </motion.span>
              </span>
              <span className="-mb-[0.1em] block overflow-hidden pb-[0.1em]">
                <motion.span variants={heroLine} className="block">
                  things a
                </motion.span>
              </span>
              <span className="-mb-[0.12em] block overflow-hidden pb-[0.12em]">
                <motion.span variants={heroLine} className="relative inline-block">
                  <span
                    aria-hidden
                    className="absolute inset-x-[-0.05em] bottom-[0.07em] h-[0.38em] -rotate-[1.2deg]"
                  >
                    <motion.span
                      variants={heroHighlight}
                      className="absolute inset-0 origin-left rounded-[0.16em] bg-brand-lime"
                    />
                  </span>
                  <span className="relative">
                    second story<span className="text-brand-violet">.</span>
                  </span>
                </motion.span>
              </span>
            </h1>

            <motion.p
              variants={heroCopy}
              className="mt-6 max-w-[34rem] text-base leading-[1.75] text-brand-muted sm:text-[1.075rem]"
            >
              Bechedaw.com is your neighbourhood marketplace — buy and sell pre-loved
              goods with verified sellers, admin-moderated listings, secure payments and
              real buyer reviews.
            </motion.p>

            <motion.div
              variants={heroCta}
              className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center"
            >
              <Button
                asChild
                className="group h-12 rounded-full bg-brand-plum pl-6 pr-1.5 text-[0.95rem] font-semibold text-brand-cream shadow-[0_18px_34px_-18px_rgba(36,19,47,0.75)] hover:bg-brand-plum/95 active:scale-[0.98]"
              >
                <Link href="/register">
                  Start selling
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
                className="group h-12 rounded-full border-brand-border bg-brand-surface px-6 text-[0.95rem] font-semibold text-brand-plum shadow-[0_14px_28px_-22px_rgba(36,19,47,0.5)] hover:border-brand-plum/25 hover:bg-brand-surface hover:text-brand-plum active:scale-[0.98]"
              >
                <Link href="/listings">
                  Explore listings
                  <ArrowUpRight
                    className="size-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden
                  />
                </Link>
              </Button>
            </motion.div>

            <motion.ul
              variants={heroCta}
              className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2.5 text-sm text-brand-plum/85"
              aria-label="Marketplace safeguards"
            >
              {TRUST_POINTS.map((point) => (
                <li key={point} className="inline-flex items-center gap-2">
                  <span
                    className="grid size-5 place-items-center rounded-full bg-brand-lime text-brand-plum"
                    aria-hidden
                  >
                    <Check className="size-3" strokeWidth={3} />
                  </span>
                  {point}
                </li>
              ))}
            </motion.ul>
          </motion.div>

          {/* Visual collage */}
          <motion.div
            variants={heroContainer}
            initial="hidden"
            animate="visible"
            className="relative mx-auto w-full max-w-[460px] lg:max-w-none"
          >
            <div className="relative aspect-[4/4.7] w-full sm:aspect-[4/4.35] lg:aspect-[4/4.8]">
              {/* Dotted accent (top-left) */}
              <div
                aria-hidden
                className="absolute -left-4 -top-5 size-24 rounded-[1.6rem] bg-[radial-gradient(var(--brand-violet)_1.7px,transparent_1.7px)] [background-size:12px_12px] opacity-45 sm:-left-6 sm:-top-7 sm:size-28"
              />
              {/* Violet ring */}
              <div
                aria-hidden
                className="absolute -top-4 right-12 size-16 rounded-full border-[9px] border-brand-violet/20 sm:size-20"
              />

              {/* Electric lime offset block */}
              <motion.div
                variants={heroImageReveal}
                aria-hidden
                className="absolute -bottom-5 -right-3 h-[60%] w-[64%] rounded-[2.4rem] bg-brand-lime sm:-right-5 sm:rounded-[2.8rem]"
              />

              {/* Main image frame */}
              <motion.div
                variants={heroMainImage}
                className="absolute inset-x-0 bottom-[11%] top-0 overflow-hidden rounded-[2.1rem] border-[6px] border-brand-surface bg-[#efeaf2] shadow-[0_44px_90px_-46px_rgba(36,19,47,0.65)] sm:rounded-[2.5rem]"
              >
                <Image
                  src={HERO_IMAGE_MAIN}
                  alt="A pre-loved green sofa styled in a bright living room"
                  fill
                  preload
                  fetchPriority="high"
                  sizes="(min-width: 1024px) 42vw, (min-width: 640px) 72vw, 92vw"
                  className="object-cover"
                />
              </motion.div>

              {/* Floating chip: verified sellers */}
              <motion.div
                variants={gentleFloat(7, 5.2, 0.5)}
                className="absolute right-0 top-7 z-10 sm:-right-2 sm:top-9 lg:-right-3"
              >
                <div className="flex items-center gap-2.5 rounded-2xl border border-brand-border bg-brand-surface/95 px-3.5 py-2.5 shadow-[0_20px_44px_-22px_rgba(36,19,47,0.55)] backdrop-blur">
                  <span
                    className="grid size-9 place-items-center rounded-xl bg-brand-lime text-brand-plum"
                    aria-hidden
                  >
                    <BadgeCheck className="size-[18px]" />
                  </span>
                  <div className="leading-tight">
                    <p className="font-display text-[0.82rem] font-semibold tracking-[-0.01em] text-brand-plum">
                      Verified sellers
                    </p>
                    <p className="mt-0.5 text-[11px] text-brand-muted">Admin-approved</p>
                  </div>
                </div>
              </motion.div>

              {/* Inset image card: headphones */}
              <motion.div
                variants={heroImageReveal}
                className="absolute -left-2 bottom-0 z-10 w-[43%] max-w-[212px] sm:-left-5 lg:-left-7"
              >
                <div className="relative aspect-[5/4] overflow-hidden rounded-[1.7rem] border-[6px] border-brand-surface bg-[#efeaf2] shadow-[0_30px_56px_-26px_rgba(36,19,47,0.6)]">
                  <Image
                    src={HERO_IMAGE_INSET}
                    alt="A pair of pre-loved over-ear headphones ready for a new owner"
                    fill
                    sizes="(min-width: 1024px) 180px, 40vw"
                    className="object-cover"
                  />
                  <span
                    className="absolute right-2.5 top-2.5 grid size-8 place-items-center rounded-full bg-brand-lime text-brand-plum ring-2 ring-brand-surface"
                    aria-hidden
                  >
                    <Sparkles className="size-3.5" />
                  </span>
                </div>
              </motion.div>

              {/* Floating chip: AI assistant */}
              <motion.div
                variants={gentleFloat(6, 4.6, 1.2)}
                className="absolute bottom-[5%] right-0 z-10 sm:right-1 lg:-right-2"
              >
                <div className="flex items-center gap-2.5 rounded-2xl border border-brand-border bg-brand-surface/95 px-3.5 py-2.5 shadow-[0_20px_44px_-22px_rgba(36,19,47,0.55)] backdrop-blur">
                  <span
                    className="grid size-9 place-items-center rounded-xl bg-brand-plum text-brand-lime"
                    aria-hidden
                  >
                    <Sparkles className="size-[18px]" />
                  </span>
                  <div className="leading-tight">
                    <p className="font-display text-[0.82rem] font-semibold tracking-[-0.01em] text-brand-plum">
                      AI shopping assistant
                    </p>
                    <p className="mt-0.5 text-[11px] text-brand-muted">Powered by Gemini</p>
                  </div>
                </div>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
