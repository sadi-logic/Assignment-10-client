import Link from "next/link";
import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  /** `light` renders the wordmark for dark backgrounds. */
  variant?: "dark" | "light";
  /** Optional handler, e.g. to close open navigation menus. */
  onClick?: () => void;
}

export function Logo({ className, variant = "dark", onClick }: LogoProps) {
  return (
    <Link
      href="/"
      onClick={onClick}
      aria-label="Bechedaw.com — home"
      className={cn(
        "group inline-flex shrink-0 items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-violet",
        className
      )}
    >
      <span className="relative grid size-9 place-items-center rounded-[0.7rem] bg-brand-lime text-brand-plum shadow-[0_2px_0_0_var(--brand-plum)] ring-1 ring-brand-plum/10 transition-transform duration-300 group-hover:-rotate-6">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="size-[21px]"
          aria-hidden="true"
        >
          <path
            d="M7 5v14"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M7 12.1c1.1-1.6 3.1-2.1 4.7-1.3 2.1 1 2.8 3.6 1.6 5.5-1.1 1.7-3.4 2-5 .9-.7-.5-1.2-1.1-1.5-1.8"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span
        className={cn(
          "font-display text-[1.3rem] font-bold leading-none tracking-[-0.045em]",
          variant === "light" ? "text-brand-cream" : "text-brand-plum"
        )}
      >
        bechedaw
        <span
          className={cn(
            variant === "light" ? "text-brand-lime" : "text-brand-violet"
          )}
        >
          .com
        </span>
      </span>
    </Link>
  );
}
