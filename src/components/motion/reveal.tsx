"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";
import { revealUp, VIEWPORT } from "@/lib/motion";

interface RevealProps {
  children: ReactNode;
  className?: string;
  /** Delay in seconds. */
  delay?: number;
  /** Initial upward offset in pixels. */
  y?: number;
}

/**
 * Small client wrapper that reveals server-rendered children once on scroll.
 * Keeping this as a wrapper lets sections stay Server Components.
 */
export function Reveal({ children, className, delay = 0, y = 22 }: RevealProps) {
  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="visible"
      viewport={VIEWPORT}
      variants={revealUp(delay, y)}
    >
      {children}
    </motion.div>
  );
}
