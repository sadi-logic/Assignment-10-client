"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  ArrowLeft,
  ImagePlus,
  LoaderCircle,
  Plus,
  Save,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { toast } from "sonner";
import {
  FIELD_CLASS,
  SELECT_TRIGGER_CLASS,
  TEXTAREA_CLASS,
} from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { MarketplaceCategory } from "@/lib/api";
import { authFetch, describeApiError } from "@/lib/dashboard-api";
import { cn } from "@/lib/utils";

const CONDITIONS = [
  { value: "new", label: "New", hint: "Unused, sealed or with tags" },
  { value: "like-new", label: "Like new", hint: "Barely used, no flaws" },
  { value: "used", label: "Used", hint: "Gently worn, works well" },
  { value: "refurbished", label: "Refurbished", hint: "Repaired or restored" },
] as const;

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

const listingFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(4, "Title must be at least 4 characters.")
    .max(160, "Title can be at most 160 characters."),
  categoryId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Choose a category."),
  condition: z.enum(["new", "like-new", "used", "refurbished"]),
  price: z
    .string()
    .trim()
    .min(1, "Enter a price.")
    .refine((value) => {
      const amount = Number(value.replace(/,/g, ""));
      return Number.isFinite(amount) && amount > 0 && amount <= 100_000_000;
    }, "Enter a price greater than 0."),
  location: z
    .string()
    .trim()
    .min(2, "Enter a pickup location.")
    .max(120, "Location can be at most 120 characters."),
  description: z
    .string()
    .trim()
    .min(20, "Describe your item in at least 20 characters.")
    .max(5000, "Description is too long."),
  images: z
    .array(
      z.object({
        url: z
          .string()
          .trim()
          .min(1, "Enter an image URL.")
          .refine(isHttpUrl, "Use a full image URL starting with http:// or https://."),
      })
    )
    .min(1, "Add at least one photo.")
    .max(6, "You can add up to 6 photos."),
});

export type ListingFormValues = z.infer<typeof listingFormSchema>;
export type ListingFormDefaults = ListingFormValues;

export interface ListingFormProps {
  mode: "create" | "edit";
  listingId?: string;
  categories: MarketplaceCategory[];
  defaultValues?: ListingFormDefaults;
}

const DEFAULT_VALUES: ListingFormDefaults = {
  title: "",
  categoryId: "",
  condition: "used",
  price: "",
  location: "",
  description: "",
  images: [{ url: "" }],
};

function FieldMessage({
  id,
  children,
}: {
  id?: string;
  children: ReactNode;
}) {
  return (
    <p id={id} role="alert" className="text-[13px] font-medium text-destructive">
      {children}
    </p>
  );
}

export function ListingForm({
  mode,
  listingId,
  categories,
  defaultValues,
}: ListingFormProps) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ListingFormValues>({
    resolver: zodResolver(listingFormSchema),
    defaultValues: defaultValues ?? DEFAULT_VALUES,
    mode: "onTouched",
  });

  const { fields, append, remove } = useFieldArray({ control, name: "images" });
  const selectedCondition = useWatch({ control, name: "condition" });
  const watchedImages = useWatch({ control, name: "images" });

  const imageErrors = errors.images as unknown as
    | { message?: string; root?: { message?: string } }
    | undefined;
  const imageRootError = imageErrors?.root?.message ?? imageErrors?.message;

  const onSubmit = async (values: ListingFormValues) => {
    setFormError(null);

    const payload = {
      title: values.title.trim(),
      description: values.description.trim(),
      images: values.images.map((image) => image.url.trim()),
      price: Number(values.price.replace(/,/g, "")),
      categoryId: values.categoryId,
      condition: values.condition,
      location: values.location.trim(),
    };

    const result =
      mode === "create"
        ? await authFetch("/listings", { method: "POST", body: JSON.stringify(payload) })
        : await authFetch(`/listings/${listingId}`, {
            method: "PATCH",
            body: JSON.stringify(payload),
          });

    if (!result.ok) {
      if (result.status === 401) {
        toast.error("Your session has expired. Please log in again.");
        router.push("/login?next=/dashboard/seller/listings");
        return;
      }
      if (result.status === 403) {
        setFormError(
          "Your seller account isn't approved yet. Listing tools unlock once an admin approves you."
        );
        return;
      }
      const message = describeApiError(result, "We couldn't save your listing. Please try again.");
      setFormError(message);
      toast.error(message);
      return;
    }

    toast.success(
      result.message ||
        (mode === "create" ? "Listing submitted for review." : "Listing updated and resubmitted.")
    );
    router.push("/dashboard/seller/listings");
    router.refresh();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-7">
      {formError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-destructive/25 bg-destructive/8 px-4 py-3 text-sm text-destructive"
        >
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          <p>{formError}</p>
        </div>
      ) : null}

      {/* Basics */}
      <fieldset className="space-y-5">
        <legend className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-brand-violet">
          The basics
        </legend>

        <div className="space-y-2">
          <Label htmlFor="listing-title" className="text-[13px] font-semibold text-brand-plum">
            Title
          </Label>
          <Input
            id="listing-title"
            type="text"
            placeholder="e.g. MacBook Air M1 (2020) — 8GB / 256GB"
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? "listing-title-error" : undefined}
            className={FIELD_CLASS}
            {...register("title")}
          />
          {errors.title ? (
            <FieldMessage id="listing-title-error">{errors.title.message}</FieldMessage>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="listing-category" className="text-[13px] font-semibold text-brand-plum">
            Category
          </Label>
          <Controller
            control={control}
            name="categoryId"
            render={({ field }) => (
              <Select
                value={field.value ? field.value : undefined}
                onValueChange={field.onChange}
                disabled={categories.length === 0}
              >
                <SelectTrigger
                  id="listing-category"
                  aria-invalid={Boolean(errors.categoryId)}
                  aria-describedby={errors.categoryId ? "listing-category-error" : undefined}
                  className={SELECT_TRIGGER_CLASS}
                >
                  <SelectValue
                    placeholder={
                      categories.length === 0
                        ? "No categories available right now"
                        : "Choose a category"
                    }
                  />
                </SelectTrigger>
                <SelectContent
                  position="popper"
                  sideOffset={6}
                  className="max-h-72 rounded-2xl border border-brand-border bg-brand-surface p-1.5 shadow-[0_24px_48px_-24px_rgba(36,19,47,0.45)]"
                >
                  {categories.map((category) => (
                    <SelectItem
                      key={category.id}
                      value={category.id}
                      className="rounded-xl px-2.5 py-2 text-sm text-brand-plum focus:bg-brand-cream focus:text-brand-plum"
                    >
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          {errors.categoryId ? (
            <FieldMessage id="listing-category-error">{errors.categoryId.message}</FieldMessage>
          ) : null}
        </div>

        <fieldset>
          <legend className="text-[13px] font-semibold text-brand-plum">Condition</legend>
          <div className="mt-2.5 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            {CONDITIONS.map((option) => {
              const active = selectedCondition === option.value;
              return (
                <label
                  key={option.value}
                  className={cn(
                    "relative flex cursor-pointer flex-col gap-0.5 rounded-2xl border px-3.5 py-3 transition-[border-color,background-color,box-shadow] duration-200 has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-brand-violet/25",
                    active
                      ? "border-brand-plum bg-brand-lime/25 shadow-[0_14px_28px_-22px_rgba(36,19,47,0.65)]"
                      : "border-brand-border bg-brand-cream/40 hover:border-brand-violet/40"
                  )}
                >
                  <input
                    type="radio"
                    value={option.value}
                    className="sr-only"
                    {...register("condition")}
                  />
                  <span className="text-sm font-semibold text-brand-plum">{option.label}</span>
                  <span className="text-[11px] leading-snug text-brand-muted">{option.hint}</span>
                </label>
              );
            })}
          </div>
          {errors.condition ? (
            <FieldMessage>{errors.condition.message}</FieldMessage>
          ) : null}
        </fieldset>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="listing-price" className="text-[13px] font-semibold text-brand-plum">
              Price
            </Label>
            <div className="relative">
              <span
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-display text-base font-semibold text-brand-violet"
                aria-hidden
              >
                ৳
              </span>
              <Input
                id="listing-price"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                placeholder="18500"
                aria-invalid={Boolean(errors.price)}
                aria-describedby={errors.price ? "listing-price-error" : "listing-price-hint"}
                className={`${FIELD_CLASS} pl-9`}
                {...register("price")}
              />
            </div>
            {errors.price ? (
              <FieldMessage id="listing-price-error">{errors.price.message}</FieldMessage>
            ) : (
              <p id="listing-price-hint" className="text-xs text-brand-muted">
                Buyers see this in Bangladeshi Taka (৳).
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="listing-location" className="text-[13px] font-semibold text-brand-plum">
              Pickup location
            </Label>
            <Input
              id="listing-location"
              type="text"
              autoComplete="off"
              placeholder="e.g. Dhanmondi, Dhaka"
              aria-invalid={Boolean(errors.location)}
              aria-describedby={errors.location ? "listing-location-error" : undefined}
              className={FIELD_CLASS}
              {...register("location")}
            />
            {errors.location ? (
              <FieldMessage id="listing-location-error">{errors.location.message}</FieldMessage>
            ) : null}
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="listing-description" className="text-[13px] font-semibold text-brand-plum">
            Description
          </Label>
          <Textarea
            id="listing-description"
            rows={6}
            placeholder="Describe the item's condition, age, what's included and why you're selling it."
            aria-invalid={Boolean(errors.description)}
            aria-describedby={
              errors.description ? "listing-description-error" : "listing-description-hint"
            }
            className={TEXTAREA_CLASS}
            {...register("description")}
          />
          {errors.description ? (
            <FieldMessage id="listing-description-error">
              {errors.description.message}
            </FieldMessage>
          ) : (
            <p id="listing-description-hint" className="text-xs leading-relaxed text-brand-muted">
              Be specific about wear, accessories and pickup. At least 20 characters.
            </p>
          )}
        </div>
      </fieldset>

      <div className="h-px bg-brand-border" />

      {/* Photos */}
      <fieldset className="space-y-4">
        <div>
          <legend className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-brand-violet">
            Photos
          </legend>
          <p className="mt-2 text-xs leading-relaxed text-brand-muted">
            Paste direct image links (https://…). The first photo becomes the cover. Up to 6 photos.
          </p>
        </div>

        <ul className="space-y-3">
          {fields.map((field, index) => {
            const url = watchedImages?.[index]?.url?.trim() ?? "";
            const valid = isHttpUrl(url);
            const fieldError = errors.images?.[index]?.url?.message;
            return (
              <li key={field.id} className="flex items-start gap-2.5">
                <div className="relative grid size-12 shrink-0 place-items-center overflow-hidden rounded-2xl border border-brand-border bg-brand-cream text-brand-muted">
                  {valid ? (
                    <Image
                      src={url}
                      alt=""
                      fill
                      sizes="48px"
                      unoptimized
                      className="object-cover"
                    />
                  ) : (
                    <ImagePlus className="size-4" aria-hidden />
                  )}
                  {index === 0 && valid ? (
                    <span className="absolute inset-x-0 bottom-0 bg-brand-plum/90 py-0.5 text-center font-mono text-[8px] font-semibold uppercase tracking-[0.1em] text-brand-lime">
                      Cover
                    </span>
                  ) : null}
                </div>
                <div className="min-w-0 flex-1">
                  <label htmlFor={`listing-image-${index}`} className="sr-only">
                    Photo {index + 1} URL
                  </label>
                  <Input
                    id={`listing-image-${index}`}
                    type="url"
                    inputMode="url"
                    autoComplete="off"
                    placeholder="https://images.example.com/photo.jpg"
                    aria-invalid={Boolean(fieldError)}
                    aria-describedby={fieldError ? `listing-image-${index}-error` : undefined}
                    className="h-12 rounded-2xl border-brand-border bg-brand-cream/50 px-4 text-sm text-brand-plum placeholder:text-brand-muted/70 focus-visible:border-brand-violet focus-visible:bg-brand-surface focus-visible:ring-3 focus-visible:ring-brand-violet/20 aria-invalid:border-destructive/70"
                    {...register(`images.${index}.url` as const)}
                  />
                  {fieldError ? (
                    <FieldMessage id={`listing-image-${index}-error`}>{fieldError}</FieldMessage>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => remove(index)}
                  disabled={fields.length <= 1}
                  aria-label={`Remove photo ${index + 1}`}
                  className="mt-0.5 grid size-12 shrink-0 place-items-center rounded-2xl border border-brand-border bg-brand-surface text-brand-muted transition-colors hover:border-[#fecdca] hover:bg-[#fef3f2] hover:text-[#b42318] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet disabled:pointer-events-none disabled:opacity-40"
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </li>
            );
          })}
        </ul>

        {imageRootError ? <FieldMessage>{imageRootError}</FieldMessage> : null}

        {fields.length < 6 ? (
          <Button
            type="button"
            variant="outline"
            onClick={() => append({ url: "" })}
            className="h-11 rounded-full border-dashed border-brand-violet/40 bg-brand-surface px-5 text-[13px] font-semibold text-brand-violet hover:border-brand-violet hover:bg-brand-cream hover:text-brand-violet"
          >
            <Plus className="size-4" aria-hidden />
            Add another photo
          </Button>
        ) : (
          <p className="text-xs text-brand-muted">You&apos;ve reached the 6-photo limit.</p>
        )}
      </fieldset>

      <div className="h-px bg-brand-border" />

      {/* Actions */}
      <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-end">
        <Button
          asChild
          variant="outline"
          className="h-12 rounded-full border-brand-border bg-brand-surface px-5 text-sm font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-cream hover:text-brand-plum"
        >
          <Link href="/dashboard/seller/listings">
            <ArrowLeft className="size-4" aria-hidden />
            Cancel
          </Link>
        </Button>
        <Button
          type="submit"
          disabled={isSubmitting || categories.length === 0}
          className="h-12 rounded-full bg-brand-plum px-6 text-sm font-semibold text-brand-cream shadow-[0_18px_34px_-18px_rgba(36,19,47,0.75)] hover:bg-brand-plum/95 disabled:opacity-70"
        >
          {isSubmitting ? (
            <>
              <LoaderCircle className="size-4 animate-spin" aria-hidden />
              {mode === "create" ? "Submitting…" : "Saving…"}
            </>
          ) : (
            <>
              <Save className="size-4" aria-hidden />
              {mode === "create" ? "Submit for review" : "Save & resubmit for review"}
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
