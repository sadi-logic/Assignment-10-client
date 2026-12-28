import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Ban,
  Copyright,
  CreditCard,
  Mail,
  MessageSquareText,
  RefreshCw,
  Scale,
  ScrollText,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  UserRoundCheck,
  type LucideIcon,
} from "lucide-react";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description:
    "The rules for buying and selling on Bechedaw.com — accounts, roles, payments through Stripe, seller moderation, reviews, prohibited items and enforcement.",
};

const UPDATED = "29 December 2026";

const INLINE_LINK =
  "font-semibold text-brand-violet underline decoration-brand-violet/40 underline-offset-4 transition-colors hover:text-brand-plum hover:decoration-brand-plum/50";

interface LegalSection {
  id: string;
  icon: LucideIcon;
  title: string;
  content: ReactNode;
}

const SECTIONS: LegalSection[] = [
  {
    id: "acceptance",
    icon: ScrollText,
    title: "Acceptance of these terms",
    content: (
      <>
        <p>
          Bechedaw.com (&ldquo;Bechedaw&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;) is a
          community buy and sell marketplace for pre-loved goods. By creating an account,
          browsing, buying, selling or otherwise using the platform, you agree to these Terms
          &amp; Conditions and to our community rules described below.
        </p>
        <p>
          If you do not agree with any part of these terms, please do not use Bechedaw. You must
          be old enough to enter a binding contract in your country of residence to hold an
          account.
        </p>
      </>
    ),
  },
  {
    id: "accounts",
    icon: UserRoundCheck,
    title: "Accounts and roles",
    content: (
      <>
        <p>
          Every member registers with an email address and password. Accounts start as a{" "}
          <strong className="font-semibold text-brand-plum">buyer</strong>. Buyers can browse
          listings, manage a wishlist, place orders and leave reviews after a delivered order.
        </p>
        <p>
          Members who want to sell apply through{" "}
          <Link href="/become-seller" className={INLINE_LINK}>
            Become a Seller
          </Link>
          . An administrator reviews every application and approves or rejects it. Approved
          sellers can publish listings once each listing has been moderated. Administrators
          manage members, sellers, listings, categories, orders, transactions and reviews.
        </p>
        <p>
          You agree to give accurate information, to keep your login details private and to
          tell us promptly if you believe your account has been misused. You are responsible
          for activity carried out through your account.
        </p>
      </>
    ),
  },
  {
    id: "buying",
    icon: ShoppingBag,
    title: "Buying on Bechedaw",
    content: (
      <>
        <p>
          Listings are created by independent sellers. Prices are shown in Bangladeshi Taka
          (BDT) and are set by the seller. We review new and edited listings before they go
          live, but we do not own the items and cannot guarantee that a description or photo is
          complete — please check the details and ask the seller questions before you pay.
        </p>
        <p>
          When you place an order, you agree to pay the listed price shown at checkout. Payment
          is collected through our payment processor, Stripe. Once a payment succeeds, the order
          is marked as paid and the seller is notified to prepare and ship it.
        </p>
        <p>
          After the seller marks the order as shipped, you can confirm delivery from your
          order page. Confirming delivery lets you leave a verified review, so please only
          confirm once you have received the item. Sellers may also mark an order as delivered
          when they have handed it over.
        </p>
        <p>
          You can buy items as a buyer or as a seller, but you cannot purchase your own
          listings. Orders that are cancelled or refunded no longer count towards the amount
          shown as spent in your dashboard.
        </p>
      </>
    ),
  },
  {
    id: "selling",
    icon: Store,
    title: "Selling on Bechedaw",
    content: (
      <>
        <p>
          Only approved sellers can publish listings. By listing an item you confirm that you
          own it, that it is lawful to sell, that your photos are your own or used with
          permission, and that the description, condition, price and location are accurate.
        </p>
        <p>
          Every listing — and every edit to a published listing — is sent for admin review.
          Administrators may approve, reject (with a reason), feature or remove a listing. If a
          listing is removed it is hidden from buyers, its existing orders and reviews stay on
          record, and the seller is notified.
        </p>
        <p>
          Sellers must ship or hand over paid orders promptly and mark them as shipped so the
          buyer can track progress. Sellers who are suspended keep their buyer tools but
          cannot publish listings or fulfil orders for the duration of the suspension.
        </p>
      </>
    ),
  },
  {
    id: "payments",
    icon: CreditCard,
    title: "Payments, refunds and disputes",
    content: (
      <>
        <p>
          Payments are processed by Stripe, and Bechedaw does not receive or store full card
          numbers. Your payment history and the order&apos;s payment status show when a payment
          was recorded, paid, failed or refunded.
        </p>
        <p>
          If something goes wrong — the item never arrives, arrives damaged or is
          significantly different from the listing — contact the seller first through the order
          and then reach out to us at{" "}
          <a href="mailto:support@bechedaw.com" className={INLINE_LINK}>
            support@bechedaw.com
          </a>
          . Administrators can issue refunds on orders for items that were paid but not
          refunded; refunded amounts are recorded against the transaction and removed from
          the buyer&apos;s total spent.
        </p>
      </>
    ),
  },
  {
    id: "reviews",
    icon: MessageSquareText,
    title: "Reviews and community content",
    content: (
      <>
        <p>
          Only a buyer who has paid for an order and confirmed delivery can leave a review for
          that order, and only once. Reviews reflect the buyer&apos;s own experience and must be
          honest, relevant and free of abusive, discriminatory, defamatory or private
          information.
        </p>
        <p>
          Reviews appear on the listing and on the seller&apos;s shop, and the highest-rated
          written reviews may be shown on the homepage as testimonials. Administrators can
          remove reviews that break these rules; removing a review does not delete the order.
        </p>
      </>
    ),
  },
  {
    id: "prohibited",
    icon: ShieldAlert,
    title: "Prohibited items and conduct",
    content: (
      <>
        <p>You may not use Bechedaw to buy, sell or promote:</p>
        <ul className="list-disc space-y-1.5 pl-5 marker:text-brand-violet">
          <li>illegal, stolen, counterfeit or stolen-goods items;</li>
          <li>
            weapons, ammunition, explosives, drugs, controlled substances, tobacco or
            alcohol;
          </li>
          <li>wildlife, live animals or protected natural products;</li>
          <li>
            recalled or unsafe goods, or items you do not have the legal right to sell;
          </li>
          <li>
            personal data, hacked accounts, account credentials or malicious software;
          </li>
          <li>anything that infringes another person&apos;s intellectual property.</li>
        </ul>
        <p>
          You also agree not to spam, harass, threaten or defraud other members, to attempt to
          move payments off the platform after an order is placed, or to interfere with the
          security or operation of Bechedaw.
        </p>
      </>
    ),
  },
  {
    id: "enforcement",
    icon: Ban,
    title: "Suspension and termination",
    content: (
      <>
        <p>
          Administrators can suspend or ban accounts that break these terms or create risk for
          other members. A suspended seller can still buy but cannot list items or fulfil
          orders, and a banned account cannot sign in, buy or sell. Existing orders, listings
          and reviews are kept on record where needed for safety and payment history.
        </p>
        <p>
          You can stop using Bechedaw at any time. To ask for your account to be closed or
          your data to be corrected, contact us at{" "}
          <a href="mailto:support@bechedaw.com" className={INLINE_LINK}>
            support@bechedaw.com
          </a>
          .
        </p>
      </>
    ),
  },
  {
    id: "intellectual-property",
    icon: Copyright,
    title: "Intellectual property",
    content: (
      <>
        <p>
          The Bechedaw name, logo, design and original content belong to Bechedaw. When you
          post a listing, review, profile photo or shop description, you keep ownership of it
          and give Bechedaw a non-exclusive, royalty-free licence to host, display and resize
          it solely to operate the marketplace.
        </p>
        <p>
          Do not upload photos or text you do not have the right to use. If you believe
          content on Bechedaw infringes your rights, email us with the details and we will
          review it.
        </p>
      </>
    ),
  },
  {
    id: "third-party",
    icon: Sparkles,
    title: "Third-party services and the AI assistant",
    content: (
      <>
        <p>
          Checkout relies on Stripe and the marketplace relies on hosting and database
          providers, whose own terms apply to their services. Our AI shopping assistant
          suggests live listings to help you browse, but suggestions can be incomplete or
          wrong — always check the listing page before you buy.
        </p>
      </>
    ),
  },
  {
    id: "liability",
    icon: Scale,
    title: "Disclaimers and limitation of liability",
    content: (
      <>
        <p>
          Bechedaw is provided on an &ldquo;as is&rdquo; and &ldquo;as available&rdquo; basis. We
          moderate listings and sellers to build trust, but we are not a party to the sale
          between buyer and seller and cannot guarantee an item&apos;s condition, legality or
          fitness for a particular purpose.
        </p>
        <p>
          To the fullest extent permitted by law, Bechedaw is not liable for indirect,
          incidental or consequential losses arising from your use of the marketplace. Nothing
          in these terms limits liability that cannot be limited by law.
        </p>
      </>
    ),
  },
  {
    id: "changes",
    icon: RefreshCw,
    title: "Changes to these terms",
    content: (
      <>
        <p>
          We may update these terms as the marketplace evolves. When we do, we will change the
          &ldquo;last updated&rdquo; date on this page, and significant changes will be
          announced on the site. Continuing to use Bechedaw after an update means you accept
          the revised terms.
        </p>
      </>
    ),
  },
  {
    id: "contact",
    icon: Mail,
    title: "Contact us",
    content: (
      <>
        <p>
          Questions about these terms, a payment, a listing or another member? Email{" "}
          <a href="mailto:support@bechedaw.com" className={INLINE_LINK}>
            support@bechedaw.com
          </a>{" "}
          or use the{" "}
          <Link href="/contact" className={INLINE_LINK}>
            contact page
          </Link>
          . We usually reply within 1–2 business days.
        </p>
      </>
    ),
  },
];

export default function TermsPage() {
  return (
    <>
      <SiteHeader />

      <main id="main-content" className="flex-1 bg-brand-cream">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(var(--brand-border)_1.4px,transparent_1.4px)] [background-size:26px_26px] opacity-70 [mask-image:linear-gradient(to_bottom,black,transparent_88%)]"
          />
          <div className="container-page relative pb-12 pt-7 sm:pb-14 sm:pt-9">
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
                  Terms &amp; Conditions
                </li>
              </ol>
            </nav>

            <div className="mt-8 max-w-3xl">
              <span className="eyebrow">
                <ShieldCheck className="size-3.5" aria-hidden />
                Legal
              </span>
              <h1 className="mt-5 font-display text-[2.4rem] font-bold leading-[1.02] tracking-[-0.045em] text-brand-plum sm:text-5xl lg:text-[3.5rem]">
                Terms &amp; Conditions
              </h1>
              <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-brand-muted sm:text-base">
                Clear rules for buying and selling on Bechedaw.com. These terms cover accounts
                and roles, Stripe payments, seller moderation, reviews, prohibited items and
                what happens when rules are broken.
              </p>
              <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-brand-border bg-brand-surface px-3.5 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-brand-muted">
                <RefreshCw className="size-3" aria-hidden />
                Last updated: {UPDATED}
              </p>
            </div>
          </div>
        </section>

        {/* Body */}
        <section className="border-t border-brand-border bg-brand-surface/60">
          <div className="container-page grid gap-8 py-12 sm:py-16 lg:grid-cols-[minmax(0,244px)_minmax(0,1fr)] lg:gap-12">
            <aside className="lg:sticky lg:top-24 lg:self-start">
              <nav
                aria-label="On this page"
                className="rounded-[1.5rem] border border-brand-border bg-brand-surface p-4 shadow-[0_1px_2px_rgba(36,19,47,0.04)]"
              >
                <p className="px-2 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
                  On this page
                </p>
                <ol className="mt-2 grid gap-0.5 sm:grid-cols-2 lg:grid-cols-1">
                  {SECTIONS.map((section, index) => (
                    <li key={section.id}>
                      <a
                        href={`#${section.id}`}
                        className="flex items-baseline gap-2.5 rounded-xl px-2 py-1.5 text-[13px] font-medium leading-snug text-brand-plum/85 transition-colors hover:bg-brand-cream hover:text-brand-plum focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
                      >
                        <span className="font-mono text-[10px] font-semibold text-brand-violet">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        {section.title}
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            </aside>

            <div className="min-w-0 space-y-4">
              {SECTIONS.map((section, index) => {
                const Icon = section.icon;
                return (
                  <article
                    key={section.id}
                    id={section.id}
                    className="scroll-mt-28 rounded-[1.5rem] border border-brand-border bg-brand-surface p-5 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_24px_56px_-40px_rgba(36,19,47,0.4)] sm:p-7"
                  >
                    <div className="flex items-start gap-4">
                      <span
                        className="hidden size-10 shrink-0 place-items-center rounded-2xl bg-brand-plum text-brand-lime sm:grid"
                        aria-hidden
                      >
                        <Icon className="size-[18px]" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
                          Section {index + 1} of {SECTIONS.length}
                        </p>
                        <h2 className="mt-1 font-display text-xl font-semibold tracking-[-0.02em] text-brand-plum sm:text-2xl">
                          {section.title}
                        </h2>
                        <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-brand-muted">
                          {section.content}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}

              <div className="flex flex-col items-start justify-between gap-4 rounded-[1.5rem] bg-brand-plum p-6 text-brand-cream sm:flex-row sm:items-center sm:p-7">
                <div>
                  <h2 className="font-display text-xl font-semibold tracking-[-0.02em]">
                    Still have a question?
                  </h2>
                  <p className="mt-1.5 max-w-md text-sm leading-relaxed text-brand-cream/70">
                    Our team can help with orders, payments, seller applications or reporting a
                    listing.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  <Button
                    asChild
                    className="group h-11 rounded-full bg-brand-lime px-5 text-sm font-semibold text-brand-plum hover:bg-brand-lime/90"
                  >
                    <Link href="/contact">
                      Contact support
                      <ArrowRight
                        className="size-4 transition-transform duration-300 group-hover:translate-x-0.5"
                        aria-hidden
                      />
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    className="h-11 rounded-full border-white/20 bg-transparent px-5 text-sm font-semibold text-brand-cream hover:border-brand-lime/50 hover:bg-white/5 hover:text-brand-cream"
                  >
                    <Link href="/listings">Browse listings</Link>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
