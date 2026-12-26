import Link from "next/link";
import { ArrowRight, Receipt } from "lucide-react";
import { DashboardStatePanel } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";

/**
 * Honest empty state for order pages until checkout + order tracking ship in
 * the next milestone. No fake rows or placeholder numbers.
 */
export function OrdersEmpty({
  audience,
}: {
  audience: "buyer" | "seller" | "admin";
}) {
  const copy = {
    buyer: {
      title: "No orders yet",
      text: "When checkout opens, everything you buy will land here — payment status, seller updates and delivery progress in one place.",
    },
    seller: {
      title: "No orders yet",
      text: "When a buyer purchases one of your listings, the order will appear here so you can confirm it, hand it over and mark it delivered.",
    },
    admin: {
      title: "Order oversight is on its way",
      text: "Once checkout is live, this is where you'll monitor payments, step into disputes and follow every order across the marketplace.",
    },
  }[audience];

  return (
    <DashboardStatePanel icon={Receipt} title={copy.title} text={copy.text}>
      <Button
        asChild
        className="group h-11 rounded-full bg-brand-plum px-5 text-sm font-semibold text-brand-cream hover:bg-brand-plum/90"
      >
        <Link href="/listings">
          {audience === "buyer" ? "Start browsing listings" : "Browse marketplace listings"}
          <ArrowRight
            className="size-4 transition-transform duration-300 group-hover:translate-x-0.5"
            aria-hidden
          />
        </Link>
      </Button>
    </DashboardStatePanel>
  );
}
