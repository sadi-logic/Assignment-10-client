import Link from "next/link";
import { ArrowRight, ArrowUp, LogIn } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { NewsletterForm } from "@/components/layout/newsletter-form";
import { Button } from "@/components/ui/button";

const MARKETPLACE_LINKS = [
  { label: "Browse Listings", href: "/listings" },
  { label: "Categories", href: "/categories" },
  { label: "Featured Listings", href: "/#featured" },
  { label: "Become a Seller", href: "/become-seller" },
] as const;

const COMPANY_LINKS = [
  { label: "About Us", href: "/about" },
  { label: "How It Works", href: "/#how-it-works" },
  { label: "AI Shopping Assistant", href: "/assistant" },
  { label: "Contact", href: "/contact" },
  { label: "Terms & Conditions", href: "/terms" },
] as const;

function XIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.451-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117l11.966 15.644Z" />
    </svg>
  );
}

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5.2" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="17.3" cy="6.7" r="1.15" fill="currentColor" />
    </svg>
  );
}

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M13.6 21v-7h2.4l.4-3h-2.8V9.1c0-.9.3-1.5 1.6-1.5h1.5V4.9c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.7V11H8.4v3h2.4v7h2.8Z" />
    </svg>
  );
}

function YoutubeIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="2.5" y="5.5" width="19" height="13" rx="4" stroke="currentColor" strokeWidth="1.8" />
      <path d="M10.2 9.2 15.4 12l-5.2 2.8V9.2Z" fill="currentColor" />
    </svg>
  );
}

const SOCIAL_LINKS = [
  { label: "X", href: "https://x.com", icon: XIcon },
  { label: "Instagram", href: "https://instagram.com", icon: InstagramIcon },
  { label: "Facebook", href: "https://facebook.com", icon: FacebookIcon },
  { label: "YouTube", href: "https://youtube.com", icon: YoutubeIcon },
] as const;

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer id="site-footer" className="relative scroll-mt-20 overflow-hidden bg-brand-plum text-brand-cream">
      {/* Decorative shapes — solid, low-contrast, never behind body copy */}
      <div
        aria-hidden
        className="pointer-events-none absolute -right-24 -top-28 size-80 rounded-full border-[38px] border-white/[0.045]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-28 left-[12%] size-64 rounded-full bg-brand-violet/20 blur-3xl"
      />

      <div className="container-page relative py-16 lg:py-20">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-[1.35fr_0.8fr_0.85fr_1.1fr] lg:gap-10">
          {/* Brand */}
          <div className="col-span-2 lg:col-span-1">
            <Logo variant="light" />
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-brand-cream/65">
              A community-first marketplace for buying and selling pre-loved goods — with
              verified sellers, admin-moderated listings, secure payments and real buyer
              reviews.
            </p>
            <ul className="mt-6 flex items-center gap-2.5">
              {SOCIAL_LINKS.map(({ label, href, icon: Icon }) => (
                <li key={label}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Bechedaw on ${label}`}
                    className="grid size-10 place-items-center rounded-full border border-white/12 text-brand-cream/75 transition-colors duration-200 hover:border-brand-lime hover:bg-brand-lime hover:text-brand-plum focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-lime"
                  >
                    <Icon className="size-[17px]" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Marketplace */}
          <nav aria-label="Marketplace">
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-lime">
              Marketplace
            </h2>
            <ul className="mt-5 flex flex-col gap-3.5">
              {MARKETPLACE_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-brand-cream/70 transition-colors duration-200 hover:text-brand-lime focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-lime"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Company */}
          <nav aria-label="Company">
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-lime">
              Company
            </h2>
            <ul className="mt-5 flex flex-col gap-3.5">
              {COMPANY_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-brand-cream/70 transition-colors duration-200 hover:text-brand-lime focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-lime"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Account CTA */}
          <div className="col-span-2 lg:col-span-1">
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-lime">
              Join the marketplace
            </h2>
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-brand-cream/65">
              Create a free account to shop verified sellers, track your orders and list
              your own pre-loved items.
            </p>
            <div className="mt-6 flex flex-col gap-2.5 sm:max-w-xs">
              <Button
                asChild
                className="group h-11 rounded-full bg-brand-lime px-5 text-sm font-semibold text-brand-plum hover:bg-brand-lime/90"
              >
                <Link href="/register">
                  Create free account
                  <ArrowRight
                    className="size-4 transition-transform duration-300 group-hover:translate-x-0.5"
                    aria-hidden
                  />
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                className="h-11 rounded-full border-white/15 bg-transparent px-5 text-sm font-semibold text-brand-cream hover:border-brand-lime/50 hover:bg-white/5 hover:text-brand-cream"
              >
                <Link href="/login">
                  <LogIn className="size-4" aria-hidden />
                  Log in
                </Link>
              </Button>
            </div>
          </div>
        </div>

        {/* Newsletter */}
        <div className="mt-14 rounded-[1.6rem] border border-white/10 bg-white/[0.04] p-6 sm:p-7">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:items-center lg:gap-10">
            <div>
              <h2 className="font-display text-2xl font-semibold tracking-[-0.025em] text-brand-cream">
                Good finds, straight to your inbox.
              </h2>
              <p className="mt-2 max-w-sm text-sm leading-relaxed text-brand-cream/65">
                Join the Bechedaw newsletter for fresh listings, seller stories and community
                updates.
              </p>
            </div>
            <NewsletterForm />
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-6 text-xs text-brand-cream/55 sm:flex-row sm:items-center">
          <p>
            © {year} Bechedaw.com. All rights reserved.{" "}
            <Link
              href="/terms"
              className="ml-1 text-brand-cream/70 underline-offset-4 transition-colors hover:text-brand-lime hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-lime"
            >
              Terms &amp; Conditions
            </Link>
          </p>
          <p className="hidden items-center gap-2 md:inline-flex">
            <span className="size-1.5 rounded-full bg-brand-lime" aria-hidden />
            Buy local. Sell local. Community-first.
          </p>
          <a
            href="#top"
            className="inline-flex items-center gap-2 rounded-full border border-white/15 px-3.5 py-1.5 font-medium text-brand-cream/80 transition-colors duration-200 hover:border-brand-lime hover:text-brand-lime focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-lime"
          >
            Back to top
            <ArrowUp className="size-3.5" aria-hidden />
          </a>
        </div>
      </div>
    </footer>
  );
}
