import type { ReactNode } from "react";
import { Sparkles, type LucideIcon } from "lucide-react";

interface AuthPoint {
  icon: LucideIcon;
  title: string;
  text: string;
}

interface AuthShellProps {
  eyebrow: string;
  title: string;
  description: string;
  points: AuthPoint[];
  children: ReactNode;
}

/**
 * Two-column auth layout: editorial brand panel on the left (desktop),
 * form panel on the right. Shared by /login and /register.
 */
export function AuthShell({ eyebrow, title, description, points, children }: AuthShellProps) {
  return (
    <div className="relative overflow-hidden bg-brand-cream">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(var(--brand-border)_1.4px,transparent_1.4px)] [background-size:26px_26px] opacity-60 [mask-image:linear-gradient(to_bottom,black,transparent_70%)]"
      />

      <div className="container-page relative py-8 sm:py-12 lg:py-16">
        <div className="grid overflow-hidden rounded-[2rem] border border-brand-border bg-brand-surface shadow-[0_1px_2px_rgba(36,19,47,0.04),0_40px_80px_-48px_rgba(36,19,47,0.45)] lg:grid-cols-[0.95fr_1fr]">
          {/* Brand panel */}
          <aside className="relative hidden overflow-hidden bg-brand-plum p-10 text-brand-cream lg:flex lg:flex-col lg:justify-between xl:p-12">
            <div
              aria-hidden
              className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full border-[36px] border-brand-lime/[0.08]"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute -bottom-24 -left-16 size-64 rounded-full border-[30px] border-white/[0.05]"
            />

            <div className="relative">
              <span className="eyebrow-dark">
                <Sparkles className="size-3.5" aria-hidden />
                {eyebrow}
              </span>
              <h2 className="mt-6 font-display text-[2.1rem] font-bold leading-[1.05] tracking-[-0.035em] text-brand-cream xl:text-[2.5rem]">
                {title}
              </h2>
              <p className="mt-4 max-w-md text-[15px] leading-relaxed text-brand-cream/70">
                {description}
              </p>

              <ul className="mt-9 space-y-5">
                {points.map((point) => {
                  const Icon = point.icon;
                  return (
                    <li key={point.title} className="flex items-start gap-3.5">
                      <span
                        className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-lime text-brand-plum"
                        aria-hidden
                      >
                        <Icon className="size-[18px]" />
                      </span>
                      <div>
                        <p className="font-display text-[15px] font-semibold tracking-[-0.01em] text-brand-cream">
                          {point.title}
                        </p>
                        <p className="mt-0.5 text-[13px] leading-relaxed text-brand-cream/65">
                          {point.text}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>

            <p className="relative mt-10 inline-flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-lime/80">
              <span className="size-1.5 rounded-full bg-brand-lime" aria-hidden />
              Bechedaw.com — community marketplace
            </p>
          </aside>

          {/* Form panel */}
          <div className="flex items-center p-6 sm:p-10 lg:p-12 xl:p-14">
            <div className="mx-auto w-full max-w-[440px]">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
