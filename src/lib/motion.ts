import type { Transition, Variants } from "motion/react";

/**
 * Bechedaw motion system
 * ----------------------
 * Single source of truth for timing, easing, viewport triggers and reusable
 * variants. Only transform/opacity are animated so animations stay on the
 * compositor thread.
 */

/** Primary "out-expo"-style ease used for entrances and hover feedback. */
export const EASE_OUT = [0.22, 1, 0.36, 1] as const;
export const EASE_IN_OUT = [0.65, 0, 0.35, 1] as const;

export const DURATION = {
  xs: 0.16,
  fast: 0.22,
  base: 0.45,
  reveal: 0.65,
  hero: 0.6,
  image: 1.1,
} as const;

/** Stagger timing shared by hero copy, category grids and card lists. */
export const STAGGER = {
  tight: 0.06,
  base: 0.09,
  relaxed: 0.12,
} as const;

/** Reveal-on-scroll viewport config — plays once, never repeats. */
export const VIEWPORT = { once: true, amount: 0.2 } as const;
export const VIEWPORT_EARLY = { once: true, amount: 0.1 } as const;

/** Reusable tween factory. */
export const tween = (duration: number = DURATION.base, delay = 0): Transition => ({
  duration,
  delay,
  ease: EASE_OUT,
});

/** Spring used only for small, tactile feedback (heart, tap). */
export const TAP_SPRING: Transition = {
  type: "spring",
  stiffness: 520,
  damping: 24,
  mass: 0.6,
};

/* ------------------------------------------------------------------ */
/* Entrance variants                                                   */
/* ------------------------------------------------------------------ */

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: tween(DURATION.base) },
};

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 22 },
  visible: { opacity: 1, y: 0, transition: tween(DURATION.reveal) },
};

export const fadeUpSmall: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: tween(0.5) },
};

export const scaleIn: Variants = {
  hidden: { opacity: 0, scale: 0.94 },
  visible: { opacity: 1, scale: 1, transition: tween(0.55) },
};

/** Delayed variant helper for simple reveal delays on siblings. */
export const revealUp = (delay = 0, y = 22): Variants => ({
  hidden: { opacity: 0, y },
  visible: { opacity: 1, y: 0, transition: tween(DURATION.reveal, delay) },
});

/** Parent container that staggers its direct children. */
export const staggerContainer = (
  stagger: number = STAGGER.base,
  delayChildren = 0
): Variants => ({
  hidden: {},
  visible: {
    transition: { staggerChildren: stagger, delayChildren },
  },
});

/** Generic child item used inside `staggerContainer`. */
export const staggerItem: Variants = {
  hidden: { opacity: 0, y: 22 },
  visible: { opacity: 1, y: 0, transition: tween(0.55) },
};

/* ------------------------------------------------------------------ */
/* Hero                                                                */
/* ------------------------------------------------------------------ */

export const heroContainer: Variants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.07, delayChildren: 0.02 },
  },
};

/** Masked line rise: pair with an `overflow-hidden` wrapper. */
export const heroLine: Variants = {
  hidden: { opacity: 0, y: "108%" },
  visible: {
    opacity: 1,
    y: "0%",
    transition: { duration: DURATION.hero, ease: EASE_OUT },
  },
};

/** Lime highlight swipe: pair with `origin-left` so it grows from the left. */
export const heroHighlight: Variants = {
  hidden: { scaleX: 0 },
  visible: {
    scaleX: 1,
    transition: { delay: 0.9, duration: 0.5, ease: EASE_OUT },
  },
};

export const heroCopy: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: tween(0.6) },
};

export const heroCta: Variants = {
  hidden: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0, transition: tween(0.5) },
};

export const heroImageReveal: Variants = {
  hidden: { opacity: 0, scale: 1.06 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: DURATION.image, ease: EASE_OUT },
  },
};

/** Main hero sofa: visible from the start, only its scale eases into place. */
export const heroMainImage: Variants = {
  hidden: { scale: 1.06 },
  visible: {
    scale: 1,
    transition: { duration: DURATION.image, ease: EASE_OUT },
  },
};

/* ------------------------------------------------------------------ */
/* Hover / card interactions                                           */
/* ------------------------------------------------------------------ */

export const cardLift: Variants = {
  rest: { y: 0 },
  hover: { y: -6, transition: tween(0.28) },
};

export const imageZoom: Variants = {
  rest: { scale: 1 },
  hover: { scale: 1.06, transition: tween(0.7) },
};

export const iconWiggle: Variants = {
  rest: { rotate: 0, scale: 1 },
  hover: { rotate: -7, scale: 1.07, transition: tween(0.28) },
};

export const heartPop: Variants = {
  off: { scale: 1, rotate: 0 },
  on: { scale: [1, 1.28, 1], rotate: [0, -8, 0], transition: TAP_SPRING },
};

/** Assistant recommendation cards drop in like freshly hung price tags. */
export const hangDrop: Variants = {
  hidden: { opacity: 0, y: -16, rotate: -1.5 },
  visible: { opacity: 1, y: 0, rotate: 0, transition: tween(0.38) },
};

/* ------------------------------------------------------------------ */
/* Navbar / overlays                                                   */
/* ------------------------------------------------------------------ */

export const dropdownVariants: Variants = {
  hidden: { opacity: 0, y: -8, scale: 0.97 },
  visible: { opacity: 1, y: 0, scale: 1, transition: tween(DURATION.fast) },
  exit: { opacity: 0, y: -6, scale: 0.98, transition: tween(DURATION.xs) },
};

export const iconSwap: Variants = {
  initial: { opacity: 0, rotate: -45, scale: 0.8 },
  animate: { opacity: 1, rotate: 0, scale: 1, transition: tween(DURATION.fast) },
  exit: { opacity: 0, rotate: 45, scale: 0.8, transition: tween(DURATION.xs) },
};

export const mobileMenuVariants: Variants = {
  hidden: { opacity: 0, y: -12 },
  visible: { opacity: 1, y: 0, transition: tween(0.32) },
  exit: { opacity: 0, y: -10, transition: tween(DURATION.fast) },
};

export const mobileMenuItem: Variants = {
  hidden: { opacity: 0, x: -12 },
  visible: { opacity: 1, x: 0, transition: tween(0.3) },
};

export const overlayVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: tween(DURATION.fast) },
  exit: { opacity: 0, transition: tween(DURATION.fast) },
};

export const dialogVariants: Variants = {
  hidden: { opacity: 0, y: 16, scale: 0.97 },
  visible: { opacity: 1, y: 0, scale: 1, transition: tween(0.3) },
  exit: { opacity: 0, y: 10, scale: 0.98, transition: tween(DURATION.fast) },
};

/* ------------------------------------------------------------------ */
/* Hero decorative float (respects reduced motion via MotionConfig)    */
/* ------------------------------------------------------------------ */

export const gentleFloat = (distance = 7, duration = 4.5, delay = 0): Variants => ({
  hidden: {},
  visible: {
    y: [0, -distance, 0],
    transition: {
      duration,
      delay,
      repeat: 2,
      repeatType: "mirror",
      ease: EASE_IN_OUT,
    },
  },
});
