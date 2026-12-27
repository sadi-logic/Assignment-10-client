import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight, Store } from "lucide-react";
import { DashboardNav } from "@/components/dashboard/dashboard-nav";
import { getInitials } from "@/components/dashboard/ui";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { DashboardRole } from "@/lib/dashboard";
import { cn } from "@/lib/utils";

export interface DashboardShellUser {
  name: string;
  email: string;
  image?: string | null;
  sellerStatus?: string | null;
  profileImage?: string | null;
}

function roleEyebrow(role: DashboardRole, sellerStatus?: string | null): string {
  if (role === "admin") return "Admin console";
  if (role === "seller") {
    if (sellerStatus === "approved") return "Seller workspace";
    return "Seller onboarding";
  }
  return "Buyer account";
}

function roleLabel(role: DashboardRole, sellerStatus?: string | null): string {
  if (role === "admin") return "Admin";
  if (role === "seller") return sellerStatus === "approved" ? "Approved seller" : "Seller · Pending";
  return "Buyer";
}

/**
 * Shared frame for every `/dashboard/*` page: member summary + role-aware
 * navigation on the left, page content on the right.
 */
export function DashboardShell({
  role,
  user,
  children,
}: {
  role: DashboardRole;
  user: DashboardShellUser;
  children: ReactNode;
}) {
  const avatarSrc = user.profileImage || user.image || "";
  const initials = getInitials(user.name);

  return (
    <div className="relative flex-1 overflow-hidden bg-brand-cream">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[320px] bg-[radial-gradient(var(--brand-border)_1.4px,transparent_1.4px)] [background-size:26px_26px] opacity-60 [mask-image:linear-gradient(to_bottom,black,transparent_90%)]"
      />
      <div className="container-page relative py-7 sm:py-9 lg:py-12">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[262px_minmax(0,1fr)] lg:items-start lg:gap-8">
          <aside className="min-w-0 lg:sticky lg:top-24">
            <div className="rounded-[1.5rem] border border-brand-border bg-brand-surface p-2.5 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_24px_56px_-36px_rgba(36,19,47,0.4)]">
              <div className="hidden items-center gap-3 rounded-[1.15rem] bg-brand-plum p-3.5 text-brand-cream lg:flex">
                <Avatar className="size-11 border border-white/15">
                  {avatarSrc ? <AvatarImage src={avatarSrc} alt="" /> : null}
                  <AvatarFallback className="bg-brand-violet text-xs font-semibold text-brand-cream">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="truncate font-display text-[15px] font-semibold tracking-[-0.01em]">
                    {user.name || "Bechedaw member"}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-lime">
                    <Store className="size-3" aria-hidden />
                    {roleLabel(role, user.sellerStatus)}
                  </p>
                </div>
              </div>

              <p className="hidden px-3.5 pb-1 pt-4 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-brand-muted lg:block">
                {roleEyebrow(role, user.sellerStatus)}
              </p>

              <DashboardNav role={role} />

              <div className="mt-1 hidden border-t border-brand-border px-1 pb-0.5 pt-2.5 lg:block">
                <Link
                  href="/listings"
                  className={cn(
                    "flex items-center justify-between rounded-xl px-2.5 py-2 text-[13px] font-medium text-brand-muted transition-colors hover:bg-brand-cream hover:text-brand-plum"
                  )}
                >
                  Back to marketplace
                  <ArrowUpRight className="size-3.5" aria-hidden />
                </Link>
              </div>
            </div>
          </aside>

          <div className="min-w-0">{children}</div>
        </div>
      </div>
    </div>
  );
}
