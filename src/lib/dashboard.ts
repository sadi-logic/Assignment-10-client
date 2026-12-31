import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ObjectId } from "mongodb";
import { auth } from "./auth";
import { connectToDatabase, db } from "./mongodb";

export type DashboardRole = "admin" | "seller" | "user";
export type SellerStatusValue = "pending" | "approved" | "rejected";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: DashboardRole;
  sellerStatus: SellerStatusValue | null;
  businessName: string;
  businessDescription: string;
  phone: string;
  address: string;
  profileImage: string;
  createdAt: string | null;
}

export interface SellerApplicationView {
  id: string;
  businessName: string;
  businessDescription: string;
  /** Masked label ("Uploaded document") for private uploads, or legacy text. */
  nidOrDocument: string;
  /** True when the application stores a private document reference (`db:doc:` or old `cld:doc:`). */
  documentUploaded: boolean;
  /** True when the stored reference points at the retired Cloudinary storage. */
  documentLegacy: boolean;
  status: SellerStatusValue;
  rejectionReason: string;
  reviewedAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function asRole(value: unknown): DashboardRole {
  return value === "admin" || value === "seller" ? value : "user";
}

function asSellerStatus(value: unknown): SellerStatusValue | null {
  return value === "pending" || value === "approved" || value === "rejected"
    ? value
    : null;
}

function toIso(value: unknown): string | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/** Where each role's dashboard lives. */
export function dashboardHome(role?: string | null): string {
  if (role === "admin") return "/dashboard/admin";
  if (role === "seller") return "/dashboard/seller";
  return "/dashboard/user";
}

/** Current BetterAuth session user (server-side), or `null` when signed out. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const requestHeaders = await headers();
  const sessionCookiePresent = (requestHeaders.get("cookie") ?? "")
    .split(";")
    .some((cookie) => {
      const name = cookie.slice(0, cookie.indexOf("=")).trim();
      return (
        name === "__Secure-better-auth.session_token" ||
        name === "better-auth.session_token"
      );
    });

  let session: Awaited<ReturnType<typeof auth.api.getSession>>;
  try {
    await connectToDatabase();
    session = await auth.api.getSession({ headers: requestHeaders });
  } catch (error) {
    console.error("[auth] session validation failed", {
      sessionCookiePresent,
      errorName: error instanceof Error ? error.name : "UnknownError",
      errorCode:
        error &&
        typeof error === "object" &&
        "code" in error &&
        typeof error.code === "string"
          ? error.code
          : undefined,
    });
    throw new Error("Unable to validate the current session.");
  }

  if (!session?.user) {
    if (sessionCookiePresent) {
      console.warn("[auth] session cookie received but no valid session was found");
    }
    return null;
  }

  const raw = session.user as unknown as Record<string, unknown>;
  return {
    id: String(raw.id ?? ""),
    name: asString(raw.name),
    email: asString(raw.email),
    image: asString(raw.image) || null,
    role: asRole(raw.role),
    sellerStatus: asSellerStatus(raw.sellerStatus),
    businessName: asString(raw.businessName),
    businessDescription: asString(raw.businessDescription),
    phone: asString(raw.phone),
    address: asString(raw.address),
    profileImage: asString(raw.profileImage),
    createdAt: toIso(raw.createdAt),
  };
}

/** Sends guests to `/login?next=…` and returns the signed-in user otherwise. */
export async function requireUser(next: string): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

/**
 * Requires a specific dashboard role. Guests are sent to log in; signed-in
 * users with a different role land on `/unauthorized`, which explains the
 * restriction and links back to their own dashboard.
 */
export async function requireRole(
  role: DashboardRole,
  next: string
): Promise<SessionUser> {
  const user = await requireUser(next);
  if (user.role !== role) redirect("/unauthorized");
  return user;
}

/**
 * Reads the caller's latest seller application straight from MongoDB (the
 * collection is owned by the Express API's Mongoose model, so we read it
 * defensively without a schema).
 */
export async function getMyApplicationForUser(
  userId: string
): Promise<SellerApplicationView | null> {
  if (!ObjectId.isValid(userId)) return null;
  try {
    await connectToDatabase();
    const doc = await db
      .collection("sellerApplications")
      .find({ userId: new ObjectId(userId) })
      .sort({ updatedAt: -1 })
      .limit(1)
      .next();
    if (!doc) return null;
    const storedDocument = asString(doc.nidOrDocument);
    // Current uploads live in MongoDB (`db:doc:<id>`); `cld:doc:` only marks
    // references from the retired Cloudinary storage so the UI can explain
    // that they need to be uploaded again.
    const documentLegacy = storedDocument.startsWith("cld:doc:");
    const documentUploaded =
      storedDocument.startsWith("db:doc:") || documentLegacy;
    return {
      id: String(doc._id),
      businessName: asString(doc.businessName),
      businessDescription: asString(doc.businessDescription),
      // Never pass the private document reference to the client component.
      nidOrDocument: documentUploaded ? "Uploaded document" : storedDocument,
      documentUploaded,
      documentLegacy,
      status: asSellerStatus(doc.status) ?? "pending",
      rejectionReason: asString(doc.rejectionReason),
      reviewedAt: toIso(doc.reviewedAt),
      createdAt: toIso(doc.createdAt),
      updatedAt: toIso(doc.updatedAt),
    };
  } catch {
    return null;
  }
}
