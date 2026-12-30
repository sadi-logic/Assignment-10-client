"use client";

import { useState, type PointerEvent, type RefObject } from "react";
import { motion, useReducedMotion, type Transition } from "motion/react";
import { Sparkles } from "lucide-react";
import { EASE_IN_OUT } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** Rounded vertical price tag with a circular cut-out near the top. */
const TAG_BODY_PATH =
  "M13 18 H51 A7 7 0 0 1 58 25 V77 A7 7 0 0 1 51 84 H13 A7 7 0 0 1 6 77 V25 A7 7 0 0 1 13 18 Z M32 24.4 A3.6 3.6 0 1 0 32 31.6 A3.6 3.6 0 1 0 32 24.4 Z";

const IDLE_SWING = { rotate: [0, -5.5, 4.5, -3, 2, 0] };
const IDLE_SWING_TRANSITION: Transition = {
  duration: 2.4,
  times: [0, 0.18, 0.38, 0.58, 0.78, 1],
  ease: "easeInOut",
  repeat: Infinity,
  repeatDelay: 5.6,
};

const REST_TRANSITION: Transition = { duration: 0.28, ease: EASE_IN_OUT };
const FLIP_SPRING: Transition = { type: "spring", stiffness: 320, damping: 24, mass: 0.62 };
const HOVER_SPRING: Transition = { type: "spring", stiffness: 420, damping: 26, mass: 0.6 };

interface PriceTagLauncherProps {
  onOpen: () => void;
  buttonRef: RefObject<HTMLButtonElement | null>;
}

/**
 * Hanging "Ask" price tag used as the floating launcher.
 * Idle: a small swing sequence about every 8 seconds.
 * Hover/keyboard focus: flips to reveal "Deals?" using Motion 3D transforms.
 */
export function PriceTagLauncher({ onOpen, buttonRef }: PriceTagLauncherProps) {
  const reduceMotion = useReducedMotion();
  const [flipped, setFlipped] = useState(false);

  const handlePointerEnter = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType !== "touch") setFlipped(true);
  };

  const handlePointerLeave = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType !== "touch") setFlipped(false);
  };

  return (
    <motion.button
      ref={buttonRef}
      type="button"
      onClick={onOpen}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      onFocus={() => setFlipped(true)}
      onBlur={() => setFlipped(false)}
      whileHover={reduceMotion ? undefined : { scale: 1.06, y: -2 }}
      whileTap={reduceMotion ? undefined : { scale: 0.96 }}
      transition={HOVER_SPRING}
      aria-label="Open Bechedaw Assistant"
      aria-haspopup="dialog"
      // Explicit so Motion doesn't conditionally inject tabIndex from whileTap,
      // which would desync SSR and reduced-motion clients during hydration.
      tabIndex={0}
      className="group relative block size-full rounded-[1.25rem] outline-none focus-visible:outline-2 focus-visible:outline-offset-[7px] focus-visible:outline-brand-violet"
    >
      <motion.span
        className="relative block size-full"
        style={{ transformOrigin: "50% 4px" }}
        animate={reduceMotion || flipped ? { rotate: 0 } : IDLE_SWING}
        transition={reduceMotion || flipped ? REST_TRANSITION : IDLE_SWING_TRANSITION}
      >
        <span className="absolute inset-0 block" style={{ perspective: "700px" }}>
          <motion.span
            className="relative block size-full"
            style={{ transformStyle: "preserve-3d" }}
            animate={{ rotateY: flipped ? 180 : 0 }}
            transition={reduceMotion ? { duration: 0 } : FLIP_SPRING}
          >
            <TagFace face="front" />
            <TagFace face="back" />
          </motion.span>
        </span>

        {/* String sits in front of the tag and ends inside the cut-out hole. */}
        <svg
          viewBox="0 0 64 88"
          className="pointer-events-none absolute inset-0 z-20 size-full overflow-visible"
          aria-hidden
          focusable="false"
        >
          <path
            d="M32 4 C31.2 9 32.8 13 32 29"
            fill="none"
            stroke="var(--brand-violet)"
            strokeOpacity="0.8"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <circle cx="32" cy="4" r="1.8" fill="var(--brand-violet)" fillOpacity="0.85" />
        </svg>
      </motion.span>
    </motion.button>
  );
}

function TagFace({ face }: { face: "front" | "back" }) {
  const isBack = face === "back";

  return (
    <span
      aria-hidden
      className="absolute inset-0 block"
      style={{
        backfaceVisibility: "hidden",
        WebkitBackfaceVisibility: "hidden",
        transform: isBack ? "rotateY(180deg)" : undefined,
      }}
    >
      <svg
        viewBox="0 0 64 88"
        className="absolute inset-0 size-full overflow-visible"
        style={{ filter: "drop-shadow(0 5px 5px rgba(36,19,47,0.2))" }}
        aria-hidden
        focusable="false"
      >
        <path
          d={TAG_BODY_PATH}
          fill={isBack ? "var(--brand-lime)" : "var(--brand-plum)"}
          fillRule="evenodd"
        />
        <path
          d={TAG_BODY_PATH}
          fill="none"
          stroke={isBack ? "rgba(36,19,47,0.16)" : "rgba(255,255,255,0.14)"}
          strokeWidth="1"
        />
        <circle
          cx="32"
          cy="28"
          r="4.4"
          fill="none"
          stroke={isBack ? "rgba(36,19,47,0.32)" : "rgba(248,245,239,0.42)"}
          strokeWidth="1.1"
        />
      </svg>

      <span className="absolute inset-x-[6px] bottom-[4px] top-[36px] flex flex-col items-center justify-center">
        <span
          className={cn(
            "font-display text-[13.5px] font-bold leading-none tracking-[-0.02em]",
            isBack ? "text-brand-plum" : "text-brand-cream"
          )}
        >
          {isBack ? "Deals?" : "Ask AI"}
        </span>
        <span
          className={cn(
            "mt-1.5 h-[2px] w-4 rounded-full",
            isBack ? "bg-brand-plum/35" : "bg-brand-lime"
          )}
        />
        <span
          className={cn(
            "mt-1 font-mono text-[8px] font-semibold leading-none",
            isBack ? "text-brand-plum/70" : "text-brand-lime/90"
          )}
        >
          ৳
        </span>
      </span>
    </span>
  );
}

const MINI_TAG_FILLS = ["var(--brand-plum)", "var(--brand-violet)", "var(--brand-lime)"] as const;
const MINI_TAG_MARKS = ["var(--brand-cream)", "var(--brand-cream)", "var(--brand-plum)"] as const;
const MINI_SWING = { rotate: [0, -16, 12, -8, 5, 0] };

function MiniHangingTag({ tone }: { tone: 0 | 1 | 2 }) {
  return (
    <svg
      width="13"
      height="22"
      viewBox="0 0 13 22"
      className="block overflow-visible"
      aria-hidden
      focusable="false"
    >
      <path
        d="M3 6.5 H10 A1.6 1.6 0 0 1 11.6 8.1 V18.4 A1.6 1.6 0 0 1 10 20 H3 A1.6 1.6 0 0 1 1.5 18.4 V8.1 A1.6 1.6 0 0 1 3 6.5 Z M6.5 8.6 A1 1 0 1 0 6.5 10.6 A1 1 0 1 0 6.5 8.6 Z"
        fill={MINI_TAG_FILLS[tone]}
        fillRule="evenodd"
      />
      <path
        d="M6.5 1 V9.6"
        fill="none"
        stroke="var(--brand-violet)"
        strokeWidth="1"
        strokeLinecap="round"
      />
      <circle cx="6.5" cy="1" r="1" fill="var(--brand-violet)" />
      <path
        d="M3.7 14.2 H9.3"
        fill="none"
        stroke={MINI_TAG_MARKS[tone]}
        strokeWidth="1.15"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Three tiny hanging tags that swing sequentially while the assistant thinks. */
export function ThinkingPriceTags() {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.2, ease: EASE_IN_OUT }}
      className="flex items-start gap-2.5"
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      <span
        className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-xl bg-brand-plum text-brand-lime"
        aria-hidden
      >
        <Sparkles className="size-4" />
      </span>
      <div className="inline-flex items-center gap-2.5 rounded-[1.1rem] rounded-tl-md border border-brand-border bg-brand-cream/70 px-3.5 py-2.5 text-[12px] text-brand-muted">
        <span className="flex h-6 items-start gap-1.5" aria-hidden>
          {([0, 1, 2] as const).map((tone) => (
            <motion.span
              key={tone}
              className="block"
              style={{ transformOrigin: "50% 1px" }}
              animate={reduceMotion ? { rotate: 0 } : MINI_SWING}
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : {
                      duration: 1.35,
                      delay: tone * 0.16,
                      times: [0, 0.2, 0.38, 0.56, 0.76, 1],
                      ease: "easeInOut",
                      repeat: Infinity,
                      repeatDelay: 0.2,
                    }
              }
            >
              <MiniHangingTag tone={tone} />
            </motion.span>
          ))}
        </span>
        <span>Finding the best deals...</span>
      </div>
    </motion.div>
  );
}
