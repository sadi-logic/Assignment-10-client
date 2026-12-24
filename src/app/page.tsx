import Link from "next/link";
import { ArrowRight, ShieldCheck, Sparkles, Store } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col">
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute -right-40 -top-40 size-[34rem] rounded-full bg-brand-amber/20 blur-3xl" />
        <div className="pointer-events-none absolute -left-32 bottom-0 size-[26rem] rounded-full bg-brand-teal/15 blur-3xl" />

        <div className="container-page relative flex flex-col items-start gap-6 py-24 sm:py-32">
          <span className="eyebrow">
            <Sparkles className="size-3.5" />
            Community marketplace
          </span>
          <h1 className="max-w-3xl text-4xl font-semibold leading-[1.05] text-balance sm:text-5xl lg:text-7xl">
            Give pre-loved things a{" "}
            <span className="text-primary">second story.</span>
          </h1>
          <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Bechedaw.com is your neighbourhood marketplace — verified sellers, admin-approved
            listings, secure payments and real buyer reviews.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Button asChild size="lg" className="h-11 rounded-full px-6 text-sm">
              <Link href="/register">
                <Store className="size-4" />
                Start Selling
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="h-11 rounded-full px-6 text-sm"
            >
              <Link href="/listings">
                Explore Listings <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>
          <p className="mt-2 inline-flex items-center gap-2 text-sm text-muted-foreground">
            <ShieldCheck className="size-4 text-primary" />
            Every seller verified. Every listing moderated.
          </p>
        </div>
      </section>
    </main>
  );
}
