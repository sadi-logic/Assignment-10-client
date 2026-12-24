"use client";

import Link from "next/link";
import { motion } from "motion/react";
import {
  Armchair,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CarFront,
  Dumbbell,
  Guitar,
  Refrigerator,
  Shirt,
  Smartphone,
  type LucideIcon,
} from "lucide-react";
import {
  STAGGER,
  VIEWPORT_EARLY,
  cardLift,
  fadeUp,
  iconWiggle,
  staggerContainer,
  staggerItem,
} from "@/lib/motion";

interface Category {
  name: string;
  slug: string;
  blurb: string;
  icon: LucideIcon;
}

const CATEGORIES: Category[] = [
  { name: "Electronics", slug: "electronics", blurb: "Phones, laptops & audio", icon: Smartphone },
  { name: "Furniture", slug: "furniture", blurb: "Sofas, desks & decor", icon: Armchair },
  { name: "Vehicles", slug: "vehicles", blurb: "Cars, bikes & parts", icon: CarFront },
  { name: "Books", slug: "books", blurb: "Textbooks, novels & more", icon: BookOpen },
  { name: "Fashion", slug: "fashion", blurb: "Clothing, shoes & bags", icon: Shirt },
  {
    name: "Home Appliances",
    slug: "home-appliances",
    blurb: "Fridges, ovens & washers",
    icon: Refrigerator,
  },
  { name: "Sports & Outdoor", slug: "sports-outdoor", blurb: "Fitness, cycling & camping", icon: Dumbbell },
  { name: "Musical Instruments", slug: "musical-instruments", blurb: "Guitars, keys & gear", icon: Guitar },
];

export function CategoriesSection() {
  return (
    <section
      id="categories"
      aria-labelledby="categories-heading"
      className="section-padding relative scroll-mt-20 bg-brand-cream"
    >
      <div className="container-page">
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={VIEWPORT_EARLY}
          className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between"
        >
          <div className="max-w-2xl">
            <span className="eyebrow">Browse by category</span>
            <h2
              id="categories-heading"
              className="mt-5 font-display text-3xl font-bold leading-[1.05] tracking-[-0.035em] text-brand-plum sm:text-4xl lg:text-[2.9rem]"
            >
              Second-hand finds,{" "}
              <span className="relative inline-block">
                <span
                  aria-hidden
                  className="absolute inset-x-[-0.04em] bottom-[0.06em] h-[0.36em] -rotate-[1.1deg] rounded-[0.16em] bg-brand-lime"
                />
                <span className="relative">first-class</span>
              </span>{" "}
              browsing.
            </h2>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-brand-muted">
              Eight curated categories, one neighbourhood marketplace. Pick a shelf and
              start exploring.
            </p>
          </div>

          <Link
            href="/categories"
            className="group inline-flex w-fit shrink-0 items-center gap-2 rounded-full border border-brand-border bg-brand-surface px-5 py-2.5 text-sm font-semibold text-brand-plum transition-colors duration-200 hover:border-brand-plum/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
          >
            View all categories
            <ArrowRight
              className="size-4 transition-transform duration-300 group-hover:translate-x-0.5"
              aria-hidden
            />
          </Link>
        </motion.div>

        <motion.div
          variants={staggerContainer(STAGGER.tight)}
          initial="hidden"
          whileInView="visible"
          viewport={VIEWPORT_EARLY}
          className="mt-10 grid grid-cols-2 gap-3.5 sm:mt-12 sm:gap-4 md:grid-cols-4"
        >
          {CATEGORIES.map((category) => {
            const Icon = category.icon;
            return (
              <motion.div key={category.slug} variants={staggerItem} className="h-full">
                <motion.div
                  initial="rest"
                  animate="rest"
                  whileHover="hover"
                  variants={cardLift}
                  className="h-full"
                >
                  <Link
                    href={`/listings?category=${category.slug}`}
                    className="group flex h-full min-h-[164px] flex-col rounded-[1.5rem] border border-brand-border bg-brand-surface p-5 shadow-[0_1px_2px_rgba(36,19,47,0.03)] transition-[border-color,box-shadow] duration-300 hover:border-brand-violet/30 hover:shadow-[0_26px_50px_-30px_rgba(112,69,163,0.55)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-violet sm:min-h-[176px] sm:p-6"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <motion.span
                        variants={iconWiggle}
                        className="grid size-12 place-items-center rounded-2xl bg-brand-cream text-brand-plum transition-colors duration-300 group-hover:bg-brand-lime"
                        aria-hidden
                      >
                        <Icon className="size-[22px]" />
                      </motion.span>
                      <span
                        className="grid size-8 place-items-center rounded-full border border-brand-border text-brand-plum opacity-0 transition-all duration-300 group-hover:border-brand-plum group-hover:bg-brand-plum group-hover:text-brand-lime group-hover:opacity-100 group-focus-visible:border-brand-plum group-focus-visible:bg-brand-plum group-focus-visible:text-brand-lime group-focus-visible:opacity-100"
                        aria-hidden
                      >
                        <ArrowUpRight className="size-4" />
                      </span>
                    </div>

                    <h3 className="mt-6 font-display text-[1.12rem] font-semibold leading-tight tracking-[-0.02em] text-brand-plum sm:text-[1.18rem]">
                      {category.name}
                    </h3>
                    <p className="mt-auto pt-2 text-[0.8rem] leading-snug text-brand-muted">
                      {category.blurb}
                    </p>
                  </Link>
                </motion.div>
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}
