"use client";

import { useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight, ImageOff } from "lucide-react";
import { DURATION, tween } from "@/lib/motion";
import { cn } from "@/lib/utils";

interface ListingGalleryProps {
  images: string[];
  title: string;
  conditionLabel?: string;
  conditionDot?: string;
}

export function ListingGallery({
  images,
  title,
  conditionLabel,
  conditionDot = "bg-brand-lime",
}: ListingGalleryProps) {
  const [selected, setSelected] = useState(0);
  const lastIndex = Math.max(0, images.length - 1);
  const index = Math.min(selected, lastIndex);
  const active = images[index];
  const hasMultiple = images.length > 1;

  const showPrevious = () => setSelected(index <= 0 ? lastIndex : index - 1);
  const showNext = () => setSelected(index >= lastIndex ? 0 : index + 1);

  if (!active) {
    return (
      <div className="grid aspect-[4/3] w-full place-items-center rounded-[1.75rem] border border-brand-border bg-[#efeaf2] text-brand-muted sm:aspect-[16/11]">
        <div className="flex flex-col items-center gap-2 text-center">
          <ImageOff className="size-8" aria-hidden />
          <p className="text-sm font-medium">No photos were shared for this listing.</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="group/gallery relative overflow-hidden rounded-[1.75rem] border border-brand-border bg-[#efeaf2] shadow-[0_1px_2px_rgba(36,19,47,0.04),0_30px_60px_-38px_rgba(36,19,47,0.5)]">
        <div className="relative aspect-[4/3] w-full sm:aspect-[16/11]">
          <AnimatePresence initial={false}>
            <motion.div
              key={`${active}-${index}`}
              initial={{ opacity: 0, scale: 1.015 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={tween(DURATION.base)}
              className="absolute inset-0"
            >
              <Image
                src={active}
                alt={hasMultiple ? `${title} — photo ${index + 1} of ${images.length}` : title}
                fill
                priority
                sizes="(min-width: 1024px) 760px, 100vw"
                className="object-cover"
              />
            </motion.div>
          </AnimatePresence>
        </div>

        {conditionLabel && (
          <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-brand-cream/95 px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-plum shadow-[0_4px_12px_-6px_rgba(36,19,47,0.45)] backdrop-blur">
            <span className={cn("size-1.5 rounded-full", conditionDot)} aria-hidden />
            {conditionLabel}
          </span>
        )}

        {hasMultiple && (
          <>
            <button
              type="button"
              onClick={showPrevious}
              aria-label="Show previous photo"
              className="absolute left-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full border border-brand-border/80 bg-brand-surface/95 text-brand-plum shadow-[0_10px_24px_-14px_rgba(36,19,47,0.6)] backdrop-blur transition-colors duration-200 hover:border-brand-plum hover:bg-brand-plum hover:text-brand-lime focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
            >
              <ChevronLeft className="size-5" aria-hidden />
            </button>
            <button
              type="button"
              onClick={showNext}
              aria-label="Show next photo"
              className="absolute right-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full border border-brand-border/80 bg-brand-surface/95 text-brand-plum shadow-[0_10px_24px_-14px_rgba(36,19,47,0.6)] backdrop-blur transition-colors duration-200 hover:border-brand-plum hover:bg-brand-plum hover:text-brand-lime focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
            >
              <ChevronRight className="size-5" aria-hidden />
            </button>
            <span className="absolute bottom-4 right-4 rounded-full bg-brand-plum/85 px-2.5 py-1 font-mono text-[11px] font-semibold tracking-[0.08em] text-brand-cream backdrop-blur">
              {index + 1} / {images.length}
            </span>
          </>
        )}
      </div>

      {hasMultiple && (
        <div
          className="no-scrollbar mt-3 flex gap-2.5 overflow-x-auto pb-1"
          role="group"
          aria-label="Listing photos"
        >
          {images.map((image, thumbIndex) => {
            const isActive = thumbIndex === index;
            return (
              <button
                key={`${image}-${thumbIndex}`}
                type="button"
                onClick={() => setSelected(thumbIndex)}
                aria-label={`Show photo ${thumbIndex + 1}`}
                aria-current={isActive ? "true" : undefined}
                className={cn(
                  "relative aspect-[4/3] w-20 shrink-0 overflow-hidden rounded-2xl border-2 transition-[border-color,opacity] duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet sm:w-24",
                  isActive
                    ? "border-brand-plum opacity-100"
                    : "border-transparent opacity-65 hover:opacity-100"
                )}
              >
                <Image src={image} alt="" fill sizes="96px" className="object-cover" />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
