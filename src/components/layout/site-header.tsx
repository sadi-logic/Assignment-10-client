"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import type { FormEvent } from "react";
import type { LucideIcon } from "lucide-react";
import {
  ArrowUpRight,
  ChevronDown,
  Heart,
  LayoutDashboard,
  LoaderCircle,
  LogIn,
  LogOut,
  Menu,
  Package,
  Receipt,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Star,
  Store,
  Tags,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/brand/logo";
import { NotificationsBell } from "@/components/layout/notifications-bell";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { signOut, useSession } from "@/lib/auth-client";
import { resetWishlist } from "@/lib/wishlist";
import {
  DURATION,
  STAGGER,
  dropdownVariants,
  iconSwap,
  mobileMenuItem,
  mobileMenuVariants,
  staggerContainer,
  tween,
} from "@/lib/motion";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Browse Listings", href: "/listings" },
  { label: "Categories", href: "/categories" },
  { label: "About Us", href: "/about" },
  { label: "Contact", href: "/contact" },
] as const;

interface AccountLink {
  href: string;
  label: string;
  icon: LucideIcon;
}

interface HeaderUser {
  id?: string | null;
  name?: string | null;
  email?: string | null;
  image?: string | null;
  profileImage?: string | null;
  role?: string | null;
  sellerStatus?: string | null;
}

function isActivePath(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function getInitials(name?: string | null) {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function getRoleLabel(role: string, sellerStatus: string) {
  if (role === "admin") return "Admin";
  if (role === "seller") {
    return sellerStatus === "pending" ? "Seller · Pending approval" : "Seller";
  }
  return "Buyer";
}

function buildAccountLinks(role: string): AccountLink[] {
  const dashboardHref =
    role === "admin"
      ? "/dashboard/admin"
      : role === "seller"
        ? "/dashboard/seller"
        : "/dashboard/user";

  const links: AccountLink[] = [
    { href: dashboardHref, label: "Dashboard", icon: LayoutDashboard },
  ];

  if (role === "seller") {
    links.push({ href: "/dashboard/seller/listings", label: "My Listings", icon: Package });
    links.push({ href: "/dashboard/seller/sales", label: "My Sales", icon: ShoppingBag });
    links.push({ href: "/dashboard/seller/orders", label: "My Orders", icon: Receipt });
    links.push({ href: "/dashboard/seller/wishlist", label: "Wishlist", icon: Heart });
    links.push({ href: "/dashboard/seller/reviews", label: "Reviews", icon: Star });
    links.push({ href: "/dashboard/seller/payments", label: "Payments", icon: Wallet });
  } else if (role === "admin") {
    links.push({ href: "/dashboard/admin/users", label: "Members", icon: Users });
    links.push({ href: "/dashboard/admin/sellers", label: "Sellers", icon: Store });
    links.push({ href: "/dashboard/admin/listings", label: "Listings", icon: ShieldCheck });
    links.push({ href: "/dashboard/admin/categories", label: "Categories", icon: Tags });
    links.push({ href: "/dashboard/admin/orders", label: "Orders", icon: ShoppingBag });
    links.push({ href: "/dashboard/admin/transactions", label: "Transactions", icon: Receipt });
    links.push({ href: "/dashboard/admin/reviews", label: "Reviews", icon: Star });
  } else {
    links.push({ href: "/dashboard/user/orders", label: "My Orders", icon: ShoppingBag });
    links.push({ href: "/dashboard/user/wishlist", label: "Wishlist", icon: Heart });
    links.push({ href: "/dashboard/user/reviews", label: "Reviews", icon: Star });
    links.push({ href: "/dashboard/user/payments", label: "Payments", icon: Wallet });
    links.push({ href: "/become-seller", label: "Become a Seller", icon: Store });
  }

  links.push({ href: "/dashboard/profile", label: "Profile Settings", icon: Settings });
  return links;
}

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending } = useSession();

  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const scrolledRef = useRef(false);
  const accountRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const desktopSearchInputRef = useRef<HTMLInputElement>(null);
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);

  const desktopSearchId = useId();
  const mobileSearchId = useId();
  const mobileMenuId = "mobile-menu";

  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, "change", (latest) => {
    const next = latest > 12;
    if (next !== scrolledRef.current) {
      scrolledRef.current = next;
      setScrolled(next);
    }
  });

  const user = (session?.user ?? undefined) as HeaderUser | undefined;
  const role = (user?.role ?? "user").toLowerCase();
  const sellerStatus = (user?.sellerStatus ?? "").toLowerCase();
  const roleLabel = getRoleLabel(role, sellerStatus);
  const accountLinks = user ? buildAccountLinks(role) : [];
  const initials = getInitials(user?.name);
  const avatarSrc = user?.profileImage || user?.image || "";
  const userKey = user ? user.id || user.email || user.name || "member" : "";
  const authNextQuery = `?next=${encodeURIComponent(pathname || "/")}`;

  // Close transient UI whenever the route changes (React's adjust-state-on-prop-change pattern).
  const [prevPathname, setPrevPathname] = useState(pathname);
  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setSearchOpen(false);
    setAccountOpen(false);
    setMenuOpen(false);
  }

  // Lock page scroll while the mobile menu is open.
  useEffect(() => {
    if (!menuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [menuOpen]);

  // Escape closes every open overlay.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setSearchOpen(false);
      setAccountOpen(false);
      setMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Pointer outside closes the search panel / account dropdown.
  useEffect(() => {
    if (!searchOpen && !accountOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (searchOpen && searchRef.current && !searchRef.current.contains(target)) {
        setSearchOpen(false);
      }
      if (accountOpen && accountRef.current && !accountRef.current.contains(target)) {
        setAccountOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [searchOpen, accountOpen]);

  // Move focus into the desktop search field once the panel has mounted.
  useEffect(() => {
    if (!searchOpen) return;
    const timer = window.setTimeout(() => desktopSearchInputRef.current?.focus(), 80);
    return () => window.clearTimeout(timer);
  }, [searchOpen]);

  const submitSearch = (rawValue: string) => {
    const query = rawValue.trim();
    setSearchOpen(false);
    setMenuOpen(false);
    router.push(query ? `/listings?search=${encodeURIComponent(query)}` : "/listings");
  };

  const handleDesktopSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get("search");
    submitSearch(typeof value === "string" ? value : "");
  };

  const handleMobileSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get("search");
    submitSearch(typeof value === "string" ? value : "");
  };

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      const { error } = await signOut();
      if (error) {
        toast.error(error.message || "Couldn't log out. Please try again.");
        return;
      }
      resetWishlist();
      setAccountOpen(false);
      setMenuOpen(false);
      toast.success("You've been logged out.");
      router.push("/");
      router.refresh();
    } catch {
      toast.error("Couldn't log out. Please try again.");
    } finally {
      setSigningOut(false);
    }
  };

  const closeMenus = () => {
    setMenuOpen(false);
    setSearchOpen(false);
    setAccountOpen(false);
  };

  const elevated = scrolled || menuOpen || searchOpen;

  return (
    <motion.header
      initial={{ y: -18, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={tween(DURATION.base)}
      className={cn(
        "sticky top-0 z-50 w-full border-b transition-[background-color,border-color,box-shadow] duration-300",
        elevated
          ? "border-brand-border/80 bg-brand-cream/90 shadow-[0_12px_32px_-24px_rgba(36,19,47,0.55)] backdrop-blur-xl"
          : "border-transparent bg-brand-cream"
      )}
    >
      <div className="container-page relative">
        <div
          className={cn(
            "flex items-center justify-between gap-3 transition-[height] duration-300",
            scrolled ? "h-16 lg:h-[68px]" : "h-[72px] lg:h-[82px]"
          )}
        >
          <Logo onClick={closeMenus} />

          <nav aria-label="Primary" className="hidden items-center lg:flex xl:gap-0.5">
            {NAV_LINKS.map((link) => {
              const active = isActivePath(pathname, link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative whitespace-nowrap rounded-full px-2.5 py-2 text-[13.5px] font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet xl:px-3.5 xl:text-sm",
                    active ? "text-brand-plum" : "text-brand-muted hover:text-brand-plum"
                  )}
                >
                  {link.label}
                  {active && (
                    <motion.span
                      layoutId="nav-active-pill"
                      className="absolute inset-x-2.5 -bottom-0.5 h-[3px] rounded-full bg-brand-lime xl:inset-x-3.5"
                      transition={tween(DURATION.fast)}
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Desktop search toggle + panel */}
            <div ref={searchRef} className="hidden lg:block">
              <button
                type="button"
                onClick={() => {
                  setSearchOpen((open) => !open);
                  setAccountOpen(false);
                }}
                aria-expanded={searchOpen}
                aria-controls={`${desktopSearchId}-panel`}
                aria-label={searchOpen ? "Close search" : "Search listings"}
                className={cn(
                  "grid size-10 place-items-center rounded-full transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet",
                  searchOpen
                    ? "bg-brand-plum text-brand-cream"
                    : "text-brand-plum hover:bg-brand-plum/6"
                )}
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={searchOpen ? "close" : "open"}
                    variants={iconSwap}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    className="grid place-items-center"
                  >
                    {searchOpen ? (
                      <X className="size-[18px]" aria-hidden />
                    ) : (
                      <Search className="size-[18px]" aria-hidden />
                    )}
                  </motion.span>
                </AnimatePresence>
              </button>

              <AnimatePresence>
                {searchOpen && (
                  <motion.div
                    id={`${desktopSearchId}-panel`}
                    key="desktop-search"
                    variants={dropdownVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    className="absolute inset-x-0 top-full pt-1"
                  >
                    <form
                      onSubmit={handleDesktopSearch}
                      role="search"
                      className="flex items-center gap-2 rounded-2xl border border-brand-border bg-brand-surface p-2 shadow-[0_28px_60px_-28px_rgba(36,19,47,0.5)]"
                    >
                      <Search className="ml-2 size-[18px] shrink-0 text-brand-muted" aria-hidden />
                      <label htmlFor={desktopSearchId} className="sr-only">
                        Search listings
                      </label>
                      <input
                        ref={desktopSearchInputRef}
                        id={desktopSearchId}
                        name="search"
                        type="search"
                        autoComplete="off"
                        placeholder="Search bikes, sofas, laptops…"
                        className="h-10 min-w-0 flex-1 bg-transparent text-sm text-brand-plum outline-none placeholder:text-brand-muted"
                      />
                      <Button
                        type="submit"
                        className="h-10 rounded-xl bg-brand-plum px-5 text-sm font-semibold text-brand-cream hover:bg-brand-plum/90"
                      >
                        Search
                      </Button>
                    </form>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Desktop auth area */}
            {isPending ? (
              <span
                aria-hidden
                className="hidden h-10 w-36 animate-pulse rounded-full bg-brand-border/70 lg:block"
              />
            ) : user ? (
              <div className="hidden items-center gap-1 lg:flex">
                <NotificationsBell userKey={userKey} variant="desktop" />
                <div ref={accountRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setAccountOpen((open) => !open);
                    setSearchOpen(false);
                  }}
                  aria-haspopup="menu"
                  aria-expanded={accountOpen}
                  aria-label={`Account menu for ${user.name || "your account"}`}
                  className={cn(
                    "flex items-center gap-2 rounded-full border bg-brand-surface py-1 pl-1.5 pr-2.5 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet",
                    accountOpen
                      ? "border-brand-violet/40 shadow-[0_10px_24px_-18px_rgba(36,19,47,0.55)]"
                      : "border-brand-border hover:border-brand-violet/30"
                  )}
                >
                  <Avatar className="size-8">
                    {avatarSrc ? <AvatarImage src={avatarSrc} alt="" /> : null}
                    <AvatarFallback className="bg-brand-plum text-[11px] font-semibold text-brand-cream">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <ChevronDown
                    className={cn(
                      "size-3.5 text-brand-muted transition-transform duration-200",
                      accountOpen && "rotate-180"
                    )}
                    aria-hidden
                  />
                </button>

                <AnimatePresence>
                  {accountOpen && (
                    <motion.div
                      id="account-menu"
                      key="account-menu"
                      role="menu"
                      aria-label="Account menu"
                      variants={dropdownVariants}
                      initial="hidden"
                      animate="visible"
                      exit="exit"
                      className="absolute right-0 top-[calc(100%+10px)] max-h-[calc(100vh-6.5rem)] w-72 origin-top-right overflow-y-auto rounded-2xl border border-brand-border bg-brand-surface p-2 shadow-[0_28px_64px_-24px_rgba(36,19,47,0.5)]"
                    >
                      <div className="flex items-center gap-3 px-2 pb-2 pt-1.5">
                        <Avatar className="size-10 border border-brand-border">
                          {avatarSrc ? <AvatarImage src={avatarSrc} alt="" /> : null}
                          <AvatarFallback className="bg-brand-plum text-xs font-semibold text-brand-cream">
                            {initials}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="truncate font-display text-sm font-semibold text-brand-plum">
                            {user.name || "Bechedaw member"}
                          </p>
                          <p className="truncate text-xs text-brand-muted">{user.email}</p>
                        </div>
                      </div>
                      <div className="px-2 pb-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-lime/70 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-brand-plum">
                          <ShieldCheck className="size-3" aria-hidden />
                          {roleLabel}
                        </span>
                      </div>

                      <div className="my-1 h-px bg-brand-border" role="none" />

                      <div className="flex flex-col">
                        {accountLinks.map((item) => {
                          const Icon = item.icon;
                          return (
                            <Link
                              key={item.href}
                              href={item.href}
                              role="menuitem"
                              onClick={() => setAccountOpen(false)}
                              className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-medium text-brand-plum transition-colors duration-150 hover:bg-brand-cream focus-visible:bg-brand-cream focus-visible:outline-none"
                            >
                              <Icon className="size-4 text-brand-violet" aria-hidden />
                              {item.label}
                            </Link>
                          );
                        })}
                      </div>

                      <div className="my-1 h-px bg-brand-border" role="none" />

                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleSignOut}
                        disabled={signingOut}
                        className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-medium text-[#b42318] transition-colors duration-150 hover:bg-[#fef3f2] focus-visible:bg-[#fef3f2] focus-visible:outline-none disabled:opacity-60"
                      >
                        {signingOut ? (
                          <LoaderCircle className="size-4 animate-spin" aria-hidden />
                        ) : (
                          <LogOut className="size-4" aria-hidden />
                        )}
                        {signingOut ? "Logging out…" : "Log out"}
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
                </div>
              </div>
            ) : (
              <div className="hidden items-center gap-2 lg:flex">
                <Button
                  asChild
                  variant="ghost"
                  className="h-10 rounded-full px-3 text-sm font-semibold text-brand-plum hover:bg-brand-plum/6 hover:text-brand-plum xl:px-4"
                >
                  <Link href={`/login${authNextQuery}`}>
                    <LogIn className="size-4" aria-hidden />
                    Log in
                  </Link>
                </Button>
                <Button
                  asChild
                  className="h-10 rounded-full bg-brand-plum px-4 text-sm font-semibold text-brand-cream hover:bg-brand-plum/90 xl:px-5"
                >
                  <Link href={`/register${authNextQuery}`}>Get started</Link>
                </Button>
              </div>
            )}

            {/* Mobile menu toggle */}
            <button
              type="button"
              onClick={() => {
                setMenuOpen((open) => !open);
                setAccountOpen(false);
                setSearchOpen(false);
              }}
              aria-expanded={menuOpen}
              aria-controls={mobileMenuId}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              className="grid size-10 place-items-center rounded-full border border-brand-border bg-brand-surface text-brand-plum transition-colors duration-200 hover:border-brand-violet/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet lg:hidden"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={menuOpen ? "close" : "open"}
                  variants={iconSwap}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  className="grid place-items-center"
                >
                  {menuOpen ? (
                    <X className="size-5" aria-hidden />
                  ) : (
                    <Menu className="size-5" aria-hidden />
                  )}
                </motion.span>
              </AnimatePresence>
            </button>
          </div>
        </div>

        {/* Mobile navigation panel */}
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              id={mobileMenuId}
              key="mobile-menu"
              variants={mobileMenuVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="absolute inset-x-0 top-full max-h-[calc(100dvh-72px)] overflow-y-auto border-b border-brand-border bg-brand-cream shadow-[0_36px_70px_-32px_rgba(36,19,47,0.55)] lg:hidden"
            >
              <motion.div
                variants={staggerContainer(STAGGER.tight, 0.04)}
                initial="hidden"
                animate="visible"
                className="container-page flex flex-col gap-5 py-5"
              >
                <motion.form
                  variants={mobileMenuItem}
                  onSubmit={handleMobileSearch}
                  role="search"
                  className="relative"
                >
                  <label htmlFor={mobileSearchId} className="sr-only">
                    Search listings
                  </label>
                  <input
                    ref={mobileSearchInputRef}
                    id={mobileSearchId}
                    name="search"
                    type="search"
                    autoComplete="off"
                    placeholder="Search bikes, sofas, laptops…"
                    className="h-12 w-full rounded-2xl border border-brand-border bg-brand-surface pl-4 pr-12 text-sm text-brand-plum shadow-[0_1px_2px_rgba(36,19,47,0.04)] outline-none placeholder:text-brand-muted focus-visible:border-brand-violet/50 focus-visible:ring-3 focus-visible:ring-brand-violet/15"
                  />
                  <button
                    type="submit"
                    aria-label="Search listings"
                    className="absolute right-1.5 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-xl bg-brand-plum text-brand-cream transition-colors hover:bg-brand-plum/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
                  >
                    <Search className="size-4" aria-hidden />
                  </button>
                </motion.form>

                <nav aria-label="Mobile" className="flex flex-col">
                  {NAV_LINKS.map((link) => {
                    const active = isActivePath(pathname, link.href);
                    return (
                      <motion.div key={link.href} variants={mobileMenuItem}>
                        <Link
                          href={link.href}
                          onClick={() => setMenuOpen(false)}
                          aria-current={active ? "page" : undefined}
                          className={cn(
                            "flex items-center justify-between border-b border-brand-border/70 py-3.5 font-display text-[1.2rem] font-semibold tracking-[-0.02em] transition-colors",
                            active ? "text-brand-plum" : "text-brand-plum/75 hover:text-brand-plum"
                          )}
                        >
                          {link.label}
                          <ArrowUpRight
                            className={cn(
                              "size-4",
                              active ? "text-brand-violet" : "text-brand-muted"
                            )}
                            aria-hidden
                          />
                        </Link>
                      </motion.div>
                    );
                  })}
                </nav>

                {isPending ? (
                  <motion.div
                    variants={mobileMenuItem}
                    aria-hidden
                    className="h-24 animate-pulse rounded-2xl bg-brand-border/60"
                  />
                ) : user ? (
                  <motion.div
                    variants={mobileMenuItem}
                    className="rounded-2xl border border-brand-border bg-brand-surface p-2"
                  >
                    <div className="flex items-center gap-3 px-2 pb-3 pt-2">
                      <Avatar className="size-10 border border-brand-border">
                        {avatarSrc ? <AvatarImage src={avatarSrc} alt="" /> : null}
                        <AvatarFallback className="bg-brand-plum text-xs font-semibold text-brand-cream">
                          {initials}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-display text-sm font-semibold text-brand-plum">
                          {user.name || "Bechedaw member"}
                        </p>
                        <p className="truncate text-xs text-brand-muted">{user.email}</p>
                      </div>
                      <span className="shrink-0 rounded-full bg-brand-lime/70 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-brand-plum">
                        {roleLabel}
                      </span>
                    </div>

                    <div className="border-t border-brand-border/70 pt-1">
                      <NotificationsBell
                        userKey={userKey}
                        variant="inline"
                        onNavigate={() => setMenuOpen(false)}
                      />
                    </div>

                    <div className="flex flex-col">
                      {accountLinks.map((item) => {
                        const Icon = item.icon;
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setMenuOpen(false)}
                            className="flex items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-sm font-medium text-brand-plum transition-colors hover:bg-brand-cream"
                          >
                            <Icon className="size-4 text-brand-violet" aria-hidden />
                            {item.label}
                          </Link>
                        );
                      })}
                    </div>

                    <div className="my-1 h-px bg-brand-border" />

                    <button
                      type="button"
                      onClick={handleSignOut}
                      disabled={signingOut}
                      className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-sm font-medium text-[#b42318] transition-colors hover:bg-[#fef3f2] disabled:opacity-60"
                    >
                      {signingOut ? (
                        <LoaderCircle className="size-4 animate-spin" aria-hidden />
                      ) : (
                        <LogOut className="size-4" aria-hidden />
                      )}
                      {signingOut ? "Logging out…" : "Log out"}
                    </button>
                  </motion.div>
                ) : (
                  <motion.div variants={mobileMenuItem} className="grid grid-cols-2 gap-2.5">
                    <Button
                      asChild
                      variant="outline"
                      className="h-12 rounded-full border-brand-border bg-brand-surface text-sm font-semibold text-brand-plum hover:bg-brand-surface hover:text-brand-plum"
                    >
                      <Link href={`/login${authNextQuery}`} onClick={() => setMenuOpen(false)}>
                        <LogIn className="size-4" aria-hidden />
                        Log in
                      </Link>
                    </Button>
                    <Button
                      asChild
                      className="h-12 rounded-full bg-brand-plum text-sm font-semibold text-brand-cream hover:bg-brand-plum/90"
                    >
                      <Link href={`/register${authNextQuery}`} onClick={() => setMenuOpen(false)}>
                        Get started
                      </Link>
                    </Button>
                  </motion.div>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.header>
  );
}
