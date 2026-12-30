"use client";

import { useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import { ImagePlus, Link2, LoaderCircle, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { UPLOAD_ACCEPT } from "@/lib/dashboard-api";
import { isHttpsImageUrl } from "@/lib/image-url";
import { cn } from "@/lib/utils";

interface ImageSourcePickerProps {
  /** Prefix used for the inner input ids. */
  id: string;
  label: ReactNode;
  optional?: boolean;
  value: string;
  /** Optional local preview (for example a selected file's object URL). */
  previewSrc?: string;
  onValueChange: (value: string) => void;
  /** Called after the client validates the chosen file. */
  onFileSelected: (file: File) => void | Promise<void>;
  uploading?: boolean;
  disabled?: boolean;
  error?: string | null;
  hint?: string;
  preview?: "avatar" | "cover";
  uploadLabel?: string;
  urlPlaceholder?: string;
  onRemove?: () => void;
}

const PRIMARY_TEXT = "text-[13px] font-semibold text-brand-plum";
const HELP_TEXT = "text-xs leading-relaxed text-brand-muted";

/**
 * Shared image field: choose a file to upload to imgbb, or paste an https
 * image URL, with a live preview. The parent owns validation and upload state.
 */
export function ImageSourcePicker({
  id,
  label,
  optional = false,
  value,
  previewSrc,
  onValueChange,
  onFileSelected,
  uploading = false,
  disabled = false,
  error,
  hint,
  preview = "cover",
  uploadLabel,
  urlPlaceholder = "https://images.example.com/photo.jpg",
  onRemove,
}: ImageSourcePickerProps) {
  const [mode, setMode] = useState<"upload" | "url">("upload");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const urlInputId = `${id}-url`;
  const fileInputId = `${id}-file`;
  const busy = uploading || disabled;
  const trimmed = value.trim();
  const valuePreview = isHttpsImageUrl(trimmed) || trimmed.startsWith("http://") ? trimmed : "";
  const previewUrl = previewSrc?.trim() || valuePreview;
  const urlLooksInvalid = mode === "url" && trimmed.length > 0 && !valuePreview;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={mode === "url" ? urlInputId : fileInputId} className={PRIMARY_TEXT}>
          {label}
          {optional ? (
            <span className="font-normal text-brand-muted"> (optional)</span>
          ) : null}
        </Label>
      </div>

      <div
        className={cn(
          "rounded-2xl border p-3.5 transition-colors",
          error
            ? "border-destructive/50 bg-destructive/5"
            : "border-brand-border bg-brand-cream/40"
        )}
      >
        <div className="flex flex-col gap-3.5 sm:flex-row sm:items-start">
          <div
            className={cn(
              "relative grid shrink-0 place-items-center overflow-hidden border border-brand-border bg-brand-cream text-brand-muted",
              preview === "avatar"
                ? "size-20 rounded-full"
                : "h-28 w-full rounded-2xl sm:w-44"
            )}
          >
            {previewUrl ? (
              <Image
                src={previewUrl}
                alt="Selected image preview"
                fill
                sizes={preview === "avatar" ? "80px" : "(min-width: 640px) 176px, 100vw"}
                unoptimized
                className="object-cover"
              />
            ) : (
              <ImagePlus className="size-5" aria-hidden />
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-2.5">
            <div className="inline-flex rounded-full border border-brand-border bg-brand-surface p-1">
              <button
                type="button"
                aria-pressed={mode === "upload"}
                disabled={busy}
                onClick={() => setMode("upload")}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet disabled:opacity-60",
                  mode === "upload"
                    ? "bg-brand-plum text-brand-cream"
                    : "text-brand-muted hover:text-brand-plum"
                )}
              >
                <Upload className="size-3.5" aria-hidden />
                Upload file
              </button>
              <button
                type="button"
                aria-pressed={mode === "url"}
                disabled={busy}
                onClick={() => setMode("url")}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet disabled:opacity-60",
                  mode === "url"
                    ? "bg-brand-plum text-brand-cream"
                    : "text-brand-muted hover:text-brand-plum"
                )}
              >
                <Link2 className="size-3.5" aria-hidden />
                Paste URL
              </button>
            </div>

            {mode === "upload" ? (
              <>
                <input
                  ref={fileInputRef}
                  id={fileInputId}
                  type="file"
                  accept={UPLOAD_ACCEPT}
                  className="sr-only"
                  disabled={busy}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = "";
                    if (file) void onFileSelected(file);
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() => fileInputRef.current?.click()}
                  className="h-10 rounded-full border-brand-border bg-brand-surface px-4 text-[13px] font-semibold text-brand-plum hover:border-brand-violet/40 hover:bg-brand-cream hover:text-brand-plum"
                >
                  {uploading ? (
                    <>
                      <LoaderCircle className="size-4 animate-spin" aria-hidden />
                      Uploading…
                    </>
                  ) : (
                    <>
                      <Upload className="size-4" aria-hidden />
                      {uploadLabel ?? (previewUrl ? "Replace with file" : "Upload file")}
                    </>
                  )}
                </Button>
                <p className={HELP_TEXT}>
                  JPG, PNG or WebP, up to 4 MB. The preview updates once uploaded.
                </p>
              </>
            ) : (
              <>
                <Input
                  id={urlInputId}
                  type="url"
                  inputMode="url"
                  autoComplete="off"
                  value={value}
                  disabled={busy}
                  onChange={(event) => onValueChange(event.target.value)}
                  placeholder={urlPlaceholder}
                  aria-invalid={Boolean(error) || urlLooksInvalid}
                  className="h-11 rounded-full border-brand-border bg-brand-surface px-4 text-sm text-brand-plum placeholder:text-brand-muted/70 focus-visible:border-brand-violet focus-visible:ring-3 focus-visible:ring-brand-violet/20"
                />
                <p className={cn(HELP_TEXT, urlLooksInvalid && "text-destructive")}>
                  {urlLooksInvalid
                    ? "Enter a complete https:// image URL to see a preview."
                    : "Paste a direct https:// link to the image. The preview updates as you type."}
                </p>
              </>
            )}

            {onRemove && (trimmed || previewUrl) ? (
              <Button
                type="button"
                variant="ghost"
                disabled={busy}
                onClick={onRemove}
                className="h-9 rounded-full px-3 text-xs font-semibold text-brand-muted hover:bg-brand-cream hover:text-brand-plum"
              >
                <X className="size-3.5" aria-hidden />
                Remove image
              </Button>
            ) : null}
          </div>
        </div>
      </div>

      {error ? (
        <p role="alert" className="text-[13px] font-medium text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p className={HELP_TEXT}>{hint}</p>
      ) : null}
    </div>
  );
}
