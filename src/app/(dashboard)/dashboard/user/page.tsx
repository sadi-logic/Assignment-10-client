import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Pencil,
  Search,
  ShoppingBag,
  Store,
} from "lucide-react";
import { BuyerDashboardInsights } from "@/components/buyer/buyer-dashboard-insights";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { DashboardHeader, getInitials } from "@/components/dashboard/ui";
import { BuyerOrdersPreview } from "@/components/orders/buyer-orders-preview";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/dashboard";

export const metadata: Metadata = { title: "Buyer Dashboard" };

const PRIMARY =
  "group h-11 rounded-full bg-brand-plum px-5 text-sm font-semibold text-brand-cream hover:bg-brand-plum/90";
const OUTLINE =
  "h-11 rounded-full border-brand-border bg-brand-surface px-5 text-sm font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-cream hover:text-brand-plum";
const CARD =
  "rounded-[1.5rem] border border-brand-border bg-brand-surface shadow-[0_1px_2px_rgba(36,19,47,0.04),0_24px_56px_-36px_rgba(36,19,47,0.4)]";

const QUICK_LINKS = [
  {
    href: "/listings",
    icon: Search,
    title: "Browse listings",
    text: "Explore admin-approved electronics, furniture, fashion and more from verified sellers across Bangladesh.",
    cta: "Open the marketplace",
  },
  {
    href: "/dashboard/user/orders",
    icon: ShoppingBag,
    title: "My orders",
    text: "Receipts, delivery progress and seller handover updates for every purchase, all in one place.",
    cta: "View my orders",
  },
  {
    href: "/become-seller",
    icon: Store,
    title: "Become a seller",
    text: "Turn pre-loved things into someone else's find — apply for a verified shop reviewed by our admin team.",
    cta: "Apply to sell",
  },
] as const;

export default async function BuyerDashboardPage() {
  const user = await requireRole("user", "/dashboard/user");
  const firstName = user.name.trim().split(/\s+/)[0] ?? "";
  const avatarSrc = user.profileImage || user.image || "";
  const initials = getInitials(user.name);

  return (
    <DashboardShell role="user" user={user}>
      <div className="space-y-6">
        <DashboardHeader
          eyebrow={
            <>
              <ShoppingBag className="size-3.5" aria-hidden />
              Buyer dashboard
            </>
          }
          title={firstName ? `Welcome back, ${firstName}` : "Welcome back"}
          description="Find pre-loved things from verified sellers, keep track of your orders, and keep your contact details up to date for smooth pickups."
          actions={
            <>
              <Button asChild variant="outline" className={OUTLINE}>
                <Link href="/become-seller">Become a seller</Link>
              </Button>
              <Button asChild className={PRIMARY}>
                <Link href="/listings">
                  Browse listings
                  <ArrowRight
                    className="size-4 transition-transform duration-300 group-hover:translate-x-0.5"
                    aria-hidden
                  />
                </Link>
              </Button>
            </>
          }
        />

        {/* Aggregation-backed overview */}
        <BuyerDashboardInsights />

        {/* Quick links */}
        <section aria-labelledby="buyer-quick-links-title">
          <h2 id="buyer-quick-links-title" className="sr-only">
            Quick links
          </h2>
          <ul className="grid gap-3.5 sm:grid-cols-3">
            {QUICK_LINKS.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.href} className="h-full">
                  <Link
                    href={item.href}
                    className={`group flex h-full flex-col p-5 transition-[border-color,box-shadow] duration-300 hover:border-brand-violet/45 hover:shadow-[0_1px_2px_rgba(36,19,47,0.04),0_28px_60px_-36px_rgba(36,19,47,0.55)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet ${CARD}`}
                  >
                    <span className="flex items-start justify-between gap-3">
                      <span
                        className="grid size-11 place-items-center rounded-2xl bg-brand-plum text-brand-lime"
                        aria-hidden
                      >
                        <Icon className="size-5" />
                      </span>
                      <ArrowUpRight
                        className="size-4 text-brand-muted transition-[color,transform] duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-brand-violet"
                        aria-hidden
                      />
                    </span>
                    <h3 className="mt-4 font-display text-[1.15rem] font-semibold tracking-[-0.02em] text-brand-plum">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 flex-1 text-sm leading-relaxed text-brand-muted">
                      {item.text}
                    </p>
                    <span className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand-violet">
                      {item.cta}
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
        </section>

        {/* Account snapshot */}
        <section
          aria-labelledby="buyer-account-title"
          className={`${CARD} p-5 sm:p-6`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2
              id="buyer-account-title"
              className="font-display text-xl font-semibold tracking-[-0.025em] text-brand-plum"
            >
              Account snapshot
            </h2>
            <Button
              asChild
              variant="outline"
              className="h-10 rounded-full border-brand-border bg-brand-surface px-4 text-[13px] font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-cream hover:text-brand-plum"
            >
              <Link href="/dashboard/profile">
                <Pencil className="size-3.5" aria-hidden />
                Edit profile
              </Link>
            </Button>
          </div>

          <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-5">
            <Avatar className="size-14 shrink-0 border border-brand-border">
              {avatarSrc ? <AvatarImage src={avatarSrc} alt="" /> : null}
              <AvatarFallback className="bg-brand-violet text-sm font-semibold text-brand-cream">
                {initials}
              </AvatarFallback>
            </Avatar>

            <div className="min-w-0 flex-1">
              <p className="break-words font-display text-lg font-semibold tracking-[-0.015em] text-brand-plum">
                {user.name || "Bechedaw member"}
              </p>
              <p className="mt-0.5 break-words text-sm text-brand-muted">{user.email}</p>

              <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                <div className="rounded-2xl bg-brand-cream/70 px-4 py-3">
                  <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
                    Phone
                  </dt>
                  <dd className="mt-1 break-words text-brand-plum">
                    {user.phone || "Not added yet"}
                  </dd>
                </div>
                <div className="rounded-2xl bg-brand-cream/70 px-4 py-3">
                  <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
                    Pickup address
                  </dt>
                  <dd className="mt-1 break-words text-brand-plum">
                    {user.address || "Not added yet"}
                  </dd>
                </div>
              </dl>

              <p className="mt-4 text-xs leading-relaxed text-brand-muted">
                Your phone and pickup address help sellers reach you about handovers, and your
                address pre-fills secure checkout.{" "}
                <Link
                  href="/dashboard/profile"
                  className="font-semibold text-brand-violet underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
                >
                  Update your details
                </Link>
                .
              </p>
            </div>
          </div>
        </section>

        {/* Orders preview */}
        <section aria-labelledby="buyer-orders-title" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 px-1">
            <div>
              <h2
                id="buyer-orders-title"
                className="font-display text-xl font-semibold tracking-[-0.025em] text-brand-plum"
              >
                Your orders
              </h2>
              <p className="mt-1 text-sm text-brand-muted">
                Every purchase is tracked from secure payment through seller handover to delivery.
              </p>
            </div>
            <Link
              href="/dashboard/user/orders"
              className="group inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand-violet underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
            >
              Open my orders
              <ArrowRight
                className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5"
                aria-hidden
              />
            </Link>
          </div>
          <BuyerOrdersPreview />
        </section>
      </div>
    </DashboardShell>
  );
}
