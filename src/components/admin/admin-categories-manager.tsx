"use client";

import { useEffect, useState, type FormEvent } from "react";
import Image from "next/image";
import {
  FolderPlus,
  ImageOff,
  Layers,
  LoaderCircle,
  Pencil,
  Plus,
  RefreshCw,
  ShieldCheck,
  Tag,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { toast } from "sonner";
import { ImageSourcePicker } from "@/components/dashboard/image-source-picker";
import {
  DashboardHeader,
  DashboardStatePanel,
  StatCard,
} from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  authFetch,
  describeApiError,
  normalizeAdminCategoriesPayload,
  normalizeAdminCategoryPayload,
  uploadCategoryImage,
  validateImageForUpload,
  type AdminCategory,
} from "@/lib/dashboard-api";
import { formatCount, formatListingDate } from "@/lib/format";
import { isHttpsImageUrl } from "@/lib/image-url";
import { cn } from "@/lib/utils";

const NAME_MAX = 60;
const DESCRIPTION_MAX = 300;
const IMAGE_MAX = 500;

interface CategoriesState {
  key: string;
  categories: AdminCategory[] | null;
  error: string | null;
}

interface CategoryForm {
  name: string;
  description: string;
  image: string;
  isActive: boolean;
}

const EMPTY_FORM: CategoryForm = {
  name: "",
  description: "",
  image: "",
  isActive: true,
};

function validateForm(form: CategoryForm): string | null {
  const name = form.name.trim();
  if (name.length < 2) return "Category name must be at least 2 characters.";
  if (name.length > NAME_MAX) return `Category name can be at most ${NAME_MAX} characters.`;
  if (form.description.trim().length > DESCRIPTION_MAX) {
    return `Description can be at most ${DESCRIPTION_MAX} characters.`;
  }
  const image = form.image.trim();
  if (image && !isHttpsImageUrl(image)) return "Image must be a valid https URL.";
  if (image.length > IMAGE_MAX) return "Image URL is too long.";
  return null;
}

export function AdminCategoriesManager() {
  const [reloadToken, setReloadToken] = useState(0);
  const [state, setState] = useState<CategoriesState | null>(null);
  const requestKey = `admin-categories#${reloadToken}`;

  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<AdminCategory | null>(null);
  const [form, setForm] = useState<CategoryForm>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [imageUploading, setImageUploading] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<AdminCategory | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [togglingId, setTogglingId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    authFetch<unknown>("/admin/categories").then((res) => {
      if (cancelled) return;
      if (!res.ok) {
        setState({
          key: requestKey,
          categories: null,
          error:
            res.status === 403
              ? "Admin access is required to manage categories."
              : describeApiError(res, "We couldn't load categories right now."),
        });
        return;
      }
      setState({
        key: requestKey,
        categories: normalizeAdminCategoriesPayload(res.data),
        error: null,
      });
    });
    return () => {
      cancelled = true;
    };
  }, [requestKey]);

  const loading = state?.key !== requestKey;
  const categories = state?.key === requestKey ? state.categories : null;
  const error = state?.key === requestKey ? state.error : null;
  const retry = () => setReloadToken((token) => token + 1);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setImageError(null);
    setEditorOpen(true);
  };

  const openEdit = (category: AdminCategory) => {
    setEditing(category);
    setForm({
      name: category.name,
      description: category.description,
      image: category.image,
      isActive: category.isActive,
    });
    setFormError(null);
    setImageError(null);
    setEditorOpen(true);
  };

  const closeEditor = () => {
    if (saving) return;
    setEditorOpen(false);
    setEditing(null);
    setFormError(null);
    setImageError(null);
  };

  const handleCategoryImageSelected = async (file: File) => {
    if (imageUploading || saving) return;
    setImageError(null);
    const invalid = validateImageForUpload(file);
    if (invalid) {
      setImageError(invalid);
      return;
    }
    setImageUploading(true);
    const res = await uploadCategoryImage(file);
    setImageUploading(false);
    if (!res.ok || !res.data) {
      setImageError(
        describeApiError(res, "We couldn't upload this category image. Please try again.")
      );
      return;
    }
    const uploadedUrl = res.data.url;
    setForm((current) => ({ ...current, image: uploadedUrl }));
    if (formError) setFormError(null);
    toast.success("Category image uploaded.", {
      description: "Save the category to apply the new cover image.",
    });
  };

  const submitForm = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving || imageUploading) return;
    const validation = validateForm(form);
    if (validation) {
      setFormError(validation);
      return;
    }

    setSaving(true);
    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      image: form.image.trim(),
      isActive: form.isActive,
    };
    const res = editing
      ? await authFetch<{ category?: unknown }>(`/admin/categories/${editing.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        })
      : await authFetch<{ category?: unknown }>("/admin/categories", {
          method: "POST",
          body: JSON.stringify(payload),
        });
    setSaving(false);

    if (!res.ok) {
      setFormError(
        describeApiError(
          res,
          editing ? "We couldn't update this category." : "We couldn't create this category."
        )
      );
      return;
    }

    const saved = normalizeAdminCategoryPayload(res.data);
    toast.success(
      res.message || (editing ? "Category updated." : "Category created."),
      saved
        ? {
            description: saved.isActive
              ? `"${saved.name}" is live and available when sellers create listings.`
              : `"${saved.name}" is saved but hidden from sellers until you activate it.`,
          }
        : undefined
    );
    setEditorOpen(false);
    setEditing(null);
    retry();
  };

  const toggleActive = async (category: AdminCategory) => {
    if (togglingId) return;
    setTogglingId(category.id);
    const next = !category.isActive;
    const res = await authFetch<{ category?: unknown }>(`/admin/categories/${category.id}`, {
      method: "PATCH",
      body: JSON.stringify({ isActive: next }),
    });
    setTogglingId(null);
    if (!res.ok) {
      toast.error(describeApiError(res, "We couldn't update this category."));
      return;
    }
    toast.success(next ? `"${category.name}" is now active.` : `"${category.name}" is now hidden.`);
    retry();
  };

  const confirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    const res = await authFetch<{ id?: string }>(`/admin/categories/${deleteTarget.id}`, {
      method: "DELETE",
    });
    setDeleting(false);
    if (!res.ok) {
      setDeleteError(describeApiError(res, "We couldn't delete this category."));
      return;
    }
    toast.success(res.message || "Category deleted.");
    setDeleteTarget(null);
    setDeleteError(null);
    retry();
  };

  const totalListings = categories?.reduce((sum, item) => sum + item.listingCount, 0) ?? 0;
  const activeCount = categories?.filter((item) => item.isActive).length ?? 0;
  const hiddenCount = (categories?.length ?? 0) - activeCount;
  const mostUsed = categories
    ? [...categories].sort((a, b) => b.listingCount - a.listingCount)[0] ?? null
    : null;

  return (
    <div className="space-y-6">
      <DashboardHeader
        eyebrow={
          <>
            <ShieldCheck className="size-3.5" aria-hidden />
            Admin console
          </>
        }
        title="Categories"
        description="Curate how the marketplace is organised. Create categories with a name, description and cover image, hide ones you don't need right now, and delete categories only once no listings reference them."
        actions={
          <Button
            type="button"
            onClick={openCreate}
            className="h-11 rounded-full bg-brand-plum px-5 text-sm font-semibold text-brand-cream hover:bg-brand-plum/90"
          >
            <Plus className="size-4" aria-hidden />
            New category
          </Button>
        }
      />

      {loading ? (
        <CategoriesSkeleton />
      ) : error || !categories ? (
        <DashboardStatePanel
          icon={TriangleAlert}
          tone="danger"
          title="We couldn't load categories"
          text={error || "Something went wrong while fetching the category list."}
        >
          <Button
            type="button"
            onClick={retry}
            className="h-11 rounded-full bg-brand-plum px-5 text-sm font-semibold text-brand-cream hover:bg-brand-plum/90"
          >
            <RefreshCw className="size-4" aria-hidden />
            Try again
          </Button>
        </DashboardStatePanel>
      ) : categories.length === 0 ? (
        <DashboardStatePanel
          icon={Layers}
          title="No categories yet"
          text="Categories group listings for buyers and are required before sellers can publish. Create your first category to get the marketplace organised."
        >
          <Button
            type="button"
            onClick={openCreate}
            className="h-11 rounded-full bg-brand-plum px-5 text-sm font-semibold text-brand-cream hover:bg-brand-plum/90"
          >
            <FolderPlus className="size-4" aria-hidden />
            Create a category
          </Button>
        </DashboardStatePanel>
      ) : (
        <>
          <section
            aria-label="Category summary"
            className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4"
          >
            <StatCard
              label="Categories"
              value={formatCount(categories.length)}
              hint={`${formatCount(activeCount)} active · ${formatCount(hiddenCount)} hidden`}
              icon={Layers}
              accent="plum"
            />
            <StatCard
              label="Categorised listings"
              value={formatCount(totalListings)}
              hint="Listings assigned to a category"
              icon={Tag}
              accent="lime"
            />
            <StatCard
              label="Most used category"
              value={mostUsed?.name || "—"}
              hint={
                mostUsed
                  ? `${formatCount(mostUsed.listingCount)} ${
                      mostUsed.listingCount === 1 ? "listing" : "listings"
                    }`
                  : "No categories yet"
              }
              icon={FolderPlus}
              accent="cream"
            />
            <StatCard
              label="Hidden categories"
              value={formatCount(hiddenCount)}
              hint="Not offered to sellers until activated"
              icon={ShieldCheck}
              accent="violet"
            />
          </section>

          <ul aria-label="Categories" className="grid gap-3.5 md:grid-cols-2">
            {categories.map((category) => {
              const busyToggle = togglingId === category.id;
              return (
                <li
                  key={category.id}
                  className={cn(
                    "flex flex-col gap-4 rounded-[1.4rem] border bg-brand-surface p-4 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_20px_44px_-34px_rgba(36,19,47,0.4)] sm:flex-row",
                    category.isActive ? "border-brand-border" : "border-dashed border-brand-border bg-brand-cream/40"
                  )}
                >
                  <div className="relative h-32 w-full shrink-0 overflow-hidden rounded-[1.05rem] bg-[#efeaf2] sm:h-[96px] sm:w-[116px]">
                    {category.image ? (
                      <Image
                        src={category.image}
                        alt=""
                        fill
                        sizes="(min-width: 640px) 116px, 100vw"
                        unoptimized
                        className="object-cover"
                      />
                    ) : (
                      <div className="grid size-full place-items-center text-brand-muted">
                        <ImageOff className="size-6" aria-hidden />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="break-words font-display text-[1.05rem] font-semibold leading-snug tracking-[-0.015em] text-brand-plum">
                        {category.name}
                      </h2>
                      {category.isActive ? (
                        <span className="rounded-full bg-brand-lime/50 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-brand-plum">
                          Active
                        </span>
                      ) : (
                        <span className="rounded-full bg-brand-cream px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-brand-muted">
                          Hidden
                        </span>
                      )}
                    </div>

                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-brand-muted">
                      {category.description || "No description yet."}
                    </p>

                    <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-brand-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <Tag className="size-3.5 text-brand-violet" aria-hidden />
                        <span className="font-medium text-brand-plum">
                          {formatCount(category.listingCount)}{" "}
                          {category.listingCount === 1 ? "listing" : "listings"}
                        </span>
                      </span>
                      {category.createdAt ? (
                        <span>Created {formatListingDate(category.createdAt)}</span>
                      ) : null}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <div className="inline-flex items-center gap-2 rounded-full border border-brand-border bg-brand-surface px-3 py-1.5">
                        <Switch
                          id={`category-active-${category.id}`}
                          checked={category.isActive}
                          disabled={togglingId !== null}
                          onCheckedChange={() => void toggleActive(category)}
                          aria-label={
                            category.isActive
                              ? `Hide ${category.name} from sellers`
                              : `Activate ${category.name}`
                          }
                        />
                        <label
                          htmlFor={`category-active-${category.id}`}
                          className="text-xs font-semibold text-brand-plum"
                        >
                          {busyToggle ? "Saving…" : category.isActive ? "Active" : "Hidden"}
                        </label>
                      </div>

                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => openEdit(category)}
                        className="h-9 rounded-full border-brand-border bg-brand-surface px-3.5 text-xs font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-cream hover:text-brand-plum"
                      >
                        <Pencil className="size-3.5" aria-hidden />
                        Edit
                      </Button>

                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setDeleteError(null);
                          setDeleteTarget(category);
                        }}
                        className="h-9 rounded-full border-[#fecdca] bg-brand-surface px-3.5 text-xs font-semibold text-[#b42318] hover:bg-[#fef3f2] hover:text-[#912018]"
                      >
                        <Trash2 className="size-3.5" aria-hidden />
                        Delete
                      </Button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          <p className="px-1 text-xs leading-relaxed text-brand-muted">
            Deleting is only allowed while a category has no listings attached. Listings are never
            deleted along with a category — reassign or remove them first.
          </p>
        </>
      )}

      {/* Create / edit dialog */}
      <Dialog
        open={editorOpen}
        onOpenChange={(open) => {
          if (!open) closeEditor();
        }}
      >
        <DialogContent className="max-h-[88vh] overflow-y-auto rounded-[1.5rem] border border-brand-border bg-brand-surface p-5 text-brand-plum shadow-[0_32px_64px_-24px_rgba(36,19,47,0.5)] sm:max-w-lg sm:p-6">
          <DialogHeader className="text-left">
            <DialogTitle className="font-display text-xl font-semibold tracking-[-0.02em] text-brand-plum">
              {editing ? "Edit category" : "New category"}
            </DialogTitle>
            <DialogDescription className="text-sm leading-relaxed text-brand-muted">
              {editing
                ? "Update how this category appears to buyers and sellers. Renaming keeps existing listings attached."
                : "Categories group listings across the marketplace. Sellers pick from active categories when they publish."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={submitForm} className="space-y-4" noValidate>
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="admin-category-name" className="text-[13px] font-semibold text-brand-plum">
                  Name
                </Label>
                <span className="font-mono text-[11px] text-brand-muted">
                  {form.name.trim().length}/{NAME_MAX}
                </span>
              </div>
              <Input
                id="admin-category-name"
                type="text"
                value={form.name}
                maxLength={NAME_MAX}
                onChange={(event) => {
                  setForm((current) => ({ ...current, name: event.target.value }));
                  if (formError) setFormError(null);
                }}
                placeholder="e.g. Furniture"
                aria-invalid={Boolean(formError)}
                className="h-11 rounded-full border-brand-border bg-brand-cream/50 px-4 text-sm text-brand-plum placeholder:text-brand-muted/70 focus-visible:border-brand-violet focus-visible:bg-brand-surface focus-visible:ring-3 focus-visible:ring-brand-violet/20"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label
                  htmlFor="admin-category-description"
                  className="text-[13px] font-semibold text-brand-plum"
                >
                  Description
                </Label>
                <span
                  className={cn(
                    "font-mono text-[11px]",
                    form.description.trim().length > DESCRIPTION_MAX
                      ? "text-destructive"
                      : "text-brand-muted"
                  )}
                >
                  {form.description.trim().length}/{DESCRIPTION_MAX}
                </span>
              </div>
              <Textarea
                id="admin-category-description"
                rows={3}
                value={form.description}
                onChange={(event) => {
                  setForm((current) => ({ ...current, description: event.target.value }));
                  if (formError) setFormError(null);
                }}
                placeholder="What belongs in this category? Shown as a hint on the categories page."
                className="min-h-24 rounded-2xl border-brand-border bg-brand-cream/50 px-4 py-3 text-sm leading-relaxed text-brand-plum placeholder:text-brand-muted/70 focus-visible:border-brand-violet focus-visible:bg-brand-surface focus-visible:ring-3 focus-visible:ring-brand-violet/20"
              />
            </div>

            <ImageSourcePicker
              id="admin-category-image"
              label="Cover image"
              optional
              value={form.image}
              onValueChange={(next) => {
                setForm((current) => ({ ...current, image: next }));
                if (imageError) setImageError(null);
                if (formError) setFormError(null);
              }}
              onFileSelected={handleCategoryImageSelected}
              uploading={imageUploading}
              disabled={saving}
              error={imageError}
              hint="Optional. A wide photo that represents the category on cards and banners. Upload a JPG, PNG or WebP file up to 4 MB, or paste an https image URL."
              preview="cover"
              uploadLabel="Upload category image"
              urlPlaceholder="https://images.example.com/category.jpg"
              onRemove={() => {
                setImageError(null);
                setForm((current) => ({ ...current, image: "" }));
                if (formError) setFormError(null);
              }}
            />

            <div className="flex items-center justify-between gap-4 rounded-2xl bg-brand-cream/70 px-4 py-3">
              <div>
                <Label htmlFor="admin-category-active" className="text-[13px] font-semibold text-brand-plum">
                  Active
                </Label>
                <p className="mt-0.5 text-xs leading-relaxed text-brand-muted">
                  Inactive categories stay on existing listings but are hidden when sellers pick a
                  category.
                </p>
              </div>
              <Switch
                id="admin-category-active"
                checked={form.isActive}
                onCheckedChange={(checked) =>
                  setForm((current) => ({ ...current, isActive: checked }))
                }
              />
            </div>

            {formError ? (
              <p
                role="alert"
                className="rounded-xl border border-[#fecdca] bg-[#fef3f2]/70 px-3.5 py-2.5 text-[13px] font-medium leading-relaxed text-[#b42318]"
              >
                {formError}
              </p>
            ) : null}

            <DialogFooter className="mt-2 flex-row justify-end gap-2 border-0 bg-transparent p-0">
              <Button
                type="button"
                variant="outline"
                onClick={closeEditor}
                disabled={saving}
                className="h-10 rounded-full border-brand-border bg-brand-surface px-4 text-[13px] font-semibold text-brand-plum hover:bg-brand-cream hover:text-brand-plum"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={saving || imageUploading}
                className="h-10 rounded-full bg-brand-plum px-4 text-[13px] font-semibold text-brand-cream hover:bg-brand-plum/90"
              >
                {saving ? (
                  <LoaderCircle className="size-4 animate-spin" aria-hidden />
                ) : (
                  <Tag className="size-4" aria-hidden />
                )}
                {saving ? "Saving…" : editing ? "Save changes" : "Create category"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation dialog */}
      <Dialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open && !deleting) {
            setDeleteTarget(null);
            setDeleteError(null);
          }
        }}
      >
        <DialogContent className="rounded-[1.5rem] border border-brand-border bg-brand-surface p-6 text-brand-plum shadow-[0_32px_64px_-24px_rgba(36,19,47,0.5)] sm:max-w-lg">
          <DialogHeader className="text-left">
            <DialogTitle className="font-display text-xl font-semibold tracking-[-0.02em] text-brand-plum">
              Delete this category?
            </DialogTitle>
            <DialogDescription className="text-sm leading-relaxed text-brand-muted">
              {deleteTarget ? (
                <>
                  &ldquo;{deleteTarget.name}&rdquo; has{" "}
                  {formatCount(deleteTarget.listingCount)}{" "}
                  {deleteTarget.listingCount === 1 ? "listing" : "listings"} attached. Categories
                  with listings can&apos;t be deleted — hide the category instead, or reassign its
                  listings first.
                </>
              ) : null}
            </DialogDescription>
          </DialogHeader>

          {deleteError ? (
            <p
              role="alert"
              className="rounded-xl border border-[#fecdca] bg-[#fef3f2]/70 px-3.5 py-2.5 text-[13px] font-medium leading-relaxed text-[#b42318]"
            >
              {deleteError}
            </p>
          ) : null}

          <DialogFooter className="mt-2 flex-row justify-end gap-2 border-0 bg-transparent p-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setDeleteTarget(null);
                setDeleteError(null);
              }}
              disabled={deleting}
              className="h-10 rounded-full border-brand-border bg-brand-surface px-4 text-[13px] font-semibold text-brand-plum hover:bg-brand-cream hover:text-brand-plum"
            >
              Keep category
            </Button>
            <Button
              type="button"
              onClick={() => void confirmDelete()}
              disabled={deleting}
              className="h-10 rounded-full bg-[#b42318] px-4 text-[13px] font-semibold text-white hover:bg-[#912018]"
            >
              {deleting ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden />
              ) : (
                <Trash2 className="size-4" aria-hidden />
              )}
              {deleting ? "Deleting…" : "Delete category"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function CategoriesSkeleton() {
  return (
    <div aria-label="Loading categories" className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-[124px] animate-pulse rounded-[1.35rem] border border-brand-border bg-brand-surface"
          />
        ))}
      </div>
      <div className="grid gap-3.5 md:grid-cols-2">
        {[0, 1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-[210px] animate-pulse rounded-[1.4rem] border border-brand-border bg-brand-surface sm:h-[160px]"
          />
        ))}
      </div>
    </div>
  );
}
