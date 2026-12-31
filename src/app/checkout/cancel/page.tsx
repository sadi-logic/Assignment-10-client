import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, HelpCircle, Receipt, ShieldCheck, Undo2 } from "lucide-react";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Button } from "@/components/ui/button";
import { getSessionUser } from "@/lib/dashboard";

export const metadata: Metadata = {
  title: "Checkout cancelled",
  robots: { index: false, follow: false },
};

interface CheckoutCancelPageProps {
  searchParams: Promise<{ listing?: string | string[] }>;
}

const PRIMARY =
  "group h-11 rounded-full bg-brand-plum px-5 text-sm font-semibold text-brand-cream hover:bg-brand-plum/90";
const OUTLINE =
  "h-11 rounded-full border-brand-border bg-brand-surface px-5 text-sm font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-cream hover:text-brand-plum";

export default async function CheckoutCancelPage({ searchParams }: CheckoutCancelPageProps) {
  const params = await searchParams;
  const rawListing = Array.isArray(params.listing) ? params.listing[0] : params.listing;
  const listingId =
    typeof rawListing === "string" && /^[0-9a-fA-F]{24}$/.test(rawListing.trim())
      ? rawListing.trim()
      : "";

  // Sellers manage the orders they placed from their own workspace.
  let ordersHref = "/dashboard/user/orders";
  try {
    const user = await getSessionUser();
    if (user?.role === "seller") ordersHref = "/dashboard/seller/orders";
  } catch {
    // Keep the public cancel page working even if session lookup fails.
  }

  return (
    <>
      <SiteHeader />
      <main id="main-content" className="flex-1 bg-brand-cream">
        <div className="relative overflow-hidden">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(var(--brand-border)_1.4px,transparent_1.4px)] [background-size:26px_26px] opacity-60 [mask-image:linear-gradient(to_bottom,black,transparent_88%)]"
          />
          <div className="container-page relative py-12 sm:py-16 lg:py-20">
            <div className="mx-auto max-w-2xl rounded-[1.9rem] border border-brand-border bg-brand-surface p-6 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_34px_70px_-44px_rgba(36,19,47,0.5)] sm:p-10">
              <div className="flex flex-col items-center text-center">
                <span
                  className="grid size-16 place-items-center rounded-2xl bg-brand-cream text-brand-violet"
                  aria-hidden
                >
                  <Undo2 className="size-7" />
                </span>
                <span className="eyebrow mt-5">Checkout paused</span>
                <h1 className="mt-3 font-display text-[1.8rem] font-bold leading-[1.08] tracking-[-0.035em] text-brand-plum sm:text-[2.15rem]">
                  Checkout was cancelled {"\u2014"} no payment was taken.
                </h1>
                <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-brand-muted">
                  Your card wasn&apos;t charged. If the item is still available and you&apos;d
                  like it, head back to the listing and start checkout again {"\u2014"} we&apos;ll
                  reuse your pending order so you won&apos;t create duplicates.
                </p>
              </div>

              <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
                {listingId ? (
                  <Button asChild className={PRIMARY}>
                    <Link href={`/listings/${listingId}`}>
                      Return to the listing
                      <ArrowRight
                        className="size-4 transition-transform duration-300 group-hover:translate-x-0.5"
                        aria-hidden
                      />
                    </Link>
                  </Button>
                ) : (
                  <Button asChild className={PRIMARY}>
                    <Link href="/listings">
                      Browse listings
                      <ArrowRight
                        className="size-4 transition-transform duration-300 group-hover:translate-x-0.5"
                        aria-hidden
                      />
                    </Link>
                  </Button>
                )}
                <Button asChild variant="outline" className={OUTLINE}>
                  <Link href={ordersHref}>
                    <Receipt className="size-4" aria-hidden />
                    View my orders
                  </Link>
                </Button>
              </div>

              <ul className="mt-8 grid gap-3 border-t border-brand-border pt-6 text-[13px] leading-relaxed text-brand-muted sm:grid-cols-2">
                <li className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand-violet" aria-hidden />
                  <span>
                    Nothing was charged. An unpaid order stays in{" "}
                    <Link
                      href={ordersHref}
                      className="font-semibold text-brand-violet underline-offset-4 hover:underline"
                    >
                      My orders
                    </Link>{" "}
                    until you complete or cancel it.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <HelpCircle className="mt-0.5 size-4 shrink-0 text-brand-violet" aria-hidden />
                  <span>
                    Paid another way or see a pending charge? Wait a moment and check the order
                    status {"\u2014"} payment pages only confirm after Stripe verifies the payment.
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
