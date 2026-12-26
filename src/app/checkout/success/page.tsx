import type { Metadata } from "next";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { CheckoutSuccess } from "@/components/checkout/checkout-success";

export const metadata: Metadata = {
  title: "Order confirmation",
  robots: { index: false, follow: false },
};

interface CheckoutSuccessPageProps {
  searchParams: Promise<{ session_id?: string | string[] }>;
}

export default async function CheckoutSuccessPage({ searchParams }: CheckoutSuccessPageProps) {
  const params = await searchParams;
  const rawSessionId = Array.isArray(params.session_id)
    ? params.session_id[0]
    : params.session_id;
  const sessionId = typeof rawSessionId === "string" ? rawSessionId.trim() : "";

  return (
    <>
      <SiteHeader />
      <main id="main-content" className="flex-1 bg-brand-cream">
        <div className="relative overflow-hidden">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(var(--brand-border)_1.4px,transparent_1.4px)] [background-size:26px_26px] opacity-60 [mask-image:linear-gradient(to_bottom,black,transparent_88%)]"
          />
          <div className="container-page relative py-12 sm:py-16 lg:py-20">
            <CheckoutSuccess sessionId={sessionId} />
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
