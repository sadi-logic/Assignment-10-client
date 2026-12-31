"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowRight, Eye, EyeOff, LoaderCircle, LogIn, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { safeNextPath } from "@/lib/auth-redirect";
import { authClient, signIn } from "@/lib/auth-client";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Enter your email address.")
    .regex(EMAIL_PATTERN, "Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

type LoginValues = z.infer<typeof loginSchema>;

interface LoginFormProps {
  next?: string | null;
}

function describeSignInError(
  error: { message?: string; code?: string; status?: number } | null
): string {
  if (!error) return "We couldn't log you in. Please try again.";
  if (error.code === "INVALID_EMAIL_OR_PASSWORD" || error.status === 401) {
    return "That email and password don't match. Please try again.";
  }
  if (error.status === 429) {
    return "Too many attempts. Please wait a moment and try again.";
  }
  return error.message?.trim() || "We couldn't log you in. Please try again.";
}

const fieldClass =
  "h-12 rounded-2xl border-brand-border bg-brand-cream/50 px-4 text-[15px] text-brand-plum placeholder:text-brand-muted/70 focus-visible:border-brand-violet focus-visible:bg-brand-surface focus-visible:ring-3 focus-visible:ring-brand-violet/20 aria-invalid:border-destructive/70";

export function LoginForm({ next }: LoginFormProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
    mode: "onTouched",
  });

  const destination = safeNextPath(next) ?? "/";
  const registerHref =
    destination !== "/" ? `/register?next=${encodeURIComponent(destination)}` : "/register";

  const onSubmit = async (values: LoginValues) => {
    setFormError(null);
    try {
      const { error } = await signIn.email({
        email: values.email.trim().toLowerCase(),
        password: values.password,
      });

      if (error) {
        setFormError(describeSignInError(error));
        return;
      }

      const { data: session, error: sessionError } = await authClient.getSession();
      if (sessionError || !session?.user) {
        console.error("[auth] sign-in succeeded but session verification failed", {
          sessionRequestFailed: Boolean(sessionError),
          sessionReturned: Boolean(session?.user),
        });
        setFormError(
          "Your login was accepted, but we couldn't confirm your session. Please try again."
        );
        return;
      }

      window.location.assign(destination);
    } catch {
      setFormError("We couldn't reach the server. Check your connection and try again.");
    }
  };

  return (
    <div>
      <div>
        <span className="eyebrow lg:hidden">Welcome back</span>
        <h1 className="mt-4 font-display text-[1.9rem] font-bold leading-[1.06] tracking-[-0.035em] text-brand-plum lg:mt-0 sm:text-[2.2rem]">
          Welcome back
        </h1>
        <p className="mt-2 text-[15px] leading-relaxed text-brand-muted">
          Log in to your Bechedaw account to pick up right where you left off.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-8 space-y-5">
        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl border border-destructive/25 bg-destructive/8 px-4 py-3 text-sm text-destructive"
          >
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            <p>{formError}</p>
          </div>
        )}

        <div className="space-y-2">
          <Label
            htmlFor="login-email"
            className="text-[13px] font-semibold text-brand-plum"
          >
            Email address
          </Label>
          <Input
            id="login-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@example.com"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "login-email-error" : undefined}
            className={fieldClass}
            {...register("email")}
          />
          {errors.email && (
            <p id="login-email-error" role="alert" className="text-[13px] font-medium text-destructive">
              {errors.email.message}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <Label
              htmlFor="login-password"
              className="text-[13px] font-semibold text-brand-plum"
            >
              Password
            </Label>
          </div>
          <div className="relative">
            <Input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your password"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "login-password-error" : undefined}
              className={`${fieldClass} pr-12`}
              {...register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              className="absolute right-1.5 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-xl text-brand-muted transition-colors hover:bg-brand-cream hover:text-brand-plum focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
            >
              {showPassword ? (
                <EyeOff className="size-[18px]" aria-hidden />
              ) : (
                <Eye className="size-[18px]" aria-hidden />
              )}
            </button>
          </div>
          {errors.password && (
            <p
              id="login-password-error"
              role="alert"
              className="text-[13px] font-medium text-destructive"
            >
              {errors.password.message}
            </p>
          )}
        </div>

        <Button
          type="submit"
          disabled={isSubmitting}
          className="group h-12 w-full rounded-full bg-brand-plum text-[0.95rem] font-semibold text-brand-cream shadow-[0_18px_34px_-18px_rgba(36,19,47,0.75)] hover:bg-brand-plum/95 active:scale-[0.99] disabled:opacity-70"
        >
          {isSubmitting ? (
            <>
              <LoaderCircle className="size-4 animate-spin" aria-hidden />
              Logging in…
            </>
          ) : (
            <>
              <LogIn className="size-4" aria-hidden />
              Log in
              <ArrowRight
                className="size-4 transition-transform duration-300 group-hover:translate-x-0.5"
                aria-hidden
              />
            </>
          )}
        </Button>
      </form>

      <p className="mt-7 text-center text-sm text-brand-muted">
        New to Bechedaw?{" "}
        <Link
          href={registerHref}
          className="font-semibold text-brand-violet underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}
