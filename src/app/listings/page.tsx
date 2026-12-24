import type { Metadata } from "next";
import { Suspense } from "react";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import {
  ListingsExplorer,
  ListingsExplorerSkeleton,
} from "@/components/listings/listings-explorer";

export const metadata: Metadata = {
  title: "Browse listings",
  description:
    "Browse admin-approved pre-loved listings from verified sellers — filter by category, condition, price and neighbourhood on Bechedaw.com.",
};

export default function ListingsPage() {
  return (
    <>
      <SiteHeader />

      <main id="main-content" className="flex-1">
        <Suspense fallback={<ListingsExplorerSkeleton />}>
          <ListingsExplorer />
        </Suspense>
      </main>

      <SiteFooter />
    </>
  );
}
