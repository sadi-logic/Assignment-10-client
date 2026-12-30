/**
 * Client-safe API helpers + types for seller and admin dashboards.
 * Every authenticated call goes through `authFetch`, which attaches the
 * short-lived BetterAuth JWT as `Authorization: Bearer <token>`.
 */
import {
  API_URL,
  normalizeCategoriesPayload,
  normalizeListing,
  normalizePagination,
  type MarketplaceCategory,
  type MarketplaceListing,
  type Pagination,
} from "./api";
import { getAuthToken } from "./auth-client";
import { normalizeOrderReview, type OrderReview } from "./reviews";

export interface ApiFieldError {
  path: string;
  message: string;
}

export interface ApiResult<T = unknown> {
  ok: boolean;
  status: number;
  data: T | null;
  message: string;
  errors: ApiFieldError[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function str(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function firstStr(...values: unknown[]): string {
  for (const value of values) {
    const result = str(value);
    if (result) return result;
  }
  return "";
}

/** Fetch wrapper for Express APIs that require `Authorization: Bearer`. */
export async function authFetch<T = unknown>(
  path: string,
  init: RequestInit = {}
): Promise<ApiResult<T>> {
  const token = await getAuthToken();
  if (!token) {
    return {
      ok: false,
      status: 401,
      data: null,
      message: "Your session has expired. Please log in again.",
      errors: [],
    };
  }

  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  headers.set("Authorization", `Bearer ${token}`);
  const isMultipart =
    typeof FormData !== "undefined" && init.body instanceof FormData;
  // Let the browser set the multipart boundary for FormData uploads.
  if (init.body !== undefined && !isMultipart && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  try {
    const response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers,
      cache: "no-store",
    });
    let body: unknown = null;
    try {
      body = await response.json();
    } catch {
      body = null;
    }
    const root = isRecord(body) ? body : {};
    return {
      ok: response.ok,
      status: response.status,
      data: (root.data as T | undefined) ?? null,
      message: str(root.message),
      errors: Array.isArray(root.errors)
        ? root.errors
            .filter(isRecord)
            .map((issue) => ({ path: str(issue.path), message: str(issue.message) }))
            .filter((issue) => issue.message)
        : [],
    };
  } catch {
    return {
      ok: false,
      status: 0,
      data: null,
      message: "We couldn't reach the server. Check your connection and try again.",
      errors: [],
    };
  }
}

/** First validation message (if any) from an API error result. */
export function describeApiError(result: ApiResult<unknown>, fallback: string): string {
  if (result.errors.length > 0) return result.errors[0].message;
  return result.message || fallback;
}

/* ------------------------------------------------------------------ */
/* Image uploads (imgbb via Express)                                   */
/* ------------------------------------------------------------------ */

/** Server-side upload cap: 4 MB (Vercel functions accept ~4.5 MB bodies). */
export const UPLOAD_MAX_BYTES = 4 * 1024 * 1024;
/** File picker `accept` value shared by every upload control. */
export const UPLOAD_ACCEPT = "image/jpeg,image/png,image/webp";
const UPLOAD_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];

export interface UploadedImage {
  url: string;
  publicId: string;
  width: number;
  height: number;
  bytes: number;
  format: string;
}

/** Opaque reference to a private MongoDB document (`db:doc:<ObjectId>`). */
export interface UploadedDocument {
  reference: string;
  format: string;
  bytes: number;
}

/** Authenticated binary download of a seller's private verification document. */
export interface SellerDocumentFile {
  blob: Blob;
  mimeType: string;
  filename: string;
}

/** Shown when an application still points at the retired Cloudinary storage. */
export const LEGACY_DOCUMENT_MESSAGE =
  "This document was uploaded to the old Cloudinary storage and can no longer be opened. Ask the seller to upload their document again from the seller application.";

/**
 * Client-side pre-check for the file pickers. Returns a readable error or
 * `null` when the file looks uploadable (the server still validates bytes).
 */
export function validateImageForUpload(file: File): string | null {
  const type = (file.type || "").toLowerCase();
  if (!UPLOAD_MIME_TYPES.includes(type)) {
    return "Choose a JPG, PNG or WebP image.";
  }
  if (file.size === 0) return "That file is empty. Choose another image.";
  if (file.size > UPLOAD_MAX_BYTES) {
    return "Image is too large. Choose a file under 4 MB.";
  }
  return null;
}

function normalizeUploadedImage(raw: unknown): UploadedImage | null {
  if (!isRecord(raw)) return null;
  const url = str(raw.url);
  if (!/^https?:\/\//i.test(url)) return null;
  const rawBytes = Number(raw.bytes);
  const rawWidth = Number(raw.width);
  const rawHeight = Number(raw.height);
  return {
    url,
    publicId: str(raw.publicId),
    width: Number.isFinite(rawWidth) && rawWidth > 0 ? Math.round(rawWidth) : 0,
    height: Number.isFinite(rawHeight) && rawHeight > 0 ? Math.round(rawHeight) : 0,
    bytes: Number.isFinite(rawBytes) && rawBytes > 0 ? Math.round(rawBytes) : 0,
    format: str(raw.format),
  };
}

function normalizeUploadedDocument(raw: unknown): UploadedDocument | null {
  if (!isRecord(raw)) return null;
  const reference = str(raw.reference);
  if (!/^db:doc:[0-9a-fA-F]{24}$/.test(reference)) return null;
  const rawBytes = Number(raw.bytes);
  return {
    reference,
    format: str(raw.format),
    bytes: Number.isFinite(rawBytes) && rawBytes > 0 ? Math.round(rawBytes) : 0,
  };
}

/** POSTs a single file as multipart/form-data under the field name `file`. */
async function postMultipart<T>(
  path: string,
  file: File,
  extract: (rootData: unknown) => T | null
): Promise<ApiResult<T>> {
  const token = await getAuthToken();
  if (!token) {
    return {
      ok: false,
      status: 401,
      data: null,
      message: "Your session has expired. Please log in again.",
      errors: [],
    };
  }

  const form = new FormData();
  form.append("file", file, file.name || "image");

  try {
    const response = await fetch(`${API_URL}${path}`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: form,
      cache: "no-store",
    });
    let body: unknown = null;
    try {
      body = await response.json();
    } catch {
      body = null;
    }
    const root = isRecord(body) ? body : {};
    const errors = Array.isArray(root.errors)
      ? root.errors
          .filter(isRecord)
          .map((issue) => ({ path: str(issue.path), message: str(issue.message) }))
          .filter((issue) => issue.message)
      : [];
    const parsed = response.ok ? extract(root.data) : null;
    const ok = response.ok && parsed !== null;
    return {
      ok,
      status: response.status,
      data: parsed,
      message:
        str(root.message) ||
        (!ok && response.ok ? "The server returned an unexpected upload response." : ""),
      errors,
    };
  } catch {
    return {
      ok: false,
      status: 0,
      data: null,
      message: "We couldn't reach the server. Check your connection and try again.",
      errors: [],
    };
  }
}

/** Uploads a square profile photo (any signed-in member). */
export function uploadAvatarImage(file: File): Promise<ApiResult<UploadedImage>> {
  return postMultipart("/uploads/avatar", file, (data) =>
    normalizeUploadedImage(isRecord(data) ? data.upload : null)
  );
}

/** Uploads a listing photo (approved, active sellers only). */
export function uploadListingImage(file: File): Promise<ApiResult<UploadedImage>> {
  return postMultipart("/uploads/listing", file, (data) =>
    normalizeUploadedImage(isRecord(data) ? data.upload : null)
  );
}

/** Uploads a category cover image (admins only). */
export function uploadCategoryImage(file: File): Promise<ApiResult<UploadedImage>> {
  return postMultipart("/uploads/category", file, (data) =>
    normalizeUploadedImage(isRecord(data) ? data.upload : null)
  );
}

/** Uploads a private NID / business document for a seller application. */
export function uploadSellerDocument(file: File): Promise<ApiResult<UploadedDocument>> {
  return postMultipart("/uploads/document", file, (data) =>
    normalizeUploadedDocument(isRecord(data) ? data.document : null)
  );
}

const DOCUMENT_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];

/**
 * Admin-only: downloads a seller's private NID / business document from the
 * API as raw bytes (the endpoint is not JSON). Old Cloudinary references come
 * back as a 410 with a readable message in `message`.
 */
export async function fetchSellerDocument(
  sellerId: string
): Promise<ApiResult<SellerDocumentFile>> {
  const token = await getAuthToken();
  if (!token) {
    return {
      ok: false,
      status: 401,
      data: null,
      message: "Your session has expired. Please log in again.",
      errors: [],
    };
  }

  try {
    const response = await fetch(
      `${API_URL}/admin/sellers/${encodeURIComponent(sellerId)}/document`,
      {
        headers: {
          Accept: "image/jpeg,image/png,image/webp,application/json",
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      }
    );

    if (!response.ok) {
      let body: unknown = null;
      try {
        body = await response.json();
      } catch {
        body = null;
      }
      const root = isRecord(body) ? body : {};
      return {
        ok: false,
        status: response.status,
        data: null,
        message: str(root.message),
        errors: Array.isArray(root.errors)
          ? root.errors
              .filter(isRecord)
              .map((issue) => ({ path: str(issue.path), message: str(issue.message) }))
              .filter((issue) => issue.message)
          : [],
      };
    }

    const blob = await response.blob();
    if (blob.size === 0) {
      return {
        ok: false,
        status: response.status,
        data: null,
        message: "The document came back empty. Ask the seller to upload it again.",
        errors: [],
      };
    }
    const headerType = (response.headers.get("Content-Type") ?? "")
      .split(";")[0]
      .trim()
      .toLowerCase();
    const mimeType = (blob.type || headerType).toLowerCase();
    if (!DOCUMENT_MIME_TYPES.includes(mimeType)) {
      return {
        ok: false,
        status: response.status,
        data: null,
        message: "The document came back in an unexpected format.",
        errors: [],
      };
    }
    const disposition = response.headers.get("Content-Disposition") ?? "";
    const filename = /filename="?([^";]+)"?/i.exec(disposition)?.[1]?.trim();
    return {
      ok: true,
      status: response.status,
      data: {
        blob,
        mimeType,
        filename: filename || `seller-document.${mimeType.split("/")[1] ?? "jpg"}`,
      },
      message: "",
      errors: [],
    };
  } catch {
    return {
      ok: false,
      status: 0,
      data: null,
      message: "We couldn't reach the server. Check your connection and try again.",
      errors: [],
    };
  }
}

/* ------------------------------------------------------------------ */
/* Categories (public)                                                 */
/* ------------------------------------------------------------------ */

export async function fetchCategories(): Promise<MarketplaceCategory[]> {
  try {
    const response = await fetch(`${API_URL}/categories`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    if (!response.ok) return [];
    return normalizeCategoriesPayload(await response.json());
  } catch {
    return [];
  }
}

/* ------------------------------------------------------------------ */
/* Listings (seller + admin views)                                     */
/* ------------------------------------------------------------------ */

export interface ManagedListing {
  id: string;
  title: string;
  description: string;
  images: string[];
  price: number;
  condition: string;
  location: string;
  status: string;
  rejectionReason: string;
  isFeatured: boolean;
  views: number;
  createdAt: string;
  updatedAt: string;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  sellerId: string;
  sellerName: string;
  sellerEmail: string;
  sellerBusinessName: string;
}

export function normalizeManagedListing(raw: unknown): ManagedListing | null {
  if (!isRecord(raw)) return null;
  const id = firstStr(raw.id, raw._id);
  const title = str(raw.title);
  if (!id || !title) return null;

  const category = isRecord(raw.categoryId) ? raw.categoryId : null;
  const seller = isRecord(raw.sellerId) ? raw.sellerId : null;
  const price = Number(raw.price);

  return {
    id,
    title,
    description: str(raw.description),
    images: Array.isArray(raw.images)
      ? raw.images.filter((value): value is string => typeof value === "string" && value.trim().length > 0)
      : [],
    price: Number.isFinite(price) ? price : 0,
    condition: str(raw.condition),
    location: str(raw.location),
    status: str(raw.status).toLowerCase() || "pending",
    rejectionReason: str(raw.rejectionReason),
    isFeatured: raw.isFeatured === true,
    views: Number.isFinite(Number(raw.views)) ? Math.max(0, Number(raw.views)) : 0,
    createdAt: str(raw.createdAt),
    updatedAt: str(raw.updatedAt),
    categoryId: category ? firstStr(category.id, category._id) : "",
    categoryName: category ? str(category.name) : "",
    categorySlug: category ? str(category.slug) : "",
    sellerId: seller ? firstStr(seller.id, seller._id) : "",
    sellerName: seller ? str(seller.name) : "",
    sellerEmail: seller ? str(seller.email) : "",
    sellerBusinessName: seller ? str(seller.businessName) : "",
  };
}

export interface ListingCounts {
  pending: number;
  approved: number;
  rejected: number;
  sold: number;
  active: number;
  removed: number;
}

export interface MyListingsResult {
  listings: ManagedListing[];
  counts: ListingCounts;
  pagination: Pagination;
}

function normalizeCounts(raw: unknown): ListingCounts {
  const record = isRecord(raw) ? raw : {};
  const pick = (key: string) => {
    const value = Number(record[key]);
    return Number.isFinite(value) && value > 0 ? value : 0;
  };
  return {
    pending: pick("pending"),
    approved: pick("approved"),
    rejected: pick("rejected"),
    sold: pick("sold"),
    active: pick("active"),
    removed: pick("removed"),
  };
}

export function normalizeMyListingsPayload(payload: unknown): MyListingsResult {
  const root = isRecord(payload) ? payload : {};
  const rawList = Array.isArray(root.listings) ? root.listings : [];
  const listings = rawList
    .map(normalizeManagedListing)
    .filter((item): item is ManagedListing => item !== null);
  const pagination = normalizePagination(root.pagination, {
    page: 1,
    limit: 8,
    count: listings.length,
  });
  return { listings, counts: normalizeCounts(root.counts), pagination };
}

export type AdminListingsResult = MyListingsResult;

/** Status tabs available in the admin moderation queue. */
export type AdminListingStatusFilter =
  | "all"
  | "pending"
  | "approved"
  | "rejected"
  | "sold"
  | "removed";

const ADMIN_LISTING_STATUSES: readonly AdminListingStatusFilter[] = [
  "pending",
  "approved",
  "rejected",
  "sold",
  "removed",
];

/** Normalise the `?status=` query value the admin landed on. */
export function parseAdminListingStatus(value: unknown): AdminListingStatusFilter {
  const key = str(value).toLowerCase();
  return (ADMIN_LISTING_STATUSES as readonly string[]).includes(key)
    ? (key as AdminListingStatusFilter)
    : "all";
}

/** `/api/admin/listings` returns listings + per-status counts + pagination. */
export function normalizeAdminListingsPayload(payload: unknown): AdminListingsResult {
  return normalizeMyListingsPayload(payload);
}

/* ------------------------------------------------------------------ */
/* Seller applications + admin sellers                                 */
/* ------------------------------------------------------------------ */

export type ApplicationStatus = "pending" | "approved" | "rejected";

export interface AdminApplication {
  id: string;
  businessName: string;
  businessDescription: string;
  nidOrDocument: string;
  /** True when the applicant uploaded a private document file. */
  documentUploaded: boolean;
  /** True when the uploaded file still points at the retired Cloudinary storage. */
  documentLegacy: boolean;
  status: ApplicationStatus;
  rejectionReason: string;
  reviewedAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  reviewedBy: { name: string; email: string } | null;
}

export interface AdminSeller {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  profileImage: string;
  sellerStatus: ApplicationStatus;
  businessName: string;
  businessDescription: string;
  isBanned: boolean;
  isSuspended: boolean;
  createdAt: string;
  updatedAt: string;
  application: AdminApplication | null;
}

function asApplicationStatus(value: unknown): ApplicationStatus {
  return value === "approved" || value === "rejected" ? value : "pending";
}

function normalizeApplication(raw: unknown): AdminApplication | null {
  if (!isRecord(raw)) return null;
  const status = asApplicationStatus(raw.status);
  const reviewer = isRecord(raw.reviewedBy) ? raw.reviewedBy : null;
  return {
    id: firstStr(raw.id, raw._id),
    businessName: str(raw.businessName),
    businessDescription: str(raw.businessDescription),
    nidOrDocument: str(raw.nidOrDocument),
    documentUploaded: raw.documentUploaded === true,
    documentLegacy: raw.documentLegacy === true,
    status,
    rejectionReason: str(raw.rejectionReason),
    reviewedAt: str(raw.reviewedAt) || null,
    createdAt: str(raw.createdAt) || null,
    updatedAt: str(raw.updatedAt) || null,
    reviewedBy: reviewer
      ? { name: str(reviewer.name), email: str(reviewer.email) }
      : null,
  };
}

export function normalizeAdminSeller(raw: unknown): AdminSeller | null {
  if (!isRecord(raw)) return null;
  const id = firstStr(raw.id, raw._id);
  const name = str(raw.name);
  if (!id || !name) return null;
  const app = normalizeApplication(raw.application);

  return {
    id,
    name,
    email: str(raw.email),
    phone: str(raw.phone),
    address: str(raw.address),
    profileImage: str(raw.profileImage),
    sellerStatus: asApplicationStatus(raw.sellerStatus),
    businessName: firstStr(raw.businessName, app?.businessName),
    businessDescription: firstStr(raw.businessDescription, app?.businessDescription),
    isBanned: raw.isBanned === true,
    isSuspended: raw.isSuspended === true,
    createdAt: str(raw.createdAt),
    updatedAt: str(raw.updatedAt),
    application: app,
  };
}

export interface AdminSellersResult {
  sellers: AdminSeller[];
  counts: { pending: number; approved: number; rejected: number };
  pagination: Pagination;
}

/** Status tabs available in the admin seller review queue. */
export type AdminSellerStatusFilter = "all" | "pending" | "approved" | "rejected";

/** Normalise the `?status=` query value the admin landed on. */
export function parseAdminSellerStatus(value: unknown): AdminSellerStatusFilter {
  return value === "pending" || value === "approved" || value === "rejected" ? value : "all";
}

export function normalizeAdminSellersPayload(payload: unknown): AdminSellersResult {
  const root = isRecord(payload) ? payload : {};
  const rawList = Array.isArray(root.sellers) ? root.sellers : [];
  const sellers = rawList
    .map(normalizeAdminSeller)
    .filter((item): item is AdminSeller => item !== null);
  const rawCounts = isRecord(root.counts) ? root.counts : {};
  const pick = (key: string) => {
    const value = Number(rawCounts[key]);
    return Number.isFinite(value) && value > 0 ? value : 0;
  };
  return {
    sellers,
    counts: { pending: pick("pending"), approved: pick("approved"), rejected: pick("rejected") },
    pagination: normalizePagination(root.pagination, {
      page: 1,
      limit: 8,
      count: sellers.length,
    }),
  };
}

export interface AdminStats {
  users: {
    total: number;
    admins: number;
    buyers: number;
    sellers: { total: number; pending: number; approved: number; rejected: number };
  };
  listings: {
    total: number;
    pending: number;
    approved: number;
    rejected: number;
    sold: number;
    active: number;
    featured: number;
  };
  orders: {
    total: number;
    pending: number;
    confirmed: number;
    shipped: number;
    delivered: number;
    cancelled: number;
    refunded: number;
    paid: number;
    paidVolume: number;
  };
}

export function normalizeAdminStats(payload: unknown): AdminStats | null {
  if (!isRecord(payload)) return null;
  const users = isRecord(payload.users) ? payload.users : {};
  const sellers = isRecord(users.sellers) ? users.sellers : {};
  const listings = isRecord(payload.listings) ? payload.listings : {};
  const orders = isRecord(payload.orders) ? payload.orders : {};
  const num = (value: unknown) => {
    const n = Number(value);
    return Number.isFinite(n) && n > 0 ? n : 0;
  };
  const stats: AdminStats = {
    users: {
      total: num(users.total),
      admins: num(users.admins),
      buyers: num(users.buyers),
      sellers: {
        total: num(sellers.total),
        pending: num(sellers.pending),
        approved: num(sellers.approved),
        rejected: num(sellers.rejected),
      },
    },
    listings: {
      total: num(listings.total),
      pending: num(listings.pending),
      approved: num(listings.approved),
      rejected: num(listings.rejected),
      sold: num(listings.sold),
      active: num(listings.active),
      featured: num(listings.featured),
    },
    orders: {
      total: num(orders.total),
      pending: num(orders.pending),
      confirmed: num(orders.confirmed),
      shipped: num(orders.shipped),
      delivered: num(orders.delivered),
      cancelled: num(orders.cancelled),
      refunded: num(orders.refunded),
      paid: num(orders.paid),
      paidVolume: num(orders.paidVolume),
    },
  };
  return stats;
}

/* ------------------------------------------------------------------ */
/* Orders (buyer, seller + admin views)                                */
/* ------------------------------------------------------------------ */

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded";

export type OrderPaymentStatus = "unpaid" | "paid" | "failed" | "refunded";
export type OrderStatusFilter = "all" | OrderStatus;
export type OrderPaymentFilter = "all" | OrderPaymentStatus;

const ORDER_STATUS_VALUES: readonly OrderStatus[] = [
  "pending",
  "confirmed",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
];
const PAYMENT_STATUS_VALUES: readonly OrderPaymentStatus[] = [
  "unpaid",
  "paid",
  "failed",
  "refunded",
];

function asOrderStatus(value: unknown): OrderStatus {
  const key = str(value).toLowerCase();
  return (ORDER_STATUS_VALUES as readonly string[]).includes(key)
    ? (key as OrderStatus)
    : "pending";
}

function asPaymentStatus(value: unknown): OrderPaymentStatus {
  const key = str(value).toLowerCase();
  return (PAYMENT_STATUS_VALUES as readonly string[]).includes(key)
    ? (key as OrderPaymentStatus)
    : "unpaid";
}

/** Normalise a `?status=` query value for order tabs. */
export function parseOrderStatusFilter(value: unknown): OrderStatusFilter {
  const key = str(value).toLowerCase();
  return (ORDER_STATUS_VALUES as readonly string[]).includes(key)
    ? (key as OrderStatus)
    : "all";
}

/** Normalise a `?paymentStatus=` query value for the admin order filter. */
export function parseOrderPaymentFilter(value: unknown): OrderPaymentFilter {
  const key = str(value).toLowerCase();
  return (PAYMENT_STATUS_VALUES as readonly string[]).includes(key)
    ? (key as OrderPaymentStatus)
    : "all";
}

export interface OrderPerson {
  id: string;
  name: string;
  email: string;
  image: string;
  businessName: string;
}

export interface OrderListing {
  id: string;
  title: string;
  images: string[];
  image: string;
  price: number;
  condition: string;
  location: string;
  status: string;
}

export interface OrderPaymentSummary {
  transactionId: string;
  method: string;
  status: string;
  amount: number;
  createdAt: string;
}

export interface MarketplaceOrder {
  id: string;
  buyerId: string;
  sellerId: string;
  listingId: string;
  buyer: OrderPerson | null;
  seller: OrderPerson | null;
  listing: OrderListing | null;
  amount: number;
  currency: string;
  status: OrderStatus;
  paymentStatus: OrderPaymentStatus;
  shippingAddress: string;
  trackingNote: string;
  paidAt: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
  updatedAt: string;
  payment: OrderPaymentSummary | null;
  review: OrderReview | null;
}

function normalizeOrderPerson(raw: unknown): OrderPerson | null {
  if (!isRecord(raw)) return null;
  const id = firstStr(raw.id, raw._id);
  const name = str(raw.name);
  const email = str(raw.email);
  if (!id && !name && !email) return null;
  return {
    id,
    name,
    email,
    image: str(raw.image),
    businessName: str(raw.businessName),
  };
}

function normalizeOrderListing(raw: unknown): OrderListing | null {
  if (!isRecord(raw)) return null;
  const id = firstStr(raw.id, raw._id);
  const title = str(raw.title);
  if (!id && !title) return null;
  const images = Array.isArray(raw.images)
    ? raw.images.filter(
        (value): value is string => typeof value === "string" && value.trim().length > 0
      )
    : [];
  const price = Number(raw.price);
  return {
    id,
    title,
    images,
    image: str(raw.image) || images[0] || "",
    price: Number.isFinite(price) ? price : 0,
    condition: str(raw.condition),
    location: str(raw.location),
    status: str(raw.status).toLowerCase(),
  };
}

function normalizeOrderPayment(raw: unknown): OrderPaymentSummary | null {
  if (!isRecord(raw)) return null;
  const amount = Number(raw.amount);
  return {
    transactionId: str(raw.transactionId),
    method: str(raw.method),
    status: str(raw.status).toLowerCase(),
    amount: Number.isFinite(amount) ? amount : 0,
    createdAt: str(raw.createdAt),
  };
}

function nullableDate(value: unknown): string | null {
  return str(value) || null;
}

export function normalizeOrder(raw: unknown): MarketplaceOrder | null {
  if (!isRecord(raw)) return null;
  const id = firstStr(raw.id, raw._id);
  if (!id) return null;
  const amount = Number(raw.amount);
  return {
    id,
    buyerId: firstStr(raw.buyerId, isRecord(raw.buyer) ? raw.buyer.id : ""),
    sellerId: firstStr(raw.sellerId, isRecord(raw.seller) ? raw.seller.id : ""),
    listingId: firstStr(raw.listingId, isRecord(raw.listing) ? raw.listing.id : ""),
    buyer: normalizeOrderPerson(raw.buyer),
    seller: normalizeOrderPerson(raw.seller),
    listing: normalizeOrderListing(raw.listing),
    amount: Number.isFinite(amount) ? amount : 0,
    currency: str(raw.currency) || "BDT",
    status: asOrderStatus(raw.status),
    paymentStatus: asPaymentStatus(raw.paymentStatus),
    shippingAddress: str(raw.shippingAddress),
    trackingNote: str(raw.trackingNote),
    paidAt: nullableDate(raw.paidAt),
    shippedAt: nullableDate(raw.shippedAt),
    deliveredAt: nullableDate(raw.deliveredAt),
    cancelledAt: nullableDate(raw.cancelledAt),
    createdAt: str(raw.createdAt),
    updatedAt: str(raw.updatedAt),
    payment: normalizeOrderPayment(raw.payment),
    review: normalizeOrderReview(raw.review),
  };
}

export interface OrderStatusCounts {
  all: number;
  pending: number;
  confirmed: number;
  shipped: number;
  delivered: number;
  cancelled: number;
  refunded: number;
}

function normalizeOrderCounts(raw: unknown): OrderStatusCounts {
  const record = isRecord(raw) ? raw : {};
  const pick = (key: string) => {
    const value = Number(record[key]);
    return Number.isFinite(value) && value > 0 ? value : 0;
  };
  const counts: OrderStatusCounts = {
    all: pick("all"),
    pending: pick("pending"),
    confirmed: pick("confirmed"),
    shipped: pick("shipped"),
    delivered: pick("delivered"),
    cancelled: pick("cancelled"),
    refunded: pick("refunded"),
  };
  if (counts.all === 0) {
    counts.all =
      counts.pending +
      counts.confirmed +
      counts.shipped +
      counts.delivered +
      counts.cancelled +
      counts.refunded;
  }
  return counts;
}

export interface OrdersResult {
  orders: MarketplaceOrder[];
  counts: OrderStatusCounts;
  pagination: Pagination;
}

export interface SellerOrdersResult extends OrdersResult {
  paidTotal: number;
}

export interface AdminOrdersResult extends OrdersResult {
  summary: { paidVolume: number; paidOrders: number };
}

function normalizeOrdersRoot(payload: unknown, fallbackLimit: number): OrdersResult {
  const root = isRecord(payload) ? payload : {};
  const rawList = Array.isArray(root.orders) ? root.orders : [];
  const orders = rawList
    .map(normalizeOrder)
    .filter((item): item is MarketplaceOrder => item !== null);
  const pagination = normalizePagination(root.pagination, {
    page: 1,
    limit: fallbackLimit,
    count: orders.length,
  });
  return { orders, counts: normalizeOrderCounts(root.counts), pagination };
}

/** `/api/orders` - the signed-in buyer's orders. */
export function normalizeOrdersPayload(payload: unknown): OrdersResult {
  return normalizeOrdersRoot(payload, 8);
}

/** `/api/seller/orders` - incoming sales + paid total. */
export function normalizeSellerOrdersPayload(payload: unknown): SellerOrdersResult {
  const root = normalizeOrdersRoot(payload, 8);
  const rawTotal = isRecord(payload) ? Number(payload.paidTotal) : 0;
  return {
    ...root,
    paidTotal: Number.isFinite(rawTotal) && rawTotal > 0 ? rawTotal : 0,
  };
}

/** `/api/admin/orders` - marketplace-wide oversight + paid volume summary. */
export function normalizeAdminOrdersPayload(payload: unknown): AdminOrdersResult {
  const root = normalizeOrdersRoot(payload, 10);
  const summary = isRecord(payload) && isRecord(payload.summary) ? payload.summary : {};
  const paidVolume = Number(summary.paidVolume);
  const paidOrders = Number(summary.paidOrders);
  return {
    ...root,
    summary: {
      paidVolume: Number.isFinite(paidVolume) && paidVolume > 0 ? paidVolume : 0,
      paidOrders: Number.isFinite(paidOrders) && paidOrders > 0 ? paidOrders : 0,
    },
  };
}

/** Single-order responses (`{ order }`) used by detail + checkout confirm views. */
export function normalizeOrderPayload(payload: unknown): MarketplaceOrder | null {
  if (!isRecord(payload)) return null;
  return normalizeOrder(isRecord(payload.order) ? payload.order : payload);
}

/* ------------------------------------------------------------------ */
/* Profile                                                             */
/* ------------------------------------------------------------------ */

export interface MemberProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  profileImage: string;
  role: string;
  sellerStatus: string | null;
  businessName: string;
  businessDescription: string;
  createdAt: string;
}

export function normalizeProfile(raw: unknown): MemberProfile | null {
  if (!isRecord(raw)) return null;
  const id = firstStr(raw.id, raw._id);
  const name = str(raw.name);
  if (!id || !name) return null;
  return {
    id,
    name,
    email: str(raw.email),
    phone: str(raw.phone),
    address: str(raw.address),
    profileImage: str(raw.profileImage),
    role: str(raw.role) || "user",
    sellerStatus: str(raw.sellerStatus) || null,
    businessName: str(raw.businessName),
    businessDescription: str(raw.businessDescription),
    createdAt: str(raw.createdAt),
  };
}

/* ------------------------------------------------------------------ */
/* Shared analytics shapes                                             */
/* ------------------------------------------------------------------ */

export interface StatusCount {
  status: string;
  count: number;
}

export interface CategoryListingCount {
  categoryId: string;
  name: string;
  listings: number;
}

function unwrapPayload(payload: unknown): Record<string, unknown> {
  const root = isRecord(payload) ? payload : {};
  return isRecord(root.data) ? root.data : root;
}

function nonNegative(value: unknown): number {
  const numeric = Number(value);
  return Number.isFinite(numeric) && numeric > 0 ? numeric : 0;
}

function wholeNonNegative(value: unknown): number {
  return Math.floor(nonNegative(value));
}

function normalizeStatusCounts(raw: unknown): StatusCount[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(isRecord)
    .map((row) => ({ status: str(row.status).toLowerCase(), count: wholeNonNegative(row.count) }))
    .filter((row) => row.status.length > 0);
}

function normalizeCategoryCounts(raw: unknown): CategoryListingCount[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(isRecord)
    .map((row) => ({
      categoryId: firstStr(row.categoryId, row._id),
      name: firstStr(row.name) || "Uncategorised",
      listings: wholeNonNegative(row.listings),
    }))
    .filter((row) => row.name.length > 0);
}

/* ------------------------------------------------------------------ */
/* Buyer analytics                                                     */
/* ------------------------------------------------------------------ */

export interface BuyerAnalyticsStats {
  totalOrders: number;
  paidOrders: number;
  totalSpent: number;
  wishlistCount: number;
  totalReviews: number;
}

export interface BuyerMonthlyPoint {
  month: string;
  label: string;
  orders: number;
  spent: number;
}

export interface BuyerRecentOrder {
  id: string;
  amount: number;
  status: OrderStatus;
  paymentStatus: OrderPaymentStatus;
  createdAt: string;
  listingId: string;
  listingTitle: string;
  listingImage: string;
  sellerName: string;
}

export interface BuyerRecentReview {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  listingId: string;
  listingTitle: string;
  listingImage: string;
}

export interface BuyerAnalytics {
  stats: BuyerAnalyticsStats;
  monthly: BuyerMonthlyPoint[];
  orderStatus: StatusCount[];
  recentOrders: BuyerRecentOrder[];
  recentReviews: BuyerRecentReview[];
}

export function normalizeBuyerAnalytics(payload: unknown): BuyerAnalytics {
  const data = unwrapPayload(payload);
  const stats = isRecord(data.stats) ? data.stats : {};
  const monthly: BuyerMonthlyPoint[] = (Array.isArray(data.monthly) ? data.monthly : [])
    .filter(isRecord)
    .map((row) => ({
      month: str(row.month),
      label: str(row.label) || str(row.month),
      orders: wholeNonNegative(row.orders),
      spent: nonNegative(row.spent),
    }));
  const recentOrders: BuyerRecentOrder[] = (Array.isArray(data.recentOrders) ? data.recentOrders : [])
    .filter(isRecord)
    .map((row) => ({
      id: firstStr(row.id, row._id),
      amount: nonNegative(row.amount),
      status: asOrderStatus(row.status),
      paymentStatus: asPaymentStatus(row.paymentStatus),
      createdAt: str(row.createdAt),
      listingId: str(row.listingId),
      listingTitle: firstStr(row.listingTitle) || "Bechedaw order",
      listingImage: str(row.listingImage),
      sellerName: firstStr(row.sellerName) || "Bechedaw seller",
    }))
    .filter((row) => row.id.length > 0);
  const recentReviews: BuyerRecentReview[] = (Array.isArray(data.recentReviews) ? data.recentReviews : [])
    .filter(isRecord)
    .map((row) => ({
      id: firstStr(row.id, row._id),
      rating: Math.min(5, Math.max(0, Math.round(nonNegative(row.rating)))),
      comment: str(row.comment),
      createdAt: str(row.createdAt),
      listingId: str(row.listingId),
      listingTitle: firstStr(row.listingTitle) || "Bechedaw listing",
      listingImage: str(row.listingImage),
    }))
    .filter((row) => row.id.length > 0);

  return {
    stats: {
      totalOrders: wholeNonNegative(stats.totalOrders),
      paidOrders: wholeNonNegative(stats.paidOrders),
      totalSpent: nonNegative(stats.totalSpent),
      wishlistCount: wholeNonNegative(stats.wishlistCount),
      totalReviews: wholeNonNegative(stats.totalReviews),
    },
    monthly,
    orderStatus: normalizeStatusCounts(data.orderStatus),
    recentOrders,
    recentReviews,
  };
}

/* ------------------------------------------------------------------ */
/* Seller analytics                                                    */
/* ------------------------------------------------------------------ */

export interface SellerAnalyticsStats {
  totalListings: number;
  activeListings: number;
  pendingListings: number;
  soldListings: number;
  rejectedListings: number;
  totalOrders: number;
  paidOrders: number;
  totalRevenue: number;
  pendingShipments: number;
}

export interface SellerMonthlyPoint {
  month: string;
  label: string;
  orders: number;
  paidOrders: number;
  revenue: number;
}

export interface SellerRecentOrder {
  id: string;
  amount: number;
  status: OrderStatus;
  paymentStatus: OrderPaymentStatus;
  createdAt: string;
  listingId: string;
  listingTitle: string;
  listingImage: string;
  buyerName: string;
  buyerEmail: string;
}

export interface SellerAnalytics {
  stats: SellerAnalyticsStats;
  monthly: SellerMonthlyPoint[];
  monthlyRevenue: { month: string; label: string; revenue: number }[];
  listingStatus: StatusCount[];
  orderStatus: StatusCount[];
  popularCategories: CategoryListingCount[];
  recentOrders: SellerRecentOrder[];
}

export function normalizeSellerAnalytics(payload: unknown): SellerAnalytics {
  const data = unwrapPayload(payload);
  const stats = isRecord(data.stats) ? data.stats : {};
  const monthly: SellerMonthlyPoint[] = (Array.isArray(data.monthly) ? data.monthly : [])
    .filter(isRecord)
    .map((row) => ({
      month: str(row.month),
      label: str(row.label) || str(row.month),
      orders: wholeNonNegative(row.orders),
      paidOrders: wholeNonNegative(row.paidOrders),
      revenue: nonNegative(row.revenue),
    }));
  const monthlyRevenue = (Array.isArray(data.monthlyRevenue) ? data.monthlyRevenue : [])
    .filter(isRecord)
    .map((row) => ({
      month: str(row.month),
      label: str(row.label) || str(row.month),
      revenue: nonNegative(row.revenue),
    }));
  const recentOrders: SellerRecentOrder[] = (Array.isArray(data.recentOrders) ? data.recentOrders : [])
    .filter(isRecord)
    .map((row) => ({
      id: firstStr(row.id, row._id),
      amount: nonNegative(row.amount),
      status: asOrderStatus(row.status),
      paymentStatus: asPaymentStatus(row.paymentStatus),
      createdAt: str(row.createdAt),
      listingId: str(row.listingId),
      listingTitle: firstStr(row.listingTitle) || "Bechedaw order",
      listingImage: str(row.listingImage),
      buyerName: firstStr(row.buyerName) || "Bechedaw buyer",
      buyerEmail: str(row.buyerEmail),
    }))
    .filter((row) => row.id.length > 0);

  return {
    stats: {
      totalListings: wholeNonNegative(stats.totalListings),
      activeListings: wholeNonNegative(stats.activeListings),
      pendingListings: wholeNonNegative(stats.pendingListings),
      soldListings: wholeNonNegative(stats.soldListings),
      rejectedListings: wholeNonNegative(stats.rejectedListings),
      totalOrders: wholeNonNegative(stats.totalOrders),
      paidOrders: wholeNonNegative(stats.paidOrders),
      totalRevenue: nonNegative(stats.totalRevenue),
      pendingShipments: wholeNonNegative(stats.pendingShipments),
    },
    monthly,
    monthlyRevenue,
    listingStatus: normalizeStatusCounts(data.listingStatus),
    orderStatus: normalizeStatusCounts(data.orderStatus),
    popularCategories: normalizeCategoryCounts(data.popularCategories),
    recentOrders,
  };
}

/* ------------------------------------------------------------------ */
/* Admin analytics                                                     */
/* ------------------------------------------------------------------ */

export interface AdminAnalyticsStats {
  users: {
    total: number;
    buyers: number;
    sellers: number;
    admins: number;
    sellersPending: number;
    sellersApproved: number;
    sellersRejected: number;
    banned: number;
    suspended: number;
  };
  listings: {
    total: number;
    pending: number;
    approved: number;
    active: number;
    rejected: number;
    sold: number;
    removed: number;
    featured: number;
  };
  orders: {
    total: number;
    paidOrders: number;
    revenue: number;
    pending: number;
    confirmed: number;
    shipped: number;
    delivered: number;
    cancelled: number;
    refunded: number;
  };
  payments: { total: number; paidCount: number; paidVolume: number };
  pendingSellerApplications: number;
}

export interface AdminRecentOrder {
  id: string;
  amount: number;
  status: OrderStatus;
  paymentStatus: OrderPaymentStatus;
  createdAt: string;
  listingTitle: string;
  listingImage: string;
  buyerName: string;
  sellerName: string;
}

export interface AdminAnalytics {
  stats: AdminAnalyticsStats;
  monthlyListings: { month: string; label: string; count: number }[];
  monthlyOrders: SellerMonthlyPoint[];
  monthlyRevenue: { month: string; label: string; revenue: number }[];
  listingStatus: StatusCount[];
  orderStatus: StatusCount[];
  popularCategories: CategoryListingCount[];
  sellerApplications: {
    total: number;
    pending: number;
    approved: number;
    rejected: number;
    statuses: StatusCount[];
    monthly: {
      month: string;
      label: string;
      submitted: number;
      approved: number;
      rejected: number;
    }[];
  };
  topSellers: { sellerId: string; name: string; businessName: string; revenue: number; sales: number }[];
  paymentStatus: { status: string; count: number; volume: number }[];
  recentOrders: AdminRecentOrder[];
}

export function normalizeAdminAnalytics(payload: unknown): AdminAnalytics {
  const data = unwrapPayload(payload);
  const stats = isRecord(data.stats) ? data.stats : {};
  const users = isRecord(stats.users) ? stats.users : {};
  const listings = isRecord(stats.listings) ? stats.listings : {};
  const orders = isRecord(stats.orders) ? stats.orders : {};
  const payments = isRecord(stats.payments) ? stats.payments : {};
  const apps = isRecord(data.sellerApplications) ? data.sellerApplications : {};

  const monthlyOrders: SellerMonthlyPoint[] = (Array.isArray(data.monthlyOrders) ? data.monthlyOrders : [])
    .filter(isRecord)
    .map((row) => ({
      month: str(row.month),
      label: str(row.label) || str(row.month),
      orders: wholeNonNegative(row.orders),
      paidOrders: wholeNonNegative(row.paidOrders),
      revenue: nonNegative(row.revenue),
    }));
  const monthlyListings = (Array.isArray(data.monthlyListings) ? data.monthlyListings : [])
    .filter(isRecord)
    .map((row) => ({
      month: str(row.month),
      label: str(row.label) || str(row.month),
      count: wholeNonNegative(row.count),
    }));
  const monthlyRevenue = (Array.isArray(data.monthlyRevenue) ? data.monthlyRevenue : [])
    .filter(isRecord)
    .map((row) => ({
      month: str(row.month),
      label: str(row.label) || str(row.month),
      revenue: nonNegative(row.revenue),
    }));
  const sellerMonthly = (Array.isArray(apps.monthly) ? apps.monthly : [])
    .filter(isRecord)
    .map((row) => ({
      month: str(row.month),
      label: str(row.label) || str(row.month),
      submitted: wholeNonNegative(row.submitted),
      approved: wholeNonNegative(row.approved),
      rejected: wholeNonNegative(row.rejected),
    }));
  const topSellers = (Array.isArray(data.topSellers) ? data.topSellers : [])
    .filter(isRecord)
    .map((row) => ({
      sellerId: str(row.sellerId),
      name: firstStr(row.name) || "Bechedaw seller",
      businessName: str(row.businessName),
      revenue: nonNegative(row.revenue),
      sales: wholeNonNegative(row.sales),
    }));
  const paymentStatus = (Array.isArray(data.paymentStatus) ? data.paymentStatus : [])
    .filter(isRecord)
    .map((row) => ({
      status: str(row.status).toLowerCase(),
      count: wholeNonNegative(row.count),
      volume: nonNegative(row.volume),
    }))
    .filter((row) => row.status.length > 0);
  const recentOrders: AdminRecentOrder[] = (Array.isArray(data.recentOrders) ? data.recentOrders : [])
    .filter(isRecord)
    .map((row) => ({
      id: firstStr(row.id, row._id),
      amount: nonNegative(row.amount),
      status: asOrderStatus(row.status),
      paymentStatus: asPaymentStatus(row.paymentStatus),
      createdAt: str(row.createdAt),
      listingTitle: firstStr(row.listingTitle) || "Bechedaw order",
      listingImage: str(row.listingImage),
      buyerName: firstStr(row.buyerName) || "Bechedaw buyer",
      sellerName: firstStr(row.sellerName) || "Bechedaw seller",
    }))
    .filter((row) => row.id.length > 0);

  return {
    stats: {
      users: {
        total: wholeNonNegative(users.total),
        buyers: wholeNonNegative(users.buyers),
        sellers: wholeNonNegative(users.sellers),
        admins: wholeNonNegative(users.admins),
        sellersPending: wholeNonNegative(users.sellersPending),
        sellersApproved: wholeNonNegative(users.sellersApproved),
        sellersRejected: wholeNonNegative(users.sellersRejected),
        banned: wholeNonNegative(users.banned),
        suspended: wholeNonNegative(users.suspended),
      },
      listings: {
        total: wholeNonNegative(listings.total),
        pending: wholeNonNegative(listings.pending),
        approved: wholeNonNegative(listings.approved),
        active: wholeNonNegative(listings.active),
        rejected: wholeNonNegative(listings.rejected),
        sold: wholeNonNegative(listings.sold),
        removed: wholeNonNegative(listings.removed),
        featured: wholeNonNegative(listings.featured),
      },
      orders: {
        total: wholeNonNegative(orders.total),
        paidOrders: wholeNonNegative(orders.paidOrders),
        revenue: nonNegative(orders.revenue),
        pending: wholeNonNegative(orders.pending),
        confirmed: wholeNonNegative(orders.confirmed),
        shipped: wholeNonNegative(orders.shipped),
        delivered: wholeNonNegative(orders.delivered),
        cancelled: wholeNonNegative(orders.cancelled),
        refunded: wholeNonNegative(orders.refunded),
      },
      payments: {
        total: wholeNonNegative(payments.total),
        paidCount: wholeNonNegative(payments.paidCount),
        paidVolume: nonNegative(payments.paidVolume),
      },
      pendingSellerApplications: wholeNonNegative(stats.pendingSellerApplications),
    },
    monthlyListings,
    monthlyOrders,
    monthlyRevenue,
    listingStatus: normalizeStatusCounts(data.listingStatus),
    orderStatus: normalizeStatusCounts(data.orderStatus),
    popularCategories: normalizeCategoryCounts(data.popularCategories),
    sellerApplications: {
      total: wholeNonNegative(apps.total),
      pending: wholeNonNegative(apps.pending),
      approved: wholeNonNegative(apps.approved),
      rejected: wholeNonNegative(apps.rejected),
      statuses: normalizeStatusCounts(apps.statuses),
      monthly: sellerMonthly,
    },
    topSellers,
    paymentStatus,
    recentOrders,
  };
}

/* ------------------------------------------------------------------ */
/* Wishlist                                                            */
/* ------------------------------------------------------------------ */

export interface WishlistResult {
  items: MarketplaceListing[];
  ids: string[];
  count: number;
}

export function normalizeWishlistPayload(payload: unknown): WishlistResult {
  const data = unwrapPayload(payload);
  const items = (Array.isArray(data.items) ? data.items : [])
    .map(normalizeListing)
    .filter((item): item is MarketplaceListing => item !== null);
  const rawIds = Array.isArray(data.ids) ? data.ids.filter((id): id is string => typeof id === "string") : [];
  const ids = rawIds.length > 0 ? rawIds : items.map((item) => item.id);
  return { items, ids, count: ids.length };
}

export interface WishlistToggleResult {
  ids: string[];
  count: number;
}

export function normalizeWishlistToggle(payload: unknown): WishlistToggleResult {
  const data = unwrapPayload(payload);
  const ids = Array.isArray(data.ids)
    ? data.ids.filter((id): id is string => typeof id === "string")
    : [];
  return { ids, count: wholeNonNegative(data.count ?? ids.length) };
}

/* ------------------------------------------------------------------ */
/* Payment history (buyer + seller)                                    */
/* ------------------------------------------------------------------ */

export interface PaymentHistoryItem {
  id: string;
  transactionId: string;
  amount: number;
  method: string;
  status: string;
  createdAt: string;
  orderId: string;
  orderStatus: string;
  orderPaymentStatus: string;
  shippingAddress: string;
  listingTitle: string;
  listingImage: string;
  sellerName: string;
  sellerBusinessName: string;
  sellerEmail: string;
  buyerName: string;
  buyerEmail: string;
}

export interface PaymentHistoryResult {
  payments: PaymentHistoryItem[];
  summary: {
    totalTransactions: number;
    totalPaid: number;
    paidCount: number;
    refundedAmount: number;
  };
  pagination: Pagination;
}

export function normalizePaymentHistory(payload: unknown, fallbackLimit = 8): PaymentHistoryResult {
  const data = unwrapPayload(payload);
  const payments: PaymentHistoryItem[] = (Array.isArray(data.payments) ? data.payments : [])
    .filter(isRecord)
    .map((row) => ({
      id: firstStr(row.id, row._id, row.transactionId),
      transactionId: str(row.transactionId),
      amount: nonNegative(row.amount),
      method: firstStr(row.method) || "card",
      status: str(row.status).toLowerCase() || "pending",
      createdAt: str(row.createdAt),
      orderId: str(row.orderId),
      orderStatus: str(row.orderStatus).toLowerCase(),
      orderPaymentStatus: str(row.orderPaymentStatus).toLowerCase(),
      shippingAddress: str(row.shippingAddress),
      listingTitle: firstStr(row.listingTitle) || "Bechedaw order",
      listingImage: str(row.listingImage),
      sellerName: firstStr(row.sellerName) || "Bechedaw seller",
      sellerBusinessName: str(row.sellerBusinessName),
      sellerEmail: str(row.sellerEmail),
      buyerName: firstStr(row.buyerName) || "Bechedaw buyer",
      buyerEmail: str(row.buyerEmail),
    }))
    .filter((row) => row.id.length > 0);
  const summary = isRecord(data.summary) ? data.summary : {};
  return {
    payments,
    summary: {
      totalTransactions: wholeNonNegative(summary.totalTransactions),
      totalPaid: nonNegative(summary.totalPaid),
      paidCount: wholeNonNegative(summary.paidCount),
      refundedAmount: nonNegative(summary.refundedAmount),
    },
    pagination: normalizePagination(data.pagination, {
      page: 1,
      limit: fallbackLimit,
      count: payments.length,
    }),
  };
}

/* ------------------------------------------------------------------ */
/* Notifications                                                       */
/* ------------------------------------------------------------------ */

export interface NotificationItem {
  id: string;
  type: string;
  title: string;
  message: string;
  link: string;
  read: boolean;
  createdAt: string;
}

export interface NotificationsResult {
  notifications: NotificationItem[];
  unreadCount: number;
  pagination: Pagination;
}

export function normalizeNotification(raw: unknown): NotificationItem | null {
  if (!isRecord(raw)) return null;
  const id = firstStr(raw.id, raw._id);
  if (!id) return null;
  return {
    id,
    type: str(raw.type),
    title: str(raw.title),
    message: str(raw.message),
    link: str(raw.link),
    read: raw.read === true,
    createdAt: str(raw.createdAt),
  };
}

export function normalizeNotificationsPayload(payload: unknown): NotificationsResult {
  const data = unwrapPayload(payload);
  const notifications = (Array.isArray(data.notifications) ? data.notifications : [])
    .map(normalizeNotification)
    .filter((item): item is NotificationItem => item !== null);
  return {
    notifications,
    unreadCount: wholeNonNegative(data.unreadCount),
    pagination: normalizePagination(data.pagination, {
      page: 1,
      limit: 10,
      count: notifications.length,
    }),
  };
}

/* ------------------------------------------------------------------ */
/* Admin users                                                         */
/* ------------------------------------------------------------------ */

export type AdminUserRole = "user" | "seller" | "admin";

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  profileImage: string;
  role: AdminUserRole;
  sellerStatus: ApplicationStatus | null;
  businessName: string;
  businessDescription: string;
  isBanned: boolean;
  isSuspended: boolean;
  createdAt: string;
  updatedAt: string;
  ordersCount: number;
  totalSpent: number;
  listingsCount: number;
}

export function normalizeAdminUser(raw: unknown): AdminUser | null {
  if (!isRecord(raw)) return null;
  const id = firstStr(raw.id, raw._id);
  if (!id) return null;
  const roleRaw = str(raw.role).toLowerCase();
  const role: AdminUserRole =
    roleRaw === "admin" || roleRaw === "seller" ? roleRaw : "user";
  const sellerStatusRaw = str(raw.sellerStatus);
  return {
    id,
    name: firstStr(raw.name) || "Bechedaw member",
    email: str(raw.email),
    phone: str(raw.phone),
    address: str(raw.address),
    profileImage: firstStr(raw.profileImage, raw.image),
    role,
    sellerStatus:
      sellerStatusRaw === "approved" || sellerStatusRaw === "rejected" || sellerStatusRaw === "pending"
        ? sellerStatusRaw
        : null,
    businessName: str(raw.businessName),
    businessDescription: str(raw.businessDescription),
    isBanned: raw.isBanned === true,
    isSuspended: raw.isSuspended === true,
    createdAt: str(raw.createdAt),
    updatedAt: str(raw.updatedAt),
    ordersCount: wholeNonNegative(raw.ordersCount),
    totalSpent: nonNegative(raw.totalSpent),
    listingsCount: wholeNonNegative(raw.listingsCount),
  };
}

export interface AdminUsersResult {
  users: AdminUser[];
  counts: {
    total: number;
    buyers: number;
    sellers: number;
    admins: number;
    banned: number;
    suspended: number;
  };
  pagination: Pagination;
}

export type AdminUserRoleFilter = "all" | AdminUserRole;

export function normalizeAdminUsersPayload(payload: unknown): AdminUsersResult {
  const data = unwrapPayload(payload);
  const users = (Array.isArray(data.users) ? data.users : [])
    .map(normalizeAdminUser)
    .filter((item): item is AdminUser => item !== null);
  const counts = isRecord(data.counts) ? data.counts : {};
  return {
    users,
    counts: {
      total: wholeNonNegative(counts.total),
      buyers: wholeNonNegative(counts.buyers),
      sellers: wholeNonNegative(counts.sellers),
      admins: wholeNonNegative(counts.admins),
      banned: wholeNonNegative(counts.banned),
      suspended: wholeNonNegative(counts.suspended),
    },
    pagination: normalizePagination(data.pagination, {
      page: 1,
      limit: 8,
      count: users.length,
    }),
  };
}

export interface AdminUserDetail {
  user: AdminUser;
  orders: MarketplaceOrder[];
}

export function normalizeAdminUserDetailPayload(payload: unknown): AdminUserDetail | null {
  const data = unwrapPayload(payload);
  const user = normalizeAdminUser(data.user);
  if (!user) return null;
  const orders = (Array.isArray(data.orders) ? data.orders : [])
    .map(normalizeOrder)
    .filter((item): item is MarketplaceOrder => item !== null);
  return { user, orders };
}

export function normalizeAdminUserPayload(payload: unknown): AdminUser | null {
  const data = unwrapPayload(payload);
  return normalizeAdminUser(data.user ?? data);
}

/* ------------------------------------------------------------------ */
/* Admin categories                                                    */
/* ------------------------------------------------------------------ */

export interface AdminCategory extends MarketplaceCategory {
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export function normalizeAdminCategory(raw: unknown): AdminCategory | null {
  if (!isRecord(raw)) return null;
  const id = firstStr(raw.id, raw._id);
  const name = str(raw.name);
  if (!id || !name) return null;
  return {
    id,
    name,
    slug: firstStr(raw.slug) || id,
    description: str(raw.description),
    image: str(raw.image),
    listingCount: wholeNonNegative(raw.listingCount),
    isActive: raw.isActive !== false,
    createdAt: str(raw.createdAt),
    updatedAt: str(raw.updatedAt),
  };
}

export function normalizeAdminCategoriesPayload(payload: unknown): AdminCategory[] {
  const data = unwrapPayload(payload);
  return (Array.isArray(data.categories) ? data.categories : [])
    .map(normalizeAdminCategory)
    .filter((item): item is AdminCategory => item !== null);
}

export function normalizeAdminCategoryPayload(payload: unknown): AdminCategory | null {
  const data = unwrapPayload(payload);
  return normalizeAdminCategory(data.category ?? data);
}

/* ------------------------------------------------------------------ */
/* Admin transactions                                                  */
/* ------------------------------------------------------------------ */

export interface AdminTransactionParty {
  id: string;
  name: string;
  email: string;
  businessName: string;
}

export interface AdminTransaction {
  id: string;
  transactionId: string;
  orderId: string;
  amount: number;
  method: string;
  status: string;
  createdAt: string;
  orderStatus: string;
  listingTitle: string;
  buyer: AdminTransactionParty;
  seller: AdminTransactionParty;
}

export interface AdminTransactionsResult {
  transactions: AdminTransaction[];
  summary: {
    totalTransactions: number;
    totalVolume: number;
    paidVolume: number;
    refundedVolume: number;
    paidCount: number;
    refundedCount: number;
  };
  statusCounts: StatusCount[];
  pagination: Pagination;
}

function normalizeTransactionParty(raw: unknown): AdminTransactionParty {
  const item = isRecord(raw) ? raw : {};
  return {
    id: str(item.id),
    name: str(item.name),
    email: str(item.email),
    businessName: str(item.businessName),
  };
}

export function normalizeAdminTransactionsPayload(payload: unknown): AdminTransactionsResult {
  const data = unwrapPayload(payload);
  const transactions: AdminTransaction[] = (Array.isArray(data.transactions) ? data.transactions : [])
    .filter(isRecord)
    .map((row) => ({
      id: firstStr(row.id, row._id),
      transactionId: str(row.transactionId),
      orderId: str(row.orderId),
      amount: nonNegative(row.amount),
      method: firstStr(row.method) || "card",
      status: str(row.status).toLowerCase() || "pending",
      createdAt: str(row.createdAt),
      orderStatus: str(row.orderStatus).toLowerCase(),
      listingTitle: firstStr(row.listingTitle) || "Bechedaw order",
      buyer: normalizeTransactionParty(row.buyer),
      seller: normalizeTransactionParty(row.seller),
    }))
    .filter((row) => row.id.length > 0);
  const summary = isRecord(data.summary) ? data.summary : {};
  return {
    transactions,
    summary: {
      totalTransactions: wholeNonNegative(summary.totalTransactions),
      totalVolume: nonNegative(summary.totalVolume),
      paidVolume: nonNegative(summary.paidVolume),
      refundedVolume: nonNegative(summary.refundedVolume),
      paidCount: wholeNonNegative(summary.paidCount),
      refundedCount: wholeNonNegative(summary.refundedCount),
    },
    statusCounts: normalizeStatusCounts(data.statusCounts),
    pagination: normalizePagination(data.pagination, {
      page: 1,
      limit: 10,
      count: transactions.length,
    }),
  };
}

/* ------------------------------------------------------------------ */
/* Admin seller detail                                                 */
/* ------------------------------------------------------------------ */

export interface AdminSellerDetail {
  seller: AdminSeller;
  listings: ManagedListing[];
  sales: MarketplaceOrder[];
  stats: {
    listings: number;
    liveListings: number;
    soldListings: number;
    orders: number;
    paidOrders: number;
    revenue: number;
  };
}

export function normalizeAdminSellerPayload(payload: unknown): AdminSeller | null {
  const data = unwrapPayload(payload);
  return normalizeAdminSeller(data.seller ?? data);
}

/* ------------------------------------------------------------------ */
/* Admin reviews                                                       */
/* ------------------------------------------------------------------ */

export interface AdminReview {
  id: string;
  orderId: string;
  rating: number;
  comment: string;
  createdAt: string;
  reviewer: { id: string; name: string; email: string; image: string };
  listing: { id: string; title: string; image: string; status: string };
}

export interface AdminReviewsResult {
  reviews: AdminReview[];
  pagination: Pagination;
}

function clampRating(value: unknown): number {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 0;
  return Math.min(5, Math.max(0, Math.round(numeric)));
}

export function normalizeAdminReviewsPayload(payload: unknown): AdminReviewsResult {
  const data = unwrapPayload(payload);
  const reviews: AdminReview[] = (Array.isArray(data.reviews) ? data.reviews : [])
    .filter(isRecord)
    .map((row) => {
      const reviewer = isRecord(row.reviewer) ? row.reviewer : {};
      const listing = isRecord(row.listing) ? row.listing : {};
      return {
        id: firstStr(row.id, row._id),
        orderId: str(row.orderId),
        rating: clampRating(row.rating),
        comment: str(row.comment),
        createdAt: str(row.createdAt),
        reviewer: {
          id: str(reviewer.id),
          name: firstStr(reviewer.name) || "Bechedaw buyer",
          email: str(reviewer.email),
          image: str(reviewer.image),
        },
        listing: {
          id: str(listing.id),
          title: firstStr(listing.title) || "Listing removed",
          image: str(listing.image),
          status: str(listing.status).toLowerCase() || "removed",
        },
      };
    })
    .filter((row) => row.id.length > 0);
  return {
    reviews,
    pagination: normalizePagination(data.pagination, {
      page: 1,
      limit: 10,
      count: reviews.length,
    }),
  };
}

export function normalizeAdminSellerDetailPayload(payload: unknown): AdminSellerDetail | null {
  const data = unwrapPayload(payload);
  const seller = normalizeAdminSeller(data.seller);
  if (!seller) return null;
  const listings = (Array.isArray(data.listings) ? data.listings : [])
    .map(normalizeManagedListing)
    .filter((item): item is ManagedListing => item !== null);
  const sales = (Array.isArray(data.sales) ? data.sales : [])
    .map(normalizeOrder)
    .filter((item): item is MarketplaceOrder => item !== null);
  const stats = isRecord(data.stats) ? data.stats : {};
  return {
    seller,
    listings,
    sales,
    stats: {
      listings: wholeNonNegative(stats.listings),
      liveListings: wholeNonNegative(stats.liveListings),
      soldListings: wholeNonNegative(stats.soldListings),
      orders: wholeNonNegative(stats.orders),
      paidOrders: wholeNonNegative(stats.paidOrders),
      revenue: nonNegative(stats.revenue),
    },
  };
}
