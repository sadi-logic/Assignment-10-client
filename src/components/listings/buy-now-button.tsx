"use client";

import Link from "next/link";
import { ArrowRight, LogIn, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useSession } from "@/lib/auth-client";

interface BuyNowButtonProps {
  listingId: string;
}

/**
 * Purchase call-to-action for the listing detail page.
 * Guests are routed through login (returning to this listing afterwards);
 * signed-in members get the buy action.
 */
export function BuyNowButton({ listingId }: BuyNowButtonProps) {
  const { data: session, isPending } = useSession();
  const next = `/listings/${listingId}`;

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

  return (
    <div className="space-y-3">
      <Button
        type="button"
        onClick={() =>
          toast.info("Checkout is coming soon", {
            description:
              "We're switching on secure payments right now — this listing is still available in the meantime.",
          })
        }
        className="h-12 w-full rounded-full bg-brand-plum px-6 text-[0.95rem] font-semibold text-brand-cream shadow-[0_18px_34px_-18px_rgba(36,19,47,0.75)] hover:bg-brand-plum/95 active:scale-[0.99]"
      >
        <ShoppingBag className="size-4" aria-hidden />
        Buy now
      </Button>
      <p className="text-center text-[13px] text-brand-muted">
        Signed in as{" "}
        <span className="font-semibold text-brand-plum">
          {session.user.name || session.user.email}
        </span>
      </p>
    </div>
  );
}
