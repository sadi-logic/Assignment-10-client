"use client";

import { useId, useState, type FormEvent } from "react";
import { CheckCircle2, Mail, Send } from "lucide-react";
import { Button } from "@/components/ui/button";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Footer newsletter sign-up (UI only). The form validates the address locally
 * and confirms the subscription in place; no data leaves the browser yet.
 */
export function NewsletterForm() {
  const inputId = useId();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [subscribed, setSubscribed] = useState(false);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = email.trim();
    if (!EMAIL_PATTERN.test(value)) {
      setError("Enter a valid email address, like you@example.com.");
      return;
    }
    setError(null);
    setSubscribed(true);
  };

  if (subscribed) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex items-start gap-3 rounded-2xl border border-brand-lime/30 bg-brand-lime/10 px-4 py-3.5 text-sm leading-relaxed text-brand-cream"
      >
        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-brand-lime" aria-hidden />
        <span>
          <span className="font-semibold text-brand-lime">You&apos;re on the list.</span> We&apos;ll
          send community finds and marketplace updates to{" "}
          <span className="break-all font-medium">{email.trim()}</span>.
        </span>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="w-full">
      <label
        htmlFor={inputId}
        className="mb-2 block font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-lime"
      >
        Newsletter
      </label>
      <p className="mb-3 max-w-md text-sm leading-relaxed text-brand-cream/65">
        Occasional emails about new finds, seller tips and community updates. No spam, unsubscribe
        any time.
      </p>
      <div className="flex flex-col gap-2.5 sm:flex-row">
        <div className="relative min-w-0 flex-1">
          <Mail
            className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-brand-cream/50"
            aria-hidden
          />
          <input
            id={inputId}
            type="email"
            name="newsletter-email"
            inputMode="email"
            autoComplete="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              if (error) setError(null);
            }}
            placeholder="you@example.com"
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${inputId}-error` : undefined}
            className="h-11 w-full rounded-full border border-white/15 bg-white/5 pl-11 pr-4 text-sm text-brand-cream placeholder:text-brand-cream/40 transition-colors focus-visible:border-brand-lime focus-visible:bg-white/10 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-brand-lime/25 aria-invalid:border-[#fca5a5]"
          />
        </div>
        <Button
          type="submit"
          className="group h-11 shrink-0 rounded-full bg-brand-lime px-5 text-sm font-semibold text-brand-plum hover:bg-brand-lime/90"
        >
          Subscribe
          <Send
            className="size-4 transition-transform duration-300 group-hover:translate-x-0.5"
            aria-hidden
          />
        </Button>
      </div>
      {error ? (
        <p
          id={`${inputId}-error`}
          role="alert"
          className="mt-2 text-[13px] font-medium text-[#fca5a5]"
        >
          {error}
        </p>
      ) : null}
    </form>
  );
}
