import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { Hero } from "@/components/home/hero";
import { FeaturedListings } from "@/components/home/featured-listings";
import { HowItWorks } from "@/components/home/how-it-works";
import { CategoriesSection } from "@/components/home/categories-section";
import { WhyChoose } from "@/components/home/why-choose";
import { Testimonials } from "@/components/home/testimonials";
import { SellerCta } from "@/components/home/seller-cta";

export default function Home() {
  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-brand-plum focus:px-5 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-brand-cream"
      >
        Skip to content
      </a>
      <div id="top" aria-hidden />

      <SiteHeader />

      <main id="main-content" className="flex flex-1 flex-col">
        <Hero />
        <FeaturedListings />
        <HowItWorks />
        <CategoriesSection />
        <WhyChoose />
        <Testimonials />
        <SellerCta />
      </main>

      <SiteFooter />
    </>
  );
}
