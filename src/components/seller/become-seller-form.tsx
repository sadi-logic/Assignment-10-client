"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  ArrowRight,
  FileCheck,
  LoaderCircle,
  Send,
  TriangleAlert,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { FIELD_CLASS, TEXTAREA_CLASS } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useSession } from "@/lib/auth-client";
import {
  UPLOAD_ACCEPT,
  authFetch,
  describeApiError,
  uploadSellerDocument,
  validateImageForUpload,
} from "@/lib/dashboard-api";
import { cn } from "@/lib/utils";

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
});

type ApplicationValues = z.infer<typeof applicationSchema>;

export interface BecomeSellerFormProps {
  mode: "apply" | "reapply";
  defaultValues?: Partial<ApplicationValues>;
  /** True when a private document is already attached to the application. */
  hasExistingDocument?: boolean;
  /** True when the attached document is an old Cloudinary reference that can't be opened. */
  legacyDocument?: boolean;
}

/**
 * Seller application form. Shown to buyers applying for the first time,
 * newly registered sellers completing their shop profile, and rejected
 * sellers resubmitting with updated details. Identity documents are stored
 * privately in Bechedaw's database through the Express API (never on imgbb
 * or any other public host).
 */
export function BecomeSellerForm({
  mode,
  defaultValues,
  hasExistingDocument = false,
  legacyDocument = false,
}: BecomeSellerFormProps) {
  const router = useRouter();
  const { refetch } = useSession();
  const [formError, setFormError] = useState<string | null>(null);
  const [documentRef, setDocumentRef] = useState<string | null>(null);
  const [documentName, setDocumentName] = useState<string>("");
  const [documentError, setDocumentError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const documentInputRef = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ApplicationValues>({
    resolver: zodResolver(applicationSchema),
    defaultValues: {
      businessName: defaultValues?.businessName ?? "",
      businessDescription: defaultValues?.businessDescription ?? "",
    },
    mode: "onTouched",
  });

  const hasDocument = Boolean(documentRef) || (hasExistingDocument && !legacyDocument);

  const handleDocumentSelected = async (file: File | undefined) => {
    if (!file) return;
    setDocumentError(null);
    const invalid = validateImageForUpload(file);
    if (invalid) {
      setDocumentError(invalid);
      return;
    }
    setUploading(true);
    const res = await uploadSellerDocument(file);
    setUploading(false);

    if (!res.ok || !res.data) {
      if (res.status === 401) {
        toast.error("Please log in again to upload your document.");
        router.push("/login?next=/become-seller");
        return;
      }
      setDocumentError(
        describeApiError(res, "We couldn't upload your document. Please try again.")
      );
      return;
    }

    setDocumentRef(res.data.reference);
    setDocumentName(file.name);
    toast.success("Document uploaded securely.", {
      description:
        "It is stored privately in Bechedaw's database and only visible to admins reviewing your application.",
    });
  };

  const onSubmit = async (values: ApplicationValues) => {
    if (uploading) return;
    setFormError(null);
    if (!hasDocument) {
      setDocumentError("Upload a photo or scan of your NID or business document.");
      return;
    }
    setDocumentError(null);

    const result = await authFetch("/seller-applications/me", {
      method: "PUT",
      body: JSON.stringify({
        businessName: values.businessName.trim(),
        businessDescription: values.businessDescription.trim(),
        // Empty string tells the API to keep an already uploaded document.
        nidOrDocument: documentRef ?? "",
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
        <Label htmlFor="seller-document-input" className="text-[13px] font-semibold text-brand-plum">
          NID or business document
        </Label>
        <input
          ref={documentInputRef}
          id="seller-document-input"
          type="file"
          accept={UPLOAD_ACCEPT}
          className="sr-only"
          disabled={uploading || isSubmitting}
          aria-invalid={Boolean(documentError)}
          aria-describedby={documentError ? "seller-document-error" : "seller-document-hint"}
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            void handleDocumentSelected(file);
          }}
        />
        <div
          className={cn(
            "rounded-2xl border p-4 transition-colors",
            documentError
              ? "border-destructive/50 bg-destructive/5"
              : "border-brand-border bg-brand-cream/40"
          )}
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-start gap-2.5">
              <span
                className={cn(
                  "grid size-9 shrink-0 place-items-center rounded-full",
                  hasDocument
                    ? "bg-brand-lime/50 text-brand-plum"
                    : "bg-brand-violet/10 text-brand-violet"
                )}
                aria-hidden
              >
                {uploading ? (
                  <LoaderCircle className="size-4 animate-spin" />
                ) : hasDocument ? (
                  <FileCheck className="size-4" />
                ) : (
                  <Upload className="size-4" />
                )}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-brand-plum">
                  {uploading
                    ? "Uploading your document…"
                    : documentRef
                      ? "New document uploaded"
                      : hasExistingDocument
                        ? "Document already on file"
                        : legacyDocument
                          ? "Upload your document again"
                          : "No document uploaded yet"}
                </p>
                <p
                  id="seller-document-hint"
                  role={legacyDocument && !documentRef ? "status" : undefined}
                  className={cn(
                    "mt-0.5 break-words text-xs leading-relaxed",
                    legacyDocument && !documentRef
                      ? "font-medium text-[#93370d]"
                      : "text-brand-muted"
                  )}
                >
                  {documentRef
                    ? `${documentName || "Selected file"} — stored privately in Bechedaw's database and only visible to admins reviewing your application.`
                    : hasExistingDocument
                      ? "Leave it as is, or upload a new JPG, PNG or WebP file to replace it."
                      : legacyDocument
                        ? "Your previous document was uploaded to the old Cloudinary storage and can no longer be opened. Upload your document again (JPG, PNG or WebP, up to 4 MB). It is stored privately in Bechedaw's database and only visible to admins reviewing your application."
                        : "Upload a clear photo or scan of your NID or business document (JPG, PNG or WebP, up to 4 MB). It is stored privately in Bechedaw's database, never on a public image host, and is only visible to admins reviewing your application."}
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              disabled={uploading || isSubmitting}
              onClick={() => documentInputRef.current?.click()}
              className="h-10 shrink-0 rounded-full border-brand-border bg-brand-surface px-4 text-[13px] font-semibold text-brand-plum hover:border-brand-violet/40 hover:bg-brand-cream hover:text-brand-plum"
            >
              {uploading ? (
                <>
                  <LoaderCircle className="size-4 animate-spin" aria-hidden />
                  Uploading…
                </>
              ) : (
                <>
                  <Upload className="size-4" aria-hidden />
                  {hasDocument ? "Replace document" : "Upload document"}
                </>
              )}
            </Button>
          </div>
        </div>
        {documentError ? (
          <p id="seller-document-error" role="alert" className="text-[13px] font-medium text-destructive">
            {documentError}
          </p>
        ) : null}
      </div>

      <Button
        type="submit"
        disabled={isSubmitting || uploading}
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
