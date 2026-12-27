/**
 * Client-safe API helpers + types for seller and admin dashboards.
 * Every authenticated call goes through `authFetch`, which attaches the
 * short-lived BetterAuth JWT as `Authorization: Bearer <token>`.
 */
import { API_URL, normalizeCategoriesPayload, normalizePagination, type MarketplaceCategory, type Pagination } from "./api";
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
  if (init.body !== undefined && !headers.has("Content-Type")) {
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
export type AdminListingStatusFilter = "all" | "pending" | "approved" | "rejected";

/** Normalise the `?status=` query value the admin landed on. */
export function parseAdminListingStatus(value: unknown): AdminListingStatusFilter {
  return value === "pending" || value === "approved" || value === "rejected" ? value : "all";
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
