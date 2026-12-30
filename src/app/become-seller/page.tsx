import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  Clock3,
  FileText,
  Handshake,
  Package,
  Send,
  ShieldCheck,
  Store,
  Tag,
  Undo2,
  UserCheck,
  XCircle,
} from "lucide-react";
import { BecomeSellerForm } from "@/components/seller/become-seller-form";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Reveal } from "@/components/motion/reveal";
import { StatusBadge } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { formatListingDate } from "@/lib/format";
import { getMyApplicationForUser, getSessionUser } from "@/lib/dashboard";

export const metadata: Metadata = {
  title: "Become a Seller",
  description:
    "Apply to sell on Bechedaw.com. Get verified by our admin team, then list pre-loved electronics, furniture, fashion and more for buyers in your community.",
};

const STEPS = [
  {
    number: "01",
    title: "Send your application",
    text: "Share your shop name, what you plan to sell and an NID number or verification document.",
    icon: Send,
  },
  {
    number: "02",
    title: "Admin review",
    text: "A moderator checks every application and either approves it or tells you exactly what to change.",
    icon: ShieldCheck,
  },
  {
    number: "03",
    title: "List your items",
    text: "Add photos, price, condition and location. New and edited listings are re-checked before going live.",
    icon: Package,
  },
  {
    number: "04",
    title: "Sell locally",
    text: "Approved sellers can publish straight away and manage paid orders from their seller dashboard, with buyers checking out securely through Stripe.",
    icon: Handshake,
  },
] as const;

const TIPS = [
  {
    title: "Pick a clear shop name",
    text: "It's the first thing buyers and moderators see — keep it short, specific and memorable.",
    icon: Tag,
  },
  {
    title: "Describe what you really sell",
    text: "Pre-loved electronics, furniture, fashion or books — a specific description builds trust with buyers.",
    icon: FileText,
  },
  {
    title: "Have your document ready",
    text: "Your NID number or a link to a verification document helps us keep the marketplace safe.",
    icon: BadgeCheck,
  },
] as const;

const PANEL_CLASS =
  "rounded-[1.7rem] border border-brand-border bg-brand-surface p-6 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_36px_72px_-44px_rgba(36,19,47,0.5)] sm:p-8";

const PRIMARY_BUTTON =
  "group h-12 rounded-full bg-brand-plum px-5 text-sm font-semibold text-brand-cream shadow-[0_18px_34px_-18px_rgba(36,19,47,0.75)] hover:bg-brand-plum/95";
const OUTLINE_BUTTON =
  "h-12 rounded-full border-brand-border bg-brand-surface px-5 text-sm font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-cream hover:text-brand-plum";

function DetailRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 border-b border-brand-border/70 pb-3 last:border-0 last:pb-0">
      <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
        {label}
      </dt>
      <dd className="break-words text-sm leading-relaxed text-brand-plum">{value}</dd>
    </div>
  );
}

export default async function BecomeSellerPage() {
  const user = await getSessionUser();
  const application =
    user && user.role !== "admin" ? await getMyApplicationForUser(user.id) : null;

  const firstName = user?.name?.trim().split(/\s+/)[0] ?? "";
  const sellerStatus =
    user?.role === "seller"
      ? (user.sellerStatus ?? application?.status ?? "pending")
      : null;

  const canApply = Boolean(user && user.role !== "admin");
  const showPendingReview =
    user?.role === "seller" && sellerStatus === "pending" && Boolean(application);
  const showReapply = user?.role === "seller" && sellerStatus === "rejected";
  const showApproved = user?.role === "seller" && sellerStatus === "approved";
  const showForm =
    canApply && !showPendingReview && !showReapply && !showApproved;

  return (
    <>
      <SiteHeader />

      <main id="main-content" className="flex-1 bg-brand-cream">
        <section className="relative overflow-hidden">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(var(--brand-border)_1.4px,transparent_1.4px)] [background-size:26px_26px] opacity-70 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]"
          />

          <div className="container-page relative pb-16 pt-7 sm:pb-20 sm:pt-9">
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
                  Become a Seller
                </li>
              </ol>
            </nav>

            <div className="mt-7 grid gap-9 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-start lg:gap-12">
              {/* Editorial pitch */}
              <div className="lg:pt-3">
                <span className="eyebrow">
                  <Store className="size-3.5" aria-hidden />
                  Sell on Bechedaw
                </span>
                <h1 className="mt-5 font-display text-[2.35rem] font-bold leading-[1.03] tracking-[-0.045em] text-brand-plum sm:text-5xl lg:text-[3.35rem]">
                  Your pre-loved things deserve a{" "}
                  <span className="relative isolate inline-block">
                    <span
                      aria-hidden
                      className="absolute inset-x-0 bottom-1 h-3 rounded-full bg-brand-lime/85 sm:bottom-1.5 sm:h-3.5"
                    />
                    <span className="relative">second home.</span>
                  </span>
                </h1>
                <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-brand-muted sm:text-base">
                  Join a community of verified sellers. Apply once, get reviewed by our
                  admin team, then list your pre-loved items for buyers across Bangladesh
                  — with every listing checked before it goes live.
                </p>

                <ul className="mt-7 space-y-3.5">
                  {[
                    "Free to apply — every shop is reviewed by our admin team",
                    "Full control to create, edit and remove your own listings",
                    "Moderated listings, so buyers shop with confidence",
                  ].map((point) => (
                    <li key={point} className="flex items-start gap-3 text-[15px] text-brand-plum">
                      <CheckCircle2
                        className="mt-0.5 size-[18px] shrink-0 text-brand-violet"
                        aria-hidden
                      />
                      <span className="leading-relaxed">{point}</span>
                    </li>
                  ))}
                </ul>

                {canApply ? (
                  <p className="mt-8 text-sm text-brand-muted">
                    Already approved?{" "}
                    <Link
                      href="/dashboard/seller"
                      className="font-semibold text-brand-violet underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
                    >
                      Go to your seller dashboard
                    </Link>
                  </p>
                ) : null}
              </div>

              {/* State-aware application panel */}
              <div className="min-w-0">
                {!user ? (
                  <div className={PANEL_CLASS}>
                    <span className="eyebrow">
                      <UserCheck className="size-3.5" aria-hidden />
                      Seller application
                    </span>
                    <h2 className="mt-4 font-display text-[1.7rem] font-semibold leading-tight tracking-[-0.03em] text-brand-plum">
                      Sign in to apply
                    </h2>
                    <p className="mt-2.5 text-[15px] leading-relaxed text-brand-muted">
                      Applications are linked to your Bechedaw account, so you can track
                      your review status and manage your shop in one place.
                    </p>
                    <div className="mt-6 flex flex-col gap-2.5">
                      <Button asChild className={PRIMARY_BUTTON}>
                        <Link href="/login?next=/become-seller">
                          Log in to apply
                          <ArrowRight
                            className="size-4 transition-transform duration-300 group-hover:translate-x-0.5"
                            aria-hidden
                          />
                        </Link>
                      </Button>
                      <Button asChild variant="outline" className={OUTLINE_BUTTON}>
                        <Link href="/register?next=/become-seller">Create an account</Link>
                      </Button>
                    </div>
                    <p className="mt-4 text-xs leading-relaxed text-brand-muted">
                      Creating an account takes less than a minute. Buyer accounts can
                      apply for a shop straight after signing up.
                    </p>
                  </div>
                ) : user.role === "admin" ? (
                  <div className={PANEL_CLASS}>
                    <span className="eyebrow">
                      <ShieldCheck className="size-3.5" aria-hidden />
                      Admin account
                    </span>
                    <h2 className="mt-4 font-display text-[1.7rem] font-semibold leading-tight tracking-[-0.03em] text-brand-plum">
                      You&apos;re signed in as an admin
                    </h2>
                    <p className="mt-2.5 text-[15px] leading-relaxed text-brand-muted">
                      Admin accounts don&apos;t apply to sell. Head to the admin console to
                      review seller applications and moderate marketplace listings.
                    </p>
                    <div className="mt-6 flex flex-col gap-2.5">
                      <Button asChild className={PRIMARY_BUTTON}>
                        <Link href="/dashboard/admin">
                          Open admin console
                          <ArrowRight
                            className="size-4 transition-transform duration-300 group-hover:translate-x-0.5"
                            aria-hidden
                          />
                        </Link>
                      </Button>
                      <Button asChild variant="outline" className={OUTLINE_BUTTON}>
                        <Link href="/dashboard/admin/sellers">Review seller applications</Link>
                      </Button>
                    </div>
                  </div>
                ) : showApproved ? (
                  <div className={PANEL_CLASS}>
                    <span className="eyebrow">
                      <BadgeCheck className="size-3.5" aria-hidden />
                      Approved seller
                    </span>
                    <h2 className="mt-4 font-display text-[1.7rem] font-semibold leading-tight tracking-[-0.03em] text-brand-plum">
                      Your shop is live{firstName ? `, ${firstName}` : ""}.
                    </h2>
                    <p className="mt-2.5 text-[15px] leading-relaxed text-brand-muted">
                      {user.businessDescription ||
                        application?.businessDescription ||
                        "You're approved to list items on Bechedaw."}
                    </p>
                    <dl className="mt-5 space-y-3 rounded-2xl bg-brand-cream p-4">
                      <DetailRow
                        label="Shop name"
                        value={
                          user.businessName || application?.businessName || "Your shop"
                        }
                      />
                      <DetailRow label="Status" value={<StatusBadge status="approved" />} />
                    </dl>
                    <div className="mt-6 flex flex-col gap-2.5">
                      <Button asChild className={PRIMARY_BUTTON}>
                        <Link href="/dashboard/seller">
                          Go to seller dashboard
                          <ArrowRight
                            className="size-4 transition-transform duration-300 group-hover:translate-x-0.5"
                            aria-hidden
                          />
                        </Link>
                      </Button>
                      <Button asChild variant="outline" className={OUTLINE_BUTTON}>
                        <Link href="/dashboard/seller/listings/new">Create a listing</Link>
                      </Button>
                    </div>
                  </div>
                ) : showPendingReview && application ? (
                  <div className={PANEL_CLASS}>
                    <span className="eyebrow">
                      <Clock3 className="size-3.5" aria-hidden />
                      Application received
                    </span>
                    <h2 className="mt-4 font-display text-[1.7rem] font-semibold leading-tight tracking-[-0.03em] text-brand-plum">
                      We&apos;re reviewing your shop
                    </h2>
                    <p className="mt-2.5 text-[15px] leading-relaxed text-brand-muted">
                      Thanks{firstName ? `, ${firstName}` : ""}. Our admin team is checking
                      your details. You can start listing as soon as you&apos;re approved —
                      this page and your dashboard will update automatically.
                    </p>
                    <dl className="mt-5 space-y-3 rounded-2xl bg-brand-cream p-4">
                      <DetailRow label="Shop name" value={application.businessName} />
                      <DetailRow
                        label="What you'll sell"
                        value={application.businessDescription}
                      />
                      <DetailRow
                        label="NID / document"
                        value={
                          application.documentLegacy
                            ? "Uploaded to the old storage (can't be opened)"
                            : application.documentUploaded
                              ? "Uploaded document (private)"
                              : application.nidOrDocument
                        }
                      />
                      <DetailRow
                        label="Submitted"
                        value={
                          formatListingDate(application.updatedAt ?? application.createdAt ?? "") ||
                          "Just now"
                        }
                      />
                      <DetailRow
                        label="Status"
                        value={<StatusBadge status="pending" />}
                      />
                    </dl>
                    <div className="mt-6 flex flex-col gap-2.5">
                      <Button asChild className={PRIMARY_BUTTON}>
                        <Link href="/dashboard/seller">
                          Go to seller dashboard
                          <ArrowRight
                            className="size-4 transition-transform duration-300 group-hover:translate-x-0.5"
                            aria-hidden
                          />
                        </Link>
                      </Button>
                    </div>
                    <p className="mt-4 text-xs leading-relaxed text-brand-muted">
                      Details can&apos;t be edited while an application is under review.
                    </p>
                  </div>
                ) : showReapply ? (
                  <div className="space-y-5">
                    <div className="relative overflow-hidden rounded-[1.7rem] border border-[#fecdca] bg-brand-surface p-6 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_36px_72px_-44px_rgba(36,19,47,0.5)] sm:p-7">
                      <span className="inline-flex items-center gap-2 rounded-full border border-[#fecdca] bg-[#fef3f2] px-3.5 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#b42318]">
                        <XCircle className="size-3.5" aria-hidden />
                        Needs changes
                      </span>
                      <h2 className="mt-4 font-display text-[1.6rem] font-semibold leading-tight tracking-[-0.03em] text-brand-plum">
                        Your application wasn&apos;t approved
                      </h2>
                      <p className="mt-2.5 text-[15px] leading-relaxed text-brand-muted">
                        An admin reviewed your application and asked for a few changes
                        before you can start selling.
                      </p>
                      <div className="mt-4 rounded-2xl border border-[#fecdca] bg-[#fef3f2]/70 px-4 py-3">
                        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#b42318]">
                          Reason from the reviewer
                        </p>
                        <p className="mt-1 text-sm leading-relaxed text-[#7a271a]">
                          {application?.rejectionReason ||
                            "No reason was provided. Update your details and resubmit."}
                        </p>
                      </div>
                      <div className="mt-5">
                        <Button asChild variant="outline" className={OUTLINE_BUTTON}>
                          <Link href="/dashboard/seller">Go to seller dashboard</Link>
                        </Button>
                      </div>
                    </div>

                    <div className={PANEL_CLASS}>
                      <span className="eyebrow">
                        <Undo2 className="size-3.5" aria-hidden />
                        Update &amp; reapply
                      </span>
                      <h2 className="mt-4 font-display text-[1.6rem] font-semibold leading-tight tracking-[-0.03em] text-brand-plum">
                        Fix the details and resubmit
                      </h2>
                      <p className="mt-2.5 text-[15px] leading-relaxed text-brand-muted">
                        Update your shop details below. Your application goes back into the
                        review queue with a pending status.
                      </p>
                      <BecomeSellerForm
                        key={`${user.id}-reapply`}
                        mode="reapply"
                        hasExistingDocument={
                          application?.documentUploaded === true &&
                          application?.documentLegacy !== true
                        }
                        legacyDocument={application?.documentLegacy === true}
                        defaultValues={{
                          businessName: application?.businessName || user.businessName,
                          businessDescription:
                            application?.businessDescription || user.businessDescription,
                        }}
                      />
                    </div>
                  </div>
                ) : showForm && user ? (
                  <div className={PANEL_CLASS}>
                    <span className="eyebrow">
                      <Store className="size-3.5" aria-hidden />
                      Seller application
                    </span>
                    <h2 className="mt-4 font-display text-[1.7rem] font-semibold leading-tight tracking-[-0.03em] text-brand-plum">
                      {user.role === "seller"
                        ? `One last step${firstName ? `, ${firstName}` : ""}.`
                        : "Apply to become a seller"}
                    </h2>
                    <p className="mt-2.5 text-[15px] leading-relaxed text-brand-muted">
                      {user.role === "seller"
                        ? "Your seller account is ready for review — we just need your shop details before an admin takes a look."
                        : "Tell us about your shop. An admin reviews every application before listings can go live."}
                    </p>
                    <BecomeSellerForm
                      key={`${user.id}-apply`}
                      mode="apply"
                      hasExistingDocument={
                        application?.documentUploaded === true &&
                        application?.documentLegacy !== true
                      }
                      legacyDocument={application?.documentLegacy === true}
                      defaultValues={{
                        businessName: user.businessName,
                        businessDescription: user.businessDescription,
                      }}
                    />
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </section>

        {/* How selling works */}
        <section className="border-y border-brand-border bg-brand-surface/70">
          <div className="container-page py-16 sm:py-20">
            <div className="max-w-2xl">
              <span className="eyebrow">How it works</span>
              <h2 className="mt-4 font-display text-3xl font-bold tracking-[-0.035em] text-brand-plum sm:text-4xl">
                From application to first sale
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-brand-muted">
                Four simple steps stand between you and your first listing on Bechedaw.
              </p>
            </div>

            <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((step, index) => {
                const Icon = step.icon;
                return (
                  <li key={step.number}>
                    <Reveal delay={index * 0.06} className="h-full">
                      <div className="flex h-full flex-col rounded-[1.4rem] border border-brand-border bg-brand-surface p-5 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_18px_40px_-32px_rgba(36,19,47,0.35)]">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[11px] font-semibold tracking-[0.16em] text-brand-violet">
                            {step.number}
                          </span>
                          <span className="grid size-9 place-items-center rounded-xl bg-brand-cream text-brand-violet">
                            <Icon className="size-4" aria-hidden />
                          </span>
                        </div>
                        <h3 className="mt-4 font-display text-lg font-semibold tracking-[-0.02em] text-brand-plum">
                          {step.title}
                        </h3>
                        <p className="mt-1.5 text-sm leading-relaxed text-brand-muted">
                          {step.text}
                        </p>
                      </div>
                    </Reveal>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        {/* Tips */}
        <section className="container-page py-16 sm:py-20">
          <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-start lg:gap-12">
            <div>
              <span className="eyebrow">Before you apply</span>
              <h2 className="mt-4 font-display text-3xl font-bold tracking-[-0.035em] text-brand-plum sm:text-4xl">
                What makes a strong application
              </h2>
              <p className="mt-3 max-w-md text-[15px] leading-relaxed text-brand-muted">
                A complete, honest application is the quickest route to an approved shop.
              </p>
            </div>
            <ul className="grid gap-4 sm:grid-cols-3">
              {TIPS.map((tip, index) => {
                const Icon = tip.icon;
                return (
                  <li key={tip.title}>
                    <Reveal delay={index * 0.06} className="h-full">
                      <div className="flex h-full flex-col rounded-[1.4rem] border border-brand-border bg-brand-surface p-5">
                        <span className="grid size-10 place-items-center rounded-xl bg-brand-plum text-brand-lime">
                          <Icon className="size-[18px]" aria-hidden />
                        </span>
                        <h3 className="mt-4 font-display text-[1.05rem] font-semibold tracking-[-0.02em] text-brand-plum">
                          {tip.title}
                        </h3>
                        <p className="mt-1.5 text-sm leading-relaxed text-brand-muted">{tip.text}</p>
                      </div>
                    </Reveal>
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
