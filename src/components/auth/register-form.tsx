"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  ArrowRight, Eye, EyeOff, LoaderCircle, ShoppingBag, Store, TriangleAlert, UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import { ImageSourcePicker } from "@/components/dashboard/image-source-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { safeNextPath } from "@/lib/auth-redirect";
import { signUp, useSession } from "@/lib/auth-client";
import {
  authFetch,
  describeApiError,
  uploadAvatarImage,
  validateImageForUpload,
} from "@/lib/dashboard-api";
import { isHttpsImageUrl } from "@/lib/image-url";
import { cn } from "@/lib/utils";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Enter your full name (at least 2 characters).")
      .max(80, "Name can be at most 80 characters."),
    email: z
      .string()
      .trim()
      .min(1, "Enter your email address.")
      .regex(EMAIL_PATTERN, "Enter a valid email address."),
    password: z
      .string()
      .min(6, "Use at least 6 characters.")
      .regex(/[A-Z]/, "Add at least one uppercase letter.")
      .regex(/[a-z]/, "Add at least one lowercase letter."),
    confirmPassword: z.string().min(1, "Confirm your password."),
    role: z.enum(["user", "seller"]),
    profileImage: z
      .string()
      .trim()
      .max(500, "Photo URL can be at most 500 characters.")
      .refine(
        (value) => value === "" || isHttpsImageUrl(value),
        "Photo must be a valid https image URL."
      ),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords don't match.",
  });

type RegisterValues = z.infer<typeof registerSchema>;

const ROLE_OPTIONS = [
  {
    value: "user" as const,
    title: "Buy things",
    text: "Browse and buy from verified sellers.",
    icon: ShoppingBag,
  },
  {
    value: "seller" as const,
    title: "Sell things",
    text: "Apply to list — an admin reviews sellers.",
    icon: Store,
  },
];

interface RegisterFormProps {
  next?: string | null;
}

function describeSignUpError(
  error: { message?: string; code?: string; status?: number } | null
): string {
  if (!error) return "We couldn't create your account. Please try again.";
  if (error.code === "USER_ALREADY_EXISTS" || error.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL") {
    return "An account with this email already exists. Try logging in instead.";
  }
  if (error.status === 429) {
    return "Too many attempts. Please wait a moment and try again.";
  }
  return error.message?.trim() || "We couldn't create your account. Please try again.";
}

const fieldClass =
  "h-12 rounded-2xl border-brand-border bg-brand-cream/50 px-4 text-[15px] text-brand-plum placeholder:text-brand-muted/70 focus-visible:border-brand-violet focus-visible:bg-brand-surface focus-visible:ring-3 focus-visible:ring-brand-violet/20 aria-invalid:border-destructive/70";

export function RegisterForm({ next }: RegisterFormProps) {
  const router = useRouter();
  const { refetch } = useSession();
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [photoError, setPhotoError] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
      role: "user",
      profileImage: "",
    },
    mode: "onTouched",
  });

  const role = useWatch({ control, name: "role" });
  const profileImageValue = useWatch({ control, name: "profileImage" });
  const nextPath = safeNextPath(next);
  const destination = nextPath ?? (role === "seller" ? "/become-seller" : "/");
  const loginHref =
    destination !== "/" ? `/login?next=${encodeURIComponent(destination)}` : "/login";

  useEffect(() => {
    return () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
    };
  }, [photoPreview]);

  const handlePhotoSelected = (file: File) => {
    setPhotoError(null);
    const invalid = validateImageForUpload(file);
    if (invalid) {
      setPhotoError(invalid);
      return;
    }
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
    setValue("profileImage", "", { shouldDirty: true, shouldValidate: true });
  };

  const handlePhotoUrlChange = (next: string) => {
    if (photoFile) setPhotoFile(null);
    if (photoPreview) setPhotoPreview("");
    setPhotoError(null);
    setValue("profileImage", next, { shouldDirty: true, shouldValidate: true });
  };

  const clearPhoto = () => {
    setPhotoFile(null);
    setPhotoPreview("");
    setPhotoError(null);
    setValue("profileImage", "", { shouldDirty: true, shouldValidate: true });
  };

  const onSubmit = async (values: RegisterValues) => {
    setFormError(null);
    setPhotoError(null);
    const selectedFile = photoFile;

    // Sign up first (auto sign-in). A chosen file is uploaded and saved after
    // the account exists; a pasted URL is saved as part of sign-up.
    try {
      const { error } = await signUp.email({
        name: values.name.trim(),
        email: values.email.trim().toLowerCase(),
        password: values.password,
        role: values.role,
        profileImage: selectedFile ? "" : values.profileImage.trim(),
      });

      if (error) {
        setFormError(describeSignUpError(error));
        return;
      }
    } catch {
      setFormError("We couldn't reach the server. Check your connection and try again.");
      return;
    }

    let photoWarning: string | null = null;
    if (selectedFile) {
      try {
        const upload = await uploadAvatarImage(selectedFile);
        if (!upload.ok || !upload.data) {
          const reason =
            upload.status === 401
              ? "we couldn't confirm your session in time"
              : describeApiError(upload, "the upload service didn't respond");
          photoWarning = `Your account was created, but we couldn't upload your photo (${reason}). You can add one anytime from your profile.`;
        } else {
          const saved = await authFetch("/profile", {
            method: "PATCH",
            body: JSON.stringify({
              name: values.name.trim(),
              profileImage: upload.data.url,
            }),
          });
          if (!saved.ok) {
            photoWarning = `Your account was created, but we couldn't save your photo (${describeApiError(
              saved,
              "the profile update failed"
            )}). You can add one anytime from your profile.`;
          }
        }
      } catch {
        photoWarning =
          "Your account was created, but we couldn't upload your photo. You can add one anytime from your profile.";
      }
    }

    // The photo is attached after sign-up, so the session snapshot created by
    // signUp still has the old profileImage. Refresh it before navigating so
    // the header account menu shows the new avatar without a hard reload.
    await refetch();

    if (photoWarning) {
      toast.warning("Account created - photo not saved", {
        description: photoWarning,
        duration: 10000,
      });
    } else if (values.role === "seller") {
      toast.success("Seller account created", {
        description: "Next, add your shop details so an admin can review your application.",
      });
    } else {
      toast.success("Welcome to Bechedaw!", {
        description: "Your buyer account is ready to go.",
      });
    }

    router.push(destination);
    router.refresh();
  };

  return (
    <div>
      <div>
        <span className="eyebrow lg:hidden">Join Bechedaw</span>
        <h1 className="mt-4 font-display text-[1.9rem] font-bold leading-[1.06] tracking-[-0.035em] text-brand-plum lg:mt-0 sm:text-[2.2rem]">
          Create your account
        </h1>
        <p className="mt-2 text-[15px] leading-relaxed text-brand-muted">
          Join the community marketplace — it takes less than a minute.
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

        {/* Role */}
        <fieldset>
          <legend className="text-[13px] font-semibold text-brand-plum">
            I&apos;m here to…
          </legend>
          <div className="mt-2.5 grid grid-cols-2 gap-2.5">
            {ROLE_OPTIONS.map((option) => {
              const Icon = option.icon;
              const active = role === option.value;
              return (
                <label
                  key={option.value}
                  className={cn(
                    "relative flex cursor-pointer flex-col gap-1 rounded-2xl border p-3.5 transition-[border-color,background-color,box-shadow] duration-200 has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-brand-violet/25",
                    active
                      ? "border-brand-plum bg-brand-lime/25 shadow-[0_14px_28px_-22px_rgba(36,19,47,0.65)]"
                      : "border-brand-border bg-brand-cream/40 hover:border-brand-violet/40"
                  )}
                >
                  <input
                    type="radio"
                    value={option.value}
                    className="sr-only"
                    {...register("role")}
                  />
                  <span className="flex items-center gap-2 text-sm font-semibold text-brand-plum">
                    <Icon
                      className={cn("size-4", active ? "text-brand-violet" : "text-brand-muted")}
                      aria-hidden
                    />
                    {option.title}
                  </span>
                  <span className="text-xs leading-snug text-brand-muted">{option.text}</span>
                </label>
              );
            })}
          </div>
          {role === "seller" && (
            <p className="mt-2.5 rounded-xl bg-brand-cream px-3 py-2 text-xs leading-relaxed text-brand-muted">
              Seller accounts start as <strong className="font-semibold text-brand-plum">pending</strong>.
              Once an admin approves your application, you can publish listings.
            </p>
          )}
        </fieldset>

        <div className="space-y-2">
          <Label htmlFor="register-name" className="text-[13px] font-semibold text-brand-plum">
            Full name
          </Label>
          <Input
            id="register-name"
            type="text"
            autoComplete="name"
            placeholder="e.g. Nusrat Jahan"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "register-name-error" : undefined}
            className={fieldClass}
            {...register("name")}
          />
          {errors.name && (
            <p id="register-name-error" role="alert" className="text-[13px] font-medium text-destructive">
              {errors.name.message}
            </p>
          )}
        </div>

        <ImageSourcePicker
          id="register-photo"
          label="Profile photo"
          optional
          value={profileImageValue ?? ""}
          previewSrc={photoPreview}
          onValueChange={handlePhotoUrlChange}
          onFileSelected={handlePhotoSelected}
          disabled={isSubmitting}
          error={photoError ?? errors.profileImage?.message}
          hint="Choose a JPG, PNG or WebP file up to 4 MB, or paste an https image URL. If you upload a file, your account is created first and the photo is attached right after."
          preview="avatar"
          uploadLabel="Upload photo"
          urlPlaceholder="https://images.example.com/me.jpg"
          onRemove={clearPhoto}
        />

        <div className="space-y-2">
          <Label htmlFor="register-email" className="text-[13px] font-semibold text-brand-plum">
            Email address
          </Label>
          <Input
            id="register-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@example.com"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "register-email-error" : undefined}
            className={fieldClass}
            {...register("email")}
          />
          {errors.email && (
            <p id="register-email-error" role="alert" className="text-[13px] font-medium text-destructive">
              {errors.email.message}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="register-password" className="text-[13px] font-semibold text-brand-plum">
            Password
          </Label>
          <div className="relative">
            <Input
              id="register-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Create a password"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={
                errors.password ? "register-password-error" : "register-password-hint"
              }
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
          {errors.password ? (
            <p
              id="register-password-error"
              role="alert"
              className="text-[13px] font-medium text-destructive"
            >
              {errors.password.message}
            </p>
          ) : (
            <p id="register-password-hint" className="text-xs leading-relaxed text-brand-muted">
              At least 6 characters, with one uppercase and one lowercase letter.
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label
            htmlFor="register-confirm"
            className="text-[13px] font-semibold text-brand-plum"
          >
            Confirm password
          </Label>
          <Input
            id="register-confirm"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Repeat your password"
            aria-invalid={Boolean(errors.confirmPassword)}
            aria-describedby={errors.confirmPassword ? "register-confirm-error" : undefined}
            className={fieldClass}
            {...register("confirmPassword")}
          />
          {errors.confirmPassword && (
            <p
              id="register-confirm-error"
              role="alert"
              className="text-[13px] font-medium text-destructive"
            >
              {errors.confirmPassword.message}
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
              {photoFile ? "Creating account & uploading photo…" : "Creating your account…"}
            </>
          ) : (
            <>
              <UserPlus className="size-4" aria-hidden />
              Create account
              <ArrowRight
                className="size-4 transition-transform duration-300 group-hover:translate-x-0.5"
                aria-hidden
              />
            </>
          )}
        </Button>

        <p className="text-center text-xs leading-relaxed text-brand-muted">
          By creating an account you agree to our{" "}
          <Link
            href="/terms"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-brand-violet underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
          >
            Terms &amp; Conditions
          </Link>
          .
        </p>
      </form>

      <p className="mt-7 text-center text-sm text-brand-muted">
        Already have an account?{" "}
        <Link
          href={loginHref}
          className="font-semibold text-brand-violet underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
        >
          Log in
        </Link>
      </p>
    </div>
  );
}
