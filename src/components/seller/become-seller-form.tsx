"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowRight, LoaderCircle, Send, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { FIELD_CLASS, TEXTAREA_CLASS } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useSession } from "@/lib/auth-client";
import { authFetch, describeApiError } from "@/lib/dashboard-api";

const applicationSchema = z.object({
  businessName: z
    .string()
    .trim()
    .min(2, "Shop or business name must be at least 2 characters.")
    .max(80, "Keep your shop name under 80 characters."),
  businessDescription: z
    .string()
    .trim()
    .min(20, "Tell buyers about your shop in at least 20 characters.")
    .max(600, "Keep the description under 600 characters."),
  nidOrDocument: z
    .string()
    .trim()
    .min(5, "Enter your NID number or a link to your document.")
    .max(200, "Keep this under 200 characters."),
});

type ApplicationValues = z.infer<typeof applicationSchema>;

export interface BecomeSellerFormProps {
  mode: "apply" | "reapply";
  defaultValues?: Partial<ApplicationValues>;
}

/**
 * Seller application form. Shown to buyers applying for the first time,
 * newly registered sellers completing their shop profile, and rejected
 * sellers resubmitting with updated details.
 */
export function BecomeSellerForm({ mode, defaultValues }: BecomeSellerFormProps) {
  const router = useRouter();
  const { refetch } = useSession();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ApplicationValues>({
    resolver: zodResolver(applicationSchema),
    defaultValues: {
      businessName: defaultValues?.businessName ?? "",
      businessDescription: defaultValues?.businessDescription ?? "",
      nidOrDocument: defaultValues?.nidOrDocument ?? "",
    },
    mode: "onTouched",
  });

  const onSubmit = async (values: ApplicationValues) => {
    setFormError(null);
    const result = await authFetch("/seller-applications/me", {
      method: "PUT",
      body: JSON.stringify({
        businessName: values.businessName.trim(),
        businessDescription: values.businessDescription.trim(),
        nidOrDocument: values.nidOrDocument.trim(),
      }),
    });

    if (!result.ok) {
      if (result.status === 401) {
        toast.error("Please log in again to submit your application.");
        router.push("/login?next=/become-seller");
        return;
      }
      setFormError(
        describeApiError(result, "We couldn't submit your application. Please try again.")
      );
      return;
    }

    toast.success(result.message || "Application submitted.", {
      description: "An admin will review your shop details shortly.",
    });
    await refetch();
    router.refresh();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-5">
      {formError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-destructive/25 bg-destructive/8 px-4 py-3 text-sm text-destructive"
        >
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          <p>{formError}</p>
        </div>
      ) : null}

      <div className="space-y-2">
        <Label htmlFor="seller-business-name" className="text-[13px] font-semibold text-brand-plum">
          Shop or business name
        </Label>
        <Input
          id="seller-business-name"
          type="text"
          autoComplete="organization"
          placeholder="e.g. Nusrat's Preloved Corner"
          aria-invalid={Boolean(errors.businessName)}
          aria-describedby={errors.businessName ? "seller-business-name-error" : undefined}
          className={FIELD_CLASS}
          {...register("businessName")}
        />
        {errors.businessName ? (
          <p id="seller-business-name-error" role="alert" className="text-[13px] font-medium text-destructive">
            {errors.businessName.message}
          </p>
        ) : null}
      </div>

      <div className="space-y-2">
        <Label htmlFor="seller-description" className="text-[13px] font-semibold text-brand-plum">
          What will you sell?
        </Label>
        <Textarea
          id="seller-description"
          rows={4}
          placeholder="Tell buyers what you sell, how you source it and where you're based."
          aria-invalid={Boolean(errors.businessDescription)}
          aria-describedby={
            errors.businessDescription ? "seller-description-error" : "seller-description-hint"
          }
          className={TEXTAREA_CLASS}
          {...register("businessDescription")}
        />
        {errors.businessDescription ? (
          <p id="seller-description-error" role="alert" className="text-[13px] font-medium text-destructive">
            {errors.businessDescription.message}
          </p>
        ) : (
          <p id="seller-description-hint" className="text-xs leading-relaxed text-brand-muted">
            A clear, honest description helps our moderators approve you faster. 20–600 characters.
          </p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="seller-document" className="text-[13px] font-semibold text-brand-plum">
          NID number or document link
        </Label>
        <Input
          id="seller-document"
          type="text"
          autoComplete="off"
          placeholder="e.g. 1990123456789 or a link to your document"
          aria-invalid={Boolean(errors.nidOrDocument)}
          aria-describedby={errors.nidOrDocument ? "seller-document-error" : "seller-document-hint"}
          className={FIELD_CLASS}
          {...register("nidOrDocument")}
        />
        {errors.nidOrDocument ? (
          <p id="seller-document-error" role="alert" className="text-[13px] font-medium text-destructive">
            {errors.nidOrDocument.message}
          </p>
        ) : (
          <p id="seller-document-hint" className="text-xs leading-relaxed text-brand-muted">
            Used only to verify your identity. It isn&apos;t shown on your public listings.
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
            {mode === "reapply" ? "Resubmitting application…" : "Submitting application…"}
          </>
        ) : (
          <>
            <Send className="size-4" aria-hidden />
            {mode === "reapply" ? "Resubmit application" : "Submit application"}
            <ArrowRight
              className="size-4 transition-transform duration-300 group-hover:translate-x-0.5"
              aria-hidden
            />
          </>
        )}
      </Button>
    </form>
  );
}
