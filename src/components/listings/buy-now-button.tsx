"use client";

import { useEffect, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ImageOff,
  LoaderCircle,
  LockKeyhole,
  LogIn,
  MapPin,
  ShieldCheck,
  ShoppingBag,
} from "lucide-react";
import { toast } from "sonner";
import { TEXTAREA_CLASS } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useSession } from "@/lib/auth-client";
import { authFetch, describeApiError, normalizeProfile } from "@/lib/dashboard-api";
import { formatPrice } from "@/lib/format";

interface BuyNowButtonProps {
  listingId: string;
  title?: string;
  price?: number;
  image?: string;
  /** Owner of the listing; sellers can buy others' items but never their own. */
  sellerId?: string;
}

const ADDRESS_MIN = 10;
const ADDRESS_MAX = 500;

/**
 * Purchase call-to-action for the listing detail page.
 * - Guests are routed through login (returning to this listing afterwards).
 * - Buyer accounts (and sellers buying from another shop) open a
 *   delivery-address dialog, create/reuse the pending order and are redirected
 *   to Stripe's hosted Checkout page.
 * - Sellers can't buy their own listing, and admin accounts can't buy.
 */
export function BuyNowButton({
  listingId,
  title,
  price,
  image,
  sellerId,
}: BuyNowButtonProps) {
  const { data: session, isPending } = useSession();
  const router = useRouter();
  const next = `/listings/${listingId}`;

  const role = String(session?.user?.role ?? "user").toLowerCase();
  const userKey = session?.user?.id ?? "";
  const isOwnListing = Boolean(sellerId && userKey && sellerId === userKey);
  const canBuy = (role === "user" || role === "seller") && !isOwnListing;

  const [open, setOpen] = useState(false);
  const [address, setAddress] = useState("");
  const [addressError, setAddressError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [profileAddress, setProfileAddress] = useState<string | null>(null);
  const [profileUserId, setProfileUserId] = useState("");

  // Returning via the browser back button (bfcache) shouldn't leave the button stuck.
  useEffect(() => {
    const onPageShow = () => setSubmitting(false);
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  // A different account signed in on this tab: forget the previous profile address.
  const savedProfileAddress = profileUserId === userKey ? profileAddress : null;

  const loadProfileAddress = async (): Promise<string> => {
    const res = await authFetch<{ profile?: unknown }>("/profile");
    if (!res.ok) return "";
    const profile = normalizeProfile(res.data?.profile ?? res.data);
    const loaded = profile?.address?.trim() ?? "";
    setProfileUserId(userKey);
    setProfileAddress(loaded);
    return loaded;
  };

  const handleOpen = () => {
    const saved = savedProfileAddress;
    setAddressError(null);
    setAddress(saved ?? "");
    setOpen(true);
    if (saved === null) {
      void loadProfileAddress().then((loaded) => {
        setAddress((current) => (current.trim() ? current : loaded));
      });
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const trimmed = address.trim();
    if (trimmed.length < ADDRESS_MIN) {
      setAddressError("Enter your full delivery address (at least 10 characters).");
      return;
    }
    if (trimmed.length > ADDRESS_MAX) {
      setAddressError("Delivery address can be at most 500 characters.");
      return;
    }

    setAddressError(null);
    setSubmitting(true);

    const res = await authFetch<{ checkoutUrl?: string; sessionId?: string }>("/orders", {
      method: "POST",
      body: JSON.stringify({ listingId, shippingAddress: trimmed }),
    });

    if (!res.ok || !res.data?.checkoutUrl) {
      setSubmitting(false);
      if (res.errors.length > 0) {
        setAddressError(res.errors[0].message);
        return;
      }
      if (res.status === 409) {
        setOpen(false);
        toast.error(res.message || "This listing is no longer available.", {
          description: "It may have just been bought by someone else. Taking you back to the marketplace.",
        });
        router.refresh();
        return;
      }
      if (res.status === 401) {
        setOpen(false);
        toast.error("Your session has expired. Please log in again to check out.");
        return;
      }
      toast.error(describeApiError(res, "We couldn't start checkout just now. Please try again."));
      return;
    }

    toast.loading("Opening Stripe secure checkout…", {
      id: "checkout-redirect",
      description: "Complete payment on Stripe to confirm your order.",
    });
    window.location.assign(res.data.checkoutUrl);
  };

  if (isPending) {
    return (
      <div
        aria-hidden
        className="h-12 w-full animate-pulse rounded-full bg-brand-border/70"
      />
    );
  }

  if (!session?.user) {
    return (
      <div className="space-y-3">
        <Button
          asChild
          className="group h-12 w-full rounded-full bg-brand-plum px-6 text-[0.95rem] font-semibold text-brand-cream shadow-[0_18px_34px_-18px_rgba(36,19,47,0.75)] hover:bg-brand-plum/95 active:scale-[0.99]"
        >
          <Link href={`/login?next=${encodeURIComponent(next)}`}>
            <LogIn className="size-4" aria-hidden />
            Log in to buy
            <ArrowRight
              className="size-4 transition-transform duration-300 group-hover:translate-x-0.5"
              aria-hidden
            />
          </Link>
        </Button>
        <p className="text-center text-[13px] text-brand-muted">
          New to Bechedaw?{" "}
          <Link
            href={`/register?next=${encodeURIComponent(next)}`}
            className="font-semibold text-brand-violet underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
          >
            Create a free account
          </Link>
        </p>
      </div>
    );
  }

  if (isOwnListing) {
    return (
      <div className="space-y-3">
        <Button
          type="button"
          disabled
          className="h-12 w-full rounded-full bg-brand-plum/15 px-6 text-[0.95rem] font-semibold text-brand-plum/75 disabled:opacity-100"
        >
          <ShoppingBag className="size-4" aria-hidden />
          This is your listing
        </Button>
        <p className="text-center text-[13px] leading-relaxed text-brand-muted">
          You can&apos;t buy your own listing. Manage it from your{" "}
          <Link
            href="/dashboard/seller/listings"
            className="font-semibold text-brand-violet underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
          >
            seller dashboard
          </Link>
          .
        </p>
      </div>
    );
  }

  if (!canBuy) {
    return (
      <div className="space-y-3">
        <Button
          type="button"
          disabled
          className="h-12 w-full rounded-full bg-brand-plum/15 px-6 text-[0.95rem] font-semibold text-brand-plum/75 disabled:opacity-100"
        >
          <ShoppingBag className="size-4" aria-hidden />
          Checkout is for buyers
        </Button>
        <p className="text-center text-[13px] leading-relaxed text-brand-muted">
          You&apos;re signed in with an admin account. Admin accounts can&apos;t purchase listings.{" "}
          <Link
            href="/dashboard/admin"
            className="font-semibold text-brand-violet underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
          >
            Go to your dashboard
          </Link>
        </p>
      </div>
    );
  }

  const addressFromProfile = Boolean(savedProfileAddress) && address.trim() === savedProfileAddress;
  const previewImage = image ?? "";

  return (
    <div className="space-y-3">
      <Button
        type="button"
        onClick={handleOpen}
        aria-haspopup="dialog"
        className="group h-12 w-full rounded-full bg-brand-plum px-6 text-[0.95rem] font-semibold text-brand-cream shadow-[0_18px_34px_-18px_rgba(36,19,47,0.75)] hover:bg-brand-plum/95 active:scale-[0.99]"
      >
        <ShoppingBag className="size-4" aria-hidden />
        Buy now
        <ArrowRight
          className="size-4 transition-transform duration-300 group-hover:translate-x-0.5"
          aria-hidden
        />
      </Button>
      <p className="text-center text-[13px] text-brand-muted">
        Signed in as{" "}
        <span className="font-semibold text-brand-plum">
          {session.user.name || session.user.email}
        </span>{" "}
        {"\u00b7"} Secure payment via Stripe
      </p>

      <Dialog
        open={open}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && submitting) return;
          setOpen(nextOpen);
        }}
      >
        <DialogContent
          showCloseButton={!submitting}
          className="gap-0 overflow-hidden rounded-[1.6rem] border border-brand-border bg-brand-surface p-0 text-brand-plum shadow-[0_36px_72px_-28px_rgba(36,19,47,0.55)] sm:max-w-lg"
        >
          <div className="px-6 pb-2 pt-6 sm:px-7 sm:pt-7">
            <DialogHeader className="text-left">
              <span className="eyebrow w-fit">
                <LockKeyhole className="size-3.5" aria-hidden />
                Secure checkout
              </span>
              <DialogTitle className="mt-3 font-display text-[1.45rem] font-bold leading-tight tracking-[-0.03em] text-brand-plum">
                Where should this be delivered?
              </DialogTitle>
              <DialogDescription className="mt-1.5 text-sm leading-relaxed text-brand-muted">
                We&apos;ll create your order and take you to Stripe&apos;s secure payment page.
                Nothing is charged until you pay there.
              </DialogDescription>
            </DialogHeader>

            {(title || typeof price === "number") && (
              <div className="mt-5 flex items-center gap-3.5 rounded-2xl border border-brand-border bg-brand-cream/60 p-3">
                <span
                  className="relative grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-[#efeaf2] text-brand-muted"
                  aria-hidden
                >
                  {previewImage ? (
                    <Image
                      src={previewImage}
                      alt=""
                      fill
                      sizes="56px"
                      unoptimized
                      className="object-cover"
                    />
                  ) : (
                    <ImageOff className="size-5" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-semibold text-brand-plum">
                    {title || "Your item"}
                  </span>
                  <span className="mt-0.5 block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-muted">
                    One item {"\u00b7"} Sold as listed
                  </span>
                </span>
                {typeof price === "number" ? (
                  <span className="shrink-0 font-display text-lg font-bold tracking-[-0.02em] text-brand-plum">
                    {formatPrice(price)}
                  </span>
                ) : null}
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit} noValidate className="px-6 pb-6 pt-4 sm:px-7 sm:pb-7">
            <Label
              htmlFor="checkout-shipping-address"
              className="text-[13px] font-semibold text-brand-plum"
            >
              Delivery address
            </Label>
            <div className="relative mt-2">
              <MapPin
                className="pointer-events-none absolute left-3.5 top-3.5 size-4 text-brand-violet"
                aria-hidden
              />
              <Textarea
                id="checkout-shipping-address"
                name="shippingAddress"
                rows={3}
                value={address}
                onChange={(event) => {
                  setAddress(event.target.value);
                  if (addressError) setAddressError(null);
                }}
                maxLength={ADDRESS_MAX}
                autoComplete="street-address"
                placeholder="House, road, area, city"
                aria-invalid={Boolean(addressError)}
                aria-describedby={
                  addressError ? "checkout-address-error" : "checkout-address-hint"
                }
                disabled={submitting}
                className={`${TEXTAREA_CLASS} min-h-24 pl-10`}
              />
            </div>
            {addressError ? (
              <p
                id="checkout-address-error"
                role="alert"
                className="mt-1.5 text-xs font-medium text-[#b42318]"
              >
                {addressError}
              </p>
            ) : (
              <p
                id="checkout-address-hint"
                className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs leading-relaxed text-brand-muted"
              >
                {addressFromProfile ? (
                  <>
                    <span className="inline-flex items-center gap-1 rounded-full bg-brand-lime/55 px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.12em] text-brand-plum">
                      From your profile
                    </span>
                    Edit it for this order if you need to.
                  </>
                ) : (
                  "Enter your full delivery address, including area and city."
                )}
              </p>
            )}

            <div className="mt-4 flex items-start gap-2.5 rounded-2xl bg-brand-cream/80 px-3.5 py-3 text-xs leading-relaxed text-brand-muted">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand-violet" aria-hidden />
              <span>
                Payments are processed by Stripe in Bangladeshi Taka. Your card details never touch
                Bechedaw&apos;s servers.
              </span>
            </div>

            <DialogFooter className="mt-5 flex-col-reverse gap-2 border-0 bg-transparent p-0 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
                disabled={submitting}
                className="h-11 w-full rounded-full border-brand-border bg-brand-surface px-5 text-sm font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-cream hover:text-brand-plum sm:w-auto"
              >
                Keep browsing
              </Button>
              <Button
                type="submit"
                disabled={submitting}
                className="h-11 w-full rounded-full bg-brand-plum px-5 text-sm font-semibold text-brand-cream hover:bg-brand-plum/90 sm:w-auto"
              >
                {submitting ? (
                  <>
                    <LoaderCircle className="size-4 animate-spin" aria-hidden />
                    Opening Stripe Checkout…
                  </>
                ) : (
                  <>
                    <LockKeyhole className="size-4" aria-hidden />
                    Continue to secure payment
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
