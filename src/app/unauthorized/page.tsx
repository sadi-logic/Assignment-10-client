import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, LayoutDashboard, LockKeyhole, ShieldAlert } from "lucide-react";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Button } from "@/components/ui/button";
import { dashboardHome, getSessionUser } from "@/lib/dashboard";

export const metadata: Metadata = {
  title: "Access denied",
  robots: { index: false, follow: false },
};

export default async function UnauthorizedPage() {
  const user = await getSessionUser();
  const homeHref = user ? dashboardHome(user.role) : "/login";
  const homeLabel = user ? "Go to my dashboard" : "Log in";

  return (
    <>
      <SiteHeader />

      <main id="main-content" className="flex flex-1 items-center bg-brand-cream">
        <div className="container-page py-20 sm:py-28">
          <div className="mx-auto max-w-2xl text-center">
            <span className="eyebrow">
              <ShieldAlert className="size-3.5" aria-hidden />
              Error 403
            </span>

            <span
              aria-hidden
              className="mx-auto mt-7 grid size-20 place-items-center rounded-[1.6rem] bg-brand-plum text-brand-lime shadow-[0_24px_48px_-24px_rgba(36,19,47,0.7)]"
            >
              <LockKeyhole className="size-9" />
            </span>

            <h1 className="mt-6 font-display text-3xl font-bold leading-[1.06] tracking-[-0.035em] text-brand-plum sm:text-[2.5rem]">
              You don&apos;t have access to this page.
            </h1>
            <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-brand-muted sm:text-base">
              {user ? (
                <>
                  You&apos;re signed in, but this area belongs to a different role. Head back to
                  your own dashboard to keep going — or contact support if you think this is a
                  mistake.
                </>
              ) : (
                <>
                  This page is only available to signed-in members with the right role. Log in
                  with the right account to continue.
                </>
              )}
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Button
                asChild
                className="group h-12 rounded-full bg-brand-plum px-6 text-[0.95rem] font-semibold text-brand-cream shadow-[0_18px_34px_-18px_rgba(36,19,47,0.75)] hover:bg-brand-plum/95 active:scale-[0.99]"
              >
                <Link href={homeHref}>
                  <LayoutDashboard className="size-4" aria-hidden />
                  {homeLabel}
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

            <p className="mx-auto mt-6 max-w-md text-xs leading-relaxed text-brand-muted">
              Need a different role? Buyers can apply to become a seller from their dashboard,
              and admins can promote trusted members from the admin console.
            </p>
          </div>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
