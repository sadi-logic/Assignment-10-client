import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Mail,
  ShieldCheck,
  Store,
  Tags,
} from "lucide-react";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Reveal } from "@/components/motion/reveal";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Get in touch with the Bechedaw.com team — support for buyers and sellers, seller application help and a direct line to report a listing.",
};

const SUPPORT_EMAIL = "support@bechedaw.com";
const PRIMARY =
  "group h-11 rounded-full bg-brand-plum px-5 text-sm font-semibold text-brand-cream hover:bg-brand-plum/90";

const CONTACT_CARDS = [
  {
    icon: Mail,
    title: "General support",
    text: "Questions about your account, buying, selling or anything else on Bechedaw? Email the team and we'll usually reply within 1–2 business days.",
    action: {
      label: SUPPORT_EMAIL,
      href: `mailto:${SUPPORT_EMAIL}`,
      note: "Opens your email app",
    },
  },
  {
    icon: Store,
    title: "Seller applications",
    text: "Waiting to hear back about your shop? Your application status and any reviewer notes live on your seller dashboard and the become-a-seller page.",
    action: {
      label: "Check application status",
      href: "/become-seller",
      note: "Sign in required",
    },
  },
  {
    icon: ShieldCheck,
    title: "Report a listing or concern",
    text: "Spotted something that breaks the rules or looks fraudulent? Email us with the listing link and “Report listing” in the subject so we can prioritise it.",
    action: {
      label: "Report a listing",
      href: `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("Report listing")}`,
      note: "Include the listing link",
    },
  },
] as const;

const QUICK_LINKS = [
  {
    icon: BookOpen,
    title: "Browse listings",
    text: "Explore admin-approved finds from verified sellers.",
    href: "/listings",
  },
  {
    icon: Tags,
    title: "Categories",
    text: "Electronics, furniture, books, fashion and more.",
    href: "/categories",
  },
  {
    icon: Store,
    title: "Become a seller",
    text: "Apply for a verified shop reviewed by our team.",
    href: "/become-seller",
  },
] as const;

export default function ContactPage() {
  return (
    <>
      <SiteHeader />

      <main id="main-content" className="flex-1 bg-brand-cream">
        <section className="relative overflow-hidden">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(var(--brand-border)_1.4px,transparent_1.4px)] [background-size:26px_26px] opacity-70 [mask-image:linear-gradient(to_bottom,black,transparent_88%)]"
          />
          <div className="container-page relative pb-14 pt-7 sm:pb-16 sm:pt-9">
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
                  Contact
                </li>
              </ol>
            </nav>

            <div className="mt-8 max-w-3xl">
              <span className="eyebrow">
                <Mail className="size-3.5" aria-hidden />
                Contact
              </span>
              <h1 className="mt-5 font-display text-[2.4rem] font-bold leading-[1.03] tracking-[-0.045em] text-brand-plum sm:text-5xl lg:text-[3.3rem]">
                We&apos;d love to hear{" "}
                <span className="relative isolate inline-block">
                  <span
                    aria-hidden
                    className="absolute inset-x-0 bottom-1 h-3 rounded-full bg-brand-lime/85 sm:bottom-1.5 sm:h-3.5"
                  />
                  <span className="relative">from you.</span>
                </span>
              </h1>
              <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-brand-muted sm:text-base">
                Whether you&apos;re buying your first pre-loved find, waiting on a seller
                application or want to flag something you saw on the marketplace — here&apos;s
                the quickest way to reach the right person.
              </p>
            </div>
          </div>
        </section>

        {/* Contact channels */}
        <section className="border-y border-brand-border bg-brand-surface/70">
          <div className="container-page py-14 sm:py-18">
            <ul className="grid gap-4 lg:grid-cols-3">
              {CONTACT_CARDS.map((card, index) => {
                const Icon = card.icon;
                return (
                  <li key={card.title}>
                    <Reveal delay={index * 0.07} className="h-full">
                      <article className="flex h-full flex-col rounded-[1.5rem] border border-brand-border bg-brand-surface p-6 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_24px_56px_-40px_rgba(36,19,47,0.4)]">
                        <span
                          className="grid size-11 place-items-center rounded-2xl bg-brand-plum text-brand-lime"
                          aria-hidden
                        >
                          <Icon className="size-5" />
                        </span>
                        <h2 className="mt-5 font-display text-xl font-semibold tracking-[-0.02em] text-brand-plum">
                          {card.title}
                        </h2>
                        <p className="mt-2 flex-1 text-sm leading-relaxed text-brand-muted">
                          {card.text}
                        </p>
                        <div className="mt-5 border-t border-brand-border pt-4">
                          {card.action.href.startsWith("mailto:") ? (
                            <a
                              href={card.action.href}
                              className="group inline-flex break-all items-center gap-1.5 text-[13px] font-semibold text-brand-violet underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
                            >
                              {card.action.label}
                              <ArrowRight
                                className="size-3.5 shrink-0 transition-transform duration-300 group-hover:translate-x-0.5"
                                aria-hidden
                              />
                            </a>
                          ) : (
                            <Link
                              href={card.action.href}
                              className="group inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand-violet underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
                            >
                              {card.action.label}
                              <ArrowRight
                                className="size-3.5 shrink-0 transition-transform duration-300 group-hover:translate-x-0.5"
                                aria-hidden
                              />
                            </Link>
                          )}
                          <p className="mt-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-muted">
                            {card.action.note}
                          </p>
                        </div>
                      </article>
                    </Reveal>
                  </li>
                );
              })}
            </ul>

            <p className="mt-6 flex items-start gap-2 rounded-2xl border border-brand-border bg-brand-cream/70 px-4 py-3 text-xs leading-relaxed text-brand-muted">
              <Mail className="mt-0.5 size-3.5 shrink-0 text-brand-violet" aria-hidden />
              <span>
                There&apos;s no contact form on the site yet — a message centre will arrive with
                order notifications. Until then, email is the fastest way to reach the team, and
                nothing you send is shared outside Bechedaw.
              </span>
            </p>
          </div>
        </section>

        {/* Quick links */}
        <section className="container-page py-14 sm:py-18">
          <div className="grid gap-8 lg:grid-cols-[0.75fr_1.25fr] lg:items-start lg:gap-12">
            <div>
              <span className="eyebrow">While you&apos;re here</span>
              <h2 className="mt-4 font-display text-3xl font-bold tracking-[-0.035em] text-brand-plum sm:text-4xl">
                Find what you came for
              </h2>
              <p className="mt-3 max-w-md text-[15px] leading-relaxed text-brand-muted">
                Most questions are answered right on the marketplace. Jump straight to the page
                you need.
              </p>
              <Button asChild className={`${PRIMARY} mt-6`}>
                <Link href="/listings">
                  Browse listings
                  <ArrowRight
                    className="size-4 transition-transform duration-300 group-hover:translate-x-0.5"
                    aria-hidden
                  />
                </Link>
              </Button>
            </div>

            <ul className="grid gap-3.5 sm:grid-cols-3">
              {QUICK_LINKS.map((link) => {
                const Icon = link.icon;
                return (
                  <li key={link.href} className="h-full">
                    <Link
                      href={link.href}
                      className="group flex h-full flex-col rounded-[1.4rem] border border-brand-border bg-brand-surface p-5 transition-[border-color,box-shadow] duration-300 hover:border-brand-violet/45 hover:shadow-[0_1px_2px_rgba(36,19,47,0.04),0_28px_60px_-36px_rgba(36,19,47,0.55)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
                    >
                      <span
                        className="grid size-10 place-items-center rounded-xl bg-brand-cream text-brand-violet transition-colors duration-300 group-hover:bg-brand-lime group-hover:text-brand-plum"
                        aria-hidden
                      >
                        <Icon className="size-[18px]" />
                      </span>
                      <h3 className="mt-4 font-display text-[1.05rem] font-semibold tracking-[-0.015em] text-brand-plum">
                        {link.title}
                      </h3>
                      <p className="mt-1.5 flex-1 text-[13px] leading-relaxed text-brand-muted">
                        {link.text}
                      </p>
                      <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-brand-violet">
                        Open
                        <ArrowRight
                          className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5"
                          aria-hidden
                        />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
