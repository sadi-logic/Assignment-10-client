"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Camera,
  LoaderCircle,
  RefreshCw,
  RotateCcw,
  Save,
  TriangleAlert,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  DashboardStatePanel,
  FIELD_CLASS,
  TEXTAREA_CLASS,
  getInitials,
} from "@/components/dashboard/ui";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useSession } from "@/lib/auth-client";
import {
  UPLOAD_ACCEPT,
  authFetch,
  describeApiError,
  normalizeProfile,
  uploadAvatarImage,
  validateImageForUpload,
  type MemberProfile,
} from "@/lib/dashboard-api";

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

const profileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(80, "Name can be at most 80 characters."),
  phone: z
    .string()
    .trim()
    .max(24, "Phone number can be at most 24 characters.")
    .refine(
      (value) => value === "" || /^[+0-9()\-\s]{6,24}$/.test(value),
      "Enter a valid phone number (digits, spaces, + or -)."
    ),
  address: z.string().trim().max(200, "Address can be at most 200 characters."),
  profileImage: z
    .string()
    .trim()
    .max(500, "Photo URL can be at most 500 characters.")
    .refine(
      (value) => value === "" || isHttpUrl(value),
      "Photo must be a valid http(s) image URL."
    ),
  businessName: z
    .string()
    .trim()
    .max(80, "Business name can be at most 80 characters.")
    .refine(
      (value) => value === "" || value.length >= 2,
      "Business name must be at least 2 characters."
    ),
  businessDescription: z
    .string()
    .trim()
    .max(600, "Business description can be at most 600 characters."),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

interface LoadState {
  key: string;
  profile: MemberProfile | null;
  error: string | null;
}

function toFormValues(profile: MemberProfile): ProfileFormValues {
  return {
    name: profile.name,
    phone: profile.phone,
    address: profile.address,
    profileImage: profile.profileImage,
    businessName: profile.businessName,
    businessDescription: profile.businessDescription,
  };
}

const PRIMARY =
  "h-11 rounded-full bg-brand-plum px-5 text-sm font-semibold text-brand-cream shadow-[0_18px_34px_-18px_rgba(36,19,47,0.75)] hover:bg-brand-plum/95";
const OUTLINE =
  "h-11 rounded-full border-brand-border bg-brand-surface px-5 text-sm font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-cream hover:text-brand-plum";

/**
 * Keep existing field registrations (and their DOM refs) when resetting.
 * A plain reset() clears react-hook-form's internal field registry and relies
 * on register() running again + ref callbacks re-attaching on the next render;
 * with the React Compiler memoizing those props, the registered inputs can be
 * left detached, so typed values stop reaching the form state.
 */
const RESET_OPTIONS = { keepFieldsRef: true } as const;

function FieldError({ id, children }: { id: string; children: string | undefined }) {
  if (!children) return null;
  return (
    <p id={id} role="alert" className="text-[13px] font-medium text-destructive">
      {children}
    </p>
  );
}

/**
 * Profile editor shared by buyers, sellers and admins. Loads the latest
 * profile from the API on mount so the form always starts from server state.
 */
export function ProfileForm() {
  const router = useRouter();
  const { refetch } = useSession();
  const [reloadToken, setReloadToken] = useState(0);
  const [load, setLoad] = useState<LoadState | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const requestKey = `profile#${reloadToken}`;

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: "",
      phone: "",
      address: "",
      profileImage: "",
      businessName: "",
      businessDescription: "",
    },
    mode: "onTouched",
  });

  useEffect(() => {
    let cancelled = false;
    authFetch<{ profile?: unknown }>("/profile").then((res) => {
      if (cancelled) return;

      if (!res.ok) {
        setLoad({
          key: requestKey,
          profile: null,
          error:
            res.status === 401
              ? "Your session has expired. Please log in again to update your profile."
              : describeApiError(res, "We couldn't load your profile right now."),
        });
        return;
      }

      const profile = normalizeProfile(res.data?.profile);
      if (!profile) {
        setLoad({
          key: requestKey,
          profile: null,
          error: "We couldn't read your profile details. Please try again.",
        });
        return;
      }

      setLoad({ key: requestKey, profile, error: null });
      reset(toFormValues(profile), RESET_OPTIONS);
    });
    return () => {
      cancelled = true;
    };
  }, [requestKey, reset]);

  const loading = load?.key !== requestKey;
  const profile = load?.key === requestKey ? load.profile : null;
  const loadError = load?.key === requestKey ? load.error : null;

  const watchedImage = useWatch({ control, name: "profileImage" });
  const watchedName = useWatch({ control, name: "name" });
  const watchedDescription = useWatch({ control, name: "businessDescription" });
  const isSeller = profile?.role === "seller";
  const previewUrl = isHttpUrl((watchedImage ?? "").trim()) ? (watchedImage ?? "").trim() : "";
  const previewInitials = getInitials(watchedName || profile?.name || "");

  const handlePhotoSelected = async (file: File | undefined) => {
    if (!file) return;
    setUploadError(null);
    const invalid = validateImageForUpload(file);
    if (invalid) {
      setUploadError(invalid);
      return;
    }
    setUploading(true);
    const res = await uploadAvatarImage(file);
    setUploading(false);

    if (!res.ok || !res.data) {
      if (res.status === 401) {
        toast.error("Your session has expired. Please log in again.");
        router.push("/login?next=/dashboard/profile");
        return;
      }
      setUploadError(describeApiError(res, "We couldn't upload your photo. Please try again."));
      return;
    }

    setValue("profileImage", res.data.url, { shouldDirty: true, shouldValidate: true });
    toast.success("Photo uploaded.", {
      description: "Save changes to update your profile photo everywhere.",
    });
  };

  const onSubmit = async (values: ProfileFormValues) => {
    if (!profile || uploading) return;
    setFormError(null);

    const payload: Record<string, string> = {
      name: values.name.trim(),
      phone: values.phone.trim(),
      address: values.address.trim(),
      profileImage: values.profileImage.trim(),
    };
    if (profile.role === "seller") {
      // The API rejects an empty business name (min 2 chars), so only send it
      // once the seller has actually set one.
      if (values.businessName.trim()) payload.businessName = values.businessName.trim();
      payload.businessDescription = values.businessDescription.trim();
    }

    const result = await authFetch<{ profile?: unknown }>("/profile", {
      method: "PATCH",
      body: JSON.stringify(payload),
    });

    if (!result.ok) {
      if (result.status === 401) {
        toast.error("Your session has expired. Please log in again.");
        router.push("/login?next=/dashboard/profile");
        return;
      }
      const message = describeApiError(result, "We couldn't save your profile. Please try again.");
      setFormError(message);
      toast.error(message);
      return;
    }

    const saved = normalizeProfile(result.data?.profile);
    if (saved) {
      setLoad({ key: requestKey, profile: saved, error: null });
      reset(toFormValues(saved), RESET_OPTIONS);
    }

    toast.success(result.message || "Profile updated.", {
      description: "Your details are saved and will show up across Bechedaw.",
    });
    await refetch();
    router.refresh();
  };

  const handleRetry = () => {
    setLoad(null);
    setReloadToken((token) => token + 1);
  };

  if (loading) {
    return (
      <div
        aria-label="Loading your profile"
        className="rounded-[1.6rem] border border-brand-border bg-brand-surface p-5 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_24px_56px_-36px_rgba(36,19,47,0.4)] sm:p-7"
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:gap-8">
          <div className="size-24 shrink-0 animate-pulse rounded-full bg-brand-cream" />
          <div className="flex-1 space-y-4">
            <div className="h-12 animate-pulse rounded-2xl bg-brand-cream" />
            <div className="h-12 animate-pulse rounded-2xl bg-brand-cream" />
            <div className="h-24 animate-pulse rounded-2xl bg-brand-cream" />
          </div>
        </div>
      </div>
    );
  }

  if (loadError || !profile) {
    return (
      <DashboardStatePanel
        icon={TriangleAlert}
        tone="danger"
        title="We couldn't load your profile"
        text={loadError || "Something went wrong while fetching your details."}
      >
        <Button type="button" onClick={handleRetry} className={PRIMARY}>
          <RefreshCw className="size-4" aria-hidden />
          Try again
        </Button>
      </DashboardStatePanel>
    );
  }

  return (
    <div className="rounded-[1.6rem] border border-brand-border bg-brand-surface p-5 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_24px_56px_-36px_rgba(36,19,47,0.4)] sm:p-7">
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
        {formError ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl border border-destructive/25 bg-destructive/8 px-4 py-3 text-sm text-destructive"
          >
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            <p>{formError}</p>
          </div>
        ) : null}

        <div className="grid gap-7 lg:grid-cols-[210px_minmax(0,1fr)] lg:gap-9">
          {/* Photo preview */}
          <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-brand-violet">
              Profile photo
            </span>
            <Avatar className="mt-3 size-24 border border-brand-border shadow-[0_18px_34px_-22px_rgba(36,19,47,0.6)]">
              {previewUrl ? <AvatarImage src={previewUrl} alt="" /> : null}
              <AvatarFallback className="bg-brand-violet text-xl font-semibold text-brand-cream">
                {previewInitials}
              </AvatarFallback>
            </Avatar>
            <p className="mt-3 text-sm font-semibold text-brand-plum">
              {watchedName?.trim() || profile.name}
            </p>
            <p className="mt-0.5 break-all text-xs text-brand-muted">{profile.email}</p>
            <p className="mt-3 flex items-start gap-1.5 text-left text-xs leading-relaxed text-brand-muted lg:text-left">
              <Camera className="mt-0.5 size-3.5 shrink-0 text-brand-violet" aria-hidden />
              Upload a square photo so buyers and sellers can recognise you. Changes apply when
              you save.
            </p>
          </div>

          {/* Fields */}
          <div className="min-w-0 space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label
                  htmlFor="profile-name"
                  className="text-[13px] font-semibold text-brand-plum"
                >
                  Full name
                </Label>
                <Input
                  id="profile-name"
                  type="text"
                  autoComplete="name"
                  placeholder="e.g. Rafi Ahmed"
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? "profile-name-error" : undefined}
                  className={FIELD_CLASS}
                  {...register("name")}
                />
                <FieldError id="profile-name-error">{errors.name?.message}</FieldError>
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="profile-email"
                  className="text-[13px] font-semibold text-brand-plum"
                >
                  Email
                </Label>
                <Input
                  id="profile-email"
                  type="email"
                  value={profile.email}
                  readOnly
                  aria-describedby="profile-email-hint"
                  className={`${FIELD_CLASS} cursor-default bg-brand-cream/70 text-brand-muted focus-visible:border-brand-border focus-visible:bg-brand-cream/70 focus-visible:ring-0`}
                />
                <p id="profile-email-hint" className="text-xs leading-relaxed text-brand-muted">
                  Used to sign in — it can&apos;t be changed here.
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="profile-phone"
                className="text-[13px] font-semibold text-brand-plum"
              >
                Phone number{" "}
                <span className="font-normal text-brand-muted">(optional)</span>
              </Label>
              <Input
                id="profile-phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="e.g. 01712-345678"
                aria-invalid={Boolean(errors.phone)}
                aria-describedby={errors.phone ? "profile-phone-error" : "profile-phone-hint"}
                className={FIELD_CLASS}
                {...register("phone")}
              />
              {errors.phone ? (
                <FieldError id="profile-phone-error">{errors.phone.message}</FieldError>
              ) : (
                <p id="profile-phone-hint" className="text-xs leading-relaxed text-brand-muted">
                  Shared with a seller only after you place an order, so they can arrange pickup.
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="profile-photo-input"
                className="text-[13px] font-semibold text-brand-plum"
              >
                Profile photo{" "}
                <span className="font-normal text-brand-muted">(optional)</span>
              </Label>
              <input
                ref={photoInputRef}
                id="profile-photo-input"
                type="file"
                accept={UPLOAD_ACCEPT}
                className="sr-only"
                disabled={uploading || isSubmitting}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  void handlePhotoSelected(file);
                }}
              />
              <div className="flex flex-wrap items-center gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  disabled={uploading || isSubmitting}
                  onClick={() => photoInputRef.current?.click()}
                  className="h-11 rounded-full border-brand-border bg-brand-surface px-4 text-sm font-semibold text-brand-plum hover:border-brand-violet/40 hover:bg-brand-cream hover:text-brand-plum"
                >
                  {uploading ? (
                    <>
                      <LoaderCircle className="size-4 animate-spin" aria-hidden />
                      Uploading…
                    </>
                  ) : (
                    <>
                      <Upload className="size-4" aria-hidden />
                      {previewUrl ? "Change photo" : "Upload photo"}
                    </>
                  )}
                </Button>
                {previewUrl ? (
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={uploading || isSubmitting}
                    onClick={() => {
                      setUploadError(null);
                      setValue("profileImage", "", {
                        shouldDirty: true,
                        shouldValidate: true,
                      });
                    }}
                    className="h-11 rounded-full px-4 text-sm font-semibold text-brand-muted hover:bg-brand-cream hover:text-brand-plum"
                  >
                    <X className="size-4" aria-hidden />
                    Remove photo
                  </Button>
                ) : null}
              </div>
              {uploadError ? (
                <FieldError id="profile-image-error">{uploadError}</FieldError>
              ) : errors.profileImage ? (
                <FieldError id="profile-image-error">{errors.profileImage.message}</FieldError>
              ) : (
                <p id="profile-image-hint" className="text-xs leading-relaxed text-brand-muted">
                  JPG, PNG or WebP up to 4 MB. Square photos look best. Choose a file, then save
                  your changes to apply it.
                </p>
              )}
            </div>

            {isSeller ? (
              <div className="space-y-5 rounded-2xl border border-brand-border bg-brand-cream/40 p-4">
                <div>
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-brand-violet">
                    Shop details
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-brand-muted">
                    Shown on your public shop page and beside every listing you publish.
                  </p>
                </div>
                <div className="space-y-2">
                  <Label
                    htmlFor="profile-business-name"
                    className="text-[13px] font-semibold text-brand-plum"
                  >
                    Business name
                  </Label>
                  <Input
                    id="profile-business-name"
                    type="text"
                    autoComplete="organization"
                    placeholder="e.g. Nusrat's Preloved Corner"
                    aria-invalid={Boolean(errors.businessName)}
                    aria-describedby={
                      errors.businessName
                        ? "profile-business-name-error"
                        : "profile-business-name-hint"
                    }
                    className={FIELD_CLASS}
                    {...register("businessName")}
                  />
                  {errors.businessName ? (
                    <FieldError id="profile-business-name-error">
                      {errors.businessName.message}
                    </FieldError>
                  ) : (
                    <p
                      id="profile-business-name-hint"
                      className="text-xs leading-relaxed text-brand-muted"
                    >
                      2–80 characters. This is the name buyers see on your listings.
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Label
                      htmlFor="profile-business-description"
                      className="text-[13px] font-semibold text-brand-plum"
                    >
                      Business description
                    </Label>
                    <span
                      className={
                        (watchedDescription ?? "").trim().length > 600
                          ? "font-mono text-[11px] text-destructive"
                          : "font-mono text-[11px] text-brand-muted"
                      }
                    >
                      {(watchedDescription ?? "").trim().length}/600
                    </span>
                  </div>
                  <Textarea
                    id="profile-business-description"
                    rows={4}
                    placeholder="What do you sell, what condition are items in, and how do you handle handover?"
                    aria-invalid={Boolean(errors.businessDescription)}
                    aria-describedby={
                      errors.businessDescription
                        ? "profile-business-description-error"
                        : "profile-business-description-hint"
                    }
                    className={TEXTAREA_CLASS}
                    {...register("businessDescription")}
                  />
                  {errors.businessDescription ? (
                    <FieldError id="profile-business-description-error">
                      {errors.businessDescription.message}
                    </FieldError>
                  ) : (
                    <p
                      id="profile-business-description-hint"
                      className="text-xs leading-relaxed text-brand-muted"
                    >
                      Up to 600 characters. Tell buyers about your shop and what you sell.
                    </p>
                  )}
                </div>
              </div>
            ) : null}

            <div className="space-y-2">
              <Label
                htmlFor="profile-address"
                className="text-[13px] font-semibold text-brand-plum"
              >
                Pickup address{" "}
                <span className="font-normal text-brand-muted">(optional)</span>
              </Label>
              <Textarea
                id="profile-address"
                rows={3}
                autoComplete="street-address"
                placeholder="House, road, area, city"
                aria-invalid={Boolean(errors.address)}
                aria-describedby={errors.address ? "profile-address-error" : "profile-address-hint"}
                className={TEXTAREA_CLASS}
                {...register("address")}
              />
              {errors.address ? (
                <FieldError id="profile-address-error">{errors.address.message}</FieldError>
              ) : (
                <p id="profile-address-hint" className="text-xs leading-relaxed text-brand-muted">
                  Pre-fills your delivery details at secure checkout. Up to 200 characters.
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="h-px bg-brand-border" />

        <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              reset(toFormValues(profile), RESET_OPTIONS);
              setFormError(null);
              setUploadError(null);
            }}
            disabled={!isDirty || isSubmitting || uploading}
            className={OUTLINE}
          >
            <RotateCcw className="size-4" aria-hidden />
            Undo changes
          </Button>
          <Button type="submit" disabled={isSubmitting || uploading} className={PRIMARY}>
            {isSubmitting ? (
              <>
                <LoaderCircle className="size-4 animate-spin" aria-hidden />
                Saving…
              </>
            ) : (
              <>
                <Save className="size-4" aria-hidden />
                Save changes
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
