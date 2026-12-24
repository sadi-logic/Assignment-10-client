import Link from "next/link";
import { ArrowRight, Compass } from "lucide-react";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <>
      <SiteHeader />

      <main id="main-content" className="flex flex-1 items-center bg-brand-cream">
        <div className="container-page py-20 sm:py-28">
          <div className="mx-auto max-w-2xl text-center">
            <span className="eyebrow">
              <Compass className="size-3.5" aria-hidden />
              Error 404
            </span>

            <p
              aria-hidden
              className="mt-7 font-display text-[5.5rem] font-bold leading-none tracking-[-0.06em] text-brand-plum sm:text-[7.5rem]"
            >
              4
              <span className="relative inline-block">
                <span
                  className="absolute inset-x-[-0.04em] bottom-[0.1em] h-[0.3em] -rotate-[1.5deg] rounded-[0.14em] bg-brand-lime"
                />
                <span className="relative">0</span>
              </span>
              4
            </p>

            <h1 className="mt-6 font-display text-3xl font-bold leading-[1.06] tracking-[-0.035em] text-brand-plum sm:text-[2.5rem]">
              This page found a new home.
            </h1>
            <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-brand-muted sm:text-base">
              The listing may have sold or been taken down, or the link might be mistyped.
              Let&apos;s get you back to the good stuff.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Button
                asChild
                className="group h-12 rounded-full bg-brand-plum px-6 text-[0.95rem] font-semibold text-brand-cream shadow-[0_18px_34px_-18px_rgba(36,19,47,0.75)] hover:bg-brand-plum/95 active:scale-[0.99]"
              >
                <Link href="/listings">
                  Browse listings
                  <ArrowRight
                    className="size-4 transition-transform duration-300 group-hover:translate-x-0.5"
                    aria-hidden
                  />
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                className="h-12 rounded-full border-brand-border bg-brand-surface px-6 text-[0.95rem] font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-surface hover:text-brand-plum"
              >
                <Link href="/">Back to home</Link>
              </Button>
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
