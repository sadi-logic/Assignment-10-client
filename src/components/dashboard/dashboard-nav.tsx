"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import {
  Heart,
  LayoutDashboard,
  Package,
  PlusCircle,
  Receipt,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Star,
  Store,
  Tags,
  Users,
  Wallet,
} from "lucide-react";
import type { DashboardRole } from "@/lib/dashboard";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
}

const NAV_BY_ROLE: Record<DashboardRole, NavItem[]> = {
  seller: [
    { href: "/dashboard/seller", label: "Overview", icon: LayoutDashboard, exact: true },
    { href: "/dashboard/seller/listings", label: "My Listings", icon: Package },
    { href: "/dashboard/seller/listings/new", label: "New Listing", icon: PlusCircle },
    { href: "/dashboard/seller/sales", label: "My Sales", icon: ShoppingBag },
    { href: "/dashboard/seller/orders", label: "My Orders", icon: Receipt },
    { href: "/dashboard/seller/wishlist", label: "Wishlist", icon: Heart },
    { href: "/dashboard/seller/reviews", label: "Reviews", icon: Star },
    { href: "/dashboard/seller/payments", label: "Payments", icon: Wallet },
    { href: "/dashboard/profile", label: "Profile Settings", icon: Settings },
  ],
  admin: [
    { href: "/dashboard/admin", label: "Overview", icon: LayoutDashboard, exact: true },
    { href: "/dashboard/admin/users", label: "Users", icon: Users },
    { href: "/dashboard/admin/sellers", label: "Sellers", icon: Store },
    { href: "/dashboard/admin/listings", label: "Moderate Listings", icon: ShieldCheck },
    { href: "/dashboard/admin/categories", label: "Categories", icon: Tags },
    { href: "/dashboard/admin/orders", label: "Orders", icon: ShoppingBag },
    { href: "/dashboard/admin/transactions", label: "Transactions", icon: Wallet },
    { href: "/dashboard/admin/reviews", label: "Reviews", icon: Star },
    { href: "/dashboard/profile", label: "Profile Settings", icon: Settings },
  ],
  user: [
    { href: "/dashboard/user", label: "Overview", icon: LayoutDashboard, exact: true },
    { href: "/dashboard/user/orders", label: "My Orders", icon: ShoppingBag },
    { href: "/dashboard/user/wishlist", label: "Wishlist", icon: Heart },
    { href: "/dashboard/user/reviews", label: "Reviews", icon: Star },
    { href: "/dashboard/user/payments", label: "Payments", icon: Wallet },
    { href: "/become-seller", label: "Become a Seller", icon: Store },
    { href: "/dashboard/profile", label: "Profile Settings", icon: Settings },
  ],
};

function matches(pathname: string, item: NavItem): boolean {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function DashboardNav({ role }: { role: DashboardRole }) {
  const pathname = usePathname();
  const items = NAV_BY_ROLE[role];

  // Highlight only the most specific match (e.g. "New Listing" over "My Listings").
  let activeHref: string | null = null;
  for (const item of items) {
    if (!matches(pathname, item)) continue;
    if (!activeHref || item.href.length > activeHref.length) activeHref = item.href;
  }

  return (
    <nav aria-label={`${role} dashboard`} className="mt-1">
      <ul className="flex gap-1 overflow-x-auto p-1 no-scrollbar lg:flex-col lg:overflow-visible">
        {items.map((item) => {
          const Icon = item.icon;
          const active = item.href === activeHref;
          return (
            <li key={item.href} className="shrink-0 lg:shrink">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-2.5 whitespace-nowrap rounded-xl px-3 py-2.5 text-[13.5px] font-medium transition-[background-color,color] duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet lg:w-full lg:px-3.5",
                  active
                    ? "bg-brand-plum text-brand-cream shadow-[0_12px_24px_-16px_rgba(36,19,47,0.7)]"
                    : "text-brand-plum/80 hover:bg-brand-cream hover:text-brand-plum"
                )}
              >
                <Icon
                  className={cn("size-4 shrink-0", active ? "text-brand-lime" : "text-brand-violet")}
                  aria-hidden
                />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
