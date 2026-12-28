import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Page header                                                         */
/* ------------------------------------------------------------------ */

export function DashboardHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <span className="eyebrow">{eyebrow}</span>
        <h1 className="mt-4 font-display text-[1.9rem] font-bold leading-[1.05] tracking-[-0.035em] text-brand-plum sm:text-[2.3rem]">
          {title}
        </h1>
        {description ? (
          <p className="mt-2.5 max-w-2xl text-[15px] leading-relaxed text-brand-muted">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2.5">{actions}</div>
      ) : null}
    </header>
  );
}

/* ------------------------------------------------------------------ */
/* Status pill                                                         */
/* ------------------------------------------------------------------ */

const STATUS_STYLES: Record<
  string,
  { label: string; className: string; dot: string }
> = {
  pending: {
    label: "Pending review",
    className: "border-brand-violet/20 bg-brand-violet/10 text-brand-violet",
    dot: "bg-brand-violet",
  },
  approved: {
    label: "Approved",
    className: "border-brand-plum/10 bg-brand-lime/60 text-brand-plum",
    dot: "bg-brand-plum",
  },
  active: {
    label: "Live",
    className: "border-brand-plum/10 bg-brand-lime/60 text-brand-plum",
    dot: "bg-brand-plum",
  },
  rejected: {
    label: "Rejected",
    className: "border-[#fecdca] bg-[#fef3f2] text-[#b42318]",
    dot: "bg-[#d92d20]",
  },
  sold: {
    label: "Sold",
    className: "border-transparent bg-brand-plum text-brand-cream",
    dot: "bg-brand-lime",
  },
  removed: {
    label: "Removed",
    className: "border-brand-border bg-brand-cream text-brand-muted",
    dot: "bg-brand-muted",
  },
};

export function StatusBadge({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  const key = status.toLowerCase();
  const meta = STATUS_STYLES[key] ?? {
    label: key ? key.replace(/-/g, " ") : "Unknown",
    className: "border-brand-border bg-brand-cream text-brand-muted",
    dot: "bg-brand-muted",
  };

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em]",
        meta.className,
        className
      )}
    >
      <span className={cn("size-1.5 rounded-full", meta.dot)} aria-hidden />
      {meta.label}
    </span>
  );
}

type PillMeta = { label: string; className: string; dot: string };

const ORDER_STATUS_STYLES: Record<string, PillMeta> = {
  pending: {
    label: "Awaiting payment",
    className: "border-[#f5d9a8] bg-[#fff6e5] text-[#b54708]",
    dot: "bg-[#dc6803]",
  },
  confirmed: {
    label: "Confirmed",
    className: "border-transparent bg-brand-lime/65 text-brand-plum",
    dot: "bg-brand-plum",
  },
  shipped: {
    label: "Shipped",
    className: "border-brand-violet/25 bg-brand-violet/15 text-brand-violet",
    dot: "bg-brand-violet",
  },
  delivered: {
    label: "Delivered",
    className: "border-transparent bg-brand-plum text-brand-cream",
    dot: "bg-brand-lime",
  },
  cancelled: {
    label: "Cancelled",
    className: "border-brand-border bg-brand-cream text-brand-muted",
    dot: "bg-brand-muted",
  },
  refunded: {
    label: "Refunded",
    className: "border-[#fecdca] bg-[#fef3f2] text-[#b42318]",
    dot: "bg-[#d92d20]",
  },
};

const PAYMENT_STATUS_STYLES: Record<string, PillMeta> = {
  pending: {
    label: "Payment pending",
    className: "border-[#f5d9a8] bg-[#fff6e5] text-[#b54708]",
    dot: "bg-[#dc6803]",
  },
  paid: {
    label: "Paid",
    className: "border-transparent bg-brand-lime/65 text-brand-plum",
    dot: "bg-brand-plum",
  },
  unpaid: {
    label: "Unpaid",
    className: "border-brand-border bg-brand-cream text-brand-muted",
    dot: "bg-brand-muted",
  },
  failed: {
    label: "Payment failed",
    className: "border-[#fecdca] bg-[#fef3f2] text-[#b42318]",
    dot: "bg-[#d92d20]",
  },
  refunded: {
    label: "Payment refunded",
    className: "border-[#f5d9a8] bg-[#fff6e5] text-[#b54708]",
    dot: "bg-[#dc6803]",
  },
};

function Pill({ meta, className }: { meta: PillMeta; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em]",
        meta.className,
        className
      )}
    >
      <span className={cn("size-1.5 rounded-full", meta.dot)} aria-hidden />
      {meta.label}
    </span>
  );
}

/** Order lifecycle pill (pending -> confirmed -> shipped -> delivered, or cancelled/refunded). */
export function OrderStatusBadge({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  const key = status.toLowerCase();
  const meta = ORDER_STATUS_STYLES[key] ?? {
    label: key ? key.replace(/-/g, " ") : "Unknown",
    className: "border-brand-border bg-brand-cream text-brand-muted",
    dot: "bg-brand-muted",
  };
  return <Pill meta={meta} className={className} />;
}

/** Payment state pill (paid, unpaid, failed or refunded). */
export function PaymentStatusBadge({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  const key = status.toLowerCase();
  const meta = PAYMENT_STATUS_STYLES[key] ?? {
    label: key ? key.replace(/-/g, " ") : "Unknown",
    className: "border-brand-border bg-brand-cream text-brand-muted",
    dot: "bg-brand-muted",
  };
  return <Pill meta={meta} className={className} />;
}

/* ------------------------------------------------------------------ */
/* Empty / error / locked state panel                                  */
/* ------------------------------------------------------------------ */

type PanelTone = "neutral" | "warning" | "danger" | "success";

const PANEL_TONES: Record<PanelTone, string> = {
  neutral: "bg-brand-cream text-brand-violet",
  warning: "bg-[#fff6e5] text-[#b54708]",
  danger: "bg-[#fef3f2] text-[#b42318]",
  success: "bg-brand-lime/55 text-brand-plum",
};

export function DashboardStatePanel({
  icon: Icon,
  tone = "neutral",
  title,
  text,
  children,
  className,
}: {
  icon: LucideIcon;
  tone?: PanelTone;
  title: ReactNode;
  text: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-[1.6rem] border border-brand-border bg-brand-surface p-6 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_24px_56px_-36px_rgba(36,19,47,0.4)] sm:p-8",
        className
      )}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -right-12 -top-14 size-40 rounded-full border-[20px] border-brand-lime/30"
      />
      <div className="relative flex flex-col gap-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <span
            className={cn(
              "grid size-11 shrink-0 place-items-center rounded-2xl",
              PANEL_TONES[tone]
            )}
            aria-hidden
          >
            <Icon className="size-5" />
          </span>
          <div className="max-w-xl">
            <h2 className="font-display text-lg font-semibold tracking-[-0.02em] text-brand-plum sm:text-xl">
              {title}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-brand-muted">{text}</p>
          </div>
        </div>
        {children ? (
          <div className="flex flex-wrap items-center gap-2.5">{children}</div>
        ) : null}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Stat card                                                           */
/* ------------------------------------------------------------------ */

type StatAccent = "plum" | "lime" | "violet" | "cream";

const STAT_ACCENTS: Record<StatAccent, string> = {
  plum: "bg-brand-plum text-brand-lime",
  lime: "bg-brand-lime text-brand-plum",
  violet: "bg-brand-violet/10 text-brand-violet",
  cream: "bg-brand-cream text-brand-violet",
};

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  accent = "cream",
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon: LucideIcon;
  accent?: StatAccent;
}) {
  return (
    <div className="flex flex-col rounded-[1.35rem] border border-brand-border bg-brand-surface p-4 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_18px_40px_-32px_rgba(36,19,47,0.35)] sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
          {label}
        </p>
        <span
          className={cn("grid size-8 shrink-0 place-items-center rounded-xl", STAT_ACCENTS[accent])}
          aria-hidden
        >
          <Icon className="size-4" />
        </span>
      </div>
      <p className="mt-3 font-display text-[1.9rem] font-bold leading-none tracking-[-0.035em] text-brand-plum">
        {value}
      </p>
      {hint ? <p className="mt-2 text-xs leading-relaxed text-brand-muted">{hint}</p> : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */
/* ------------------------------------------------------------------ */

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export const FIELD_CLASS =
  "h-12 rounded-2xl border-brand-border bg-brand-cream/50 px-4 text-[15px] text-brand-plum placeholder:text-brand-muted/70 focus-visible:border-brand-violet focus-visible:bg-brand-surface focus-visible:ring-3 focus-visible:ring-brand-violet/20 aria-invalid:border-destructive/70";

export const TEXTAREA_CLASS =
  "min-h-28 rounded-2xl border-brand-border bg-brand-cream/50 px-4 py-3 text-[15px] leading-relaxed text-brand-plum placeholder:text-brand-muted/70 focus-visible:border-brand-violet focus-visible:bg-brand-surface focus-visible:ring-3 focus-visible:ring-brand-violet/20 aria-invalid:border-destructive/70";

export const SELECT_TRIGGER_CLASS =
  "h-12 w-full rounded-2xl border-brand-border bg-brand-cream/50 px-4 text-[15px] text-brand-plum focus-visible:border-brand-violet focus-visible:ring-3 focus-visible:ring-brand-violet/20";

/** Compact button skins shared by dashboard actions. */
export const ACTION_BUTTON =
  "h-10 rounded-full bg-brand-plum px-4 text-[13px] font-semibold text-brand-cream hover:bg-brand-plum/90";
export const OUTLINE_BUTTON =
  "h-10 rounded-full border-brand-border bg-brand-surface px-4 text-[13px] font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-cream hover:text-brand-plum";
export const DANGER_BUTTON =
  "h-10 rounded-full border-[#fecdca] bg-[#fef3f2] px-4 text-[13px] font-semibold text-[#b42318] hover:bg-[#fee4e2] hover:text-[#912018]";
