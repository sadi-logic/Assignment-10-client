import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

const SIZE_CLASS = {
  sm: "size-3.5",
  md: "size-4",
  lg: "size-5",
} as const;

const GAP_CLASS = {
  sm: "gap-0.5",
  md: "gap-0.5",
  lg: "gap-1",
} as const;

interface StarRatingProps {
  /** Rating from 0 to 5. Fractions render a partially filled star row. */
  value: number;
  size?: keyof typeof SIZE_CLASS;
  className?: string;
  /** Accessible description; defaults to "Rated N out of 5 stars". */
  label?: string;
}

/** Read-only five-star display that works in both server and client components. */
export function StarRating({ value, size = "sm", className, label }: StarRatingProps) {
  const clamped = Math.min(5, Math.max(0, Number.isFinite(value) ? value : 0));
  const percent = (clamped / 5) * 100;
  const starClass = SIZE_CLASS[size];
  const gapClass = GAP_CLASS[size];

  return (
    <span
      role="img"
      aria-label={label ?? `Rated ${Math.round(clamped * 10) / 10} out of 5 stars`}
      className={cn("relative inline-flex w-fit shrink-0 align-middle", className)}
    >
      <span className={cn("flex", gapClass)} aria-hidden>
        {[0, 1, 2, 3, 4].map((index) => (
          <Star
            key={index}
            className={cn(starClass, "text-brand-border")}
            strokeWidth={1.8}
            aria-hidden
          />
        ))}
      </span>
      <span
        className="absolute inset-y-0 left-0 overflow-hidden"
        style={{ width: `${percent}%` }}
        aria-hidden
      >
        <span className={cn("flex w-max", gapClass)}>
          {[0, 1, 2, 3, 4].map((index) => (
            <Star
              key={index}
              className={cn(starClass, "fill-brand-plum text-brand-plum")}
              strokeWidth={1.8}
              aria-hidden
            />
          ))}
        </span>
      </span>
    </span>
  );
}
