"use client";

import { useSyncExternalStore } from "react";
import {
  authFetch,
  describeApiError,
  normalizeWishlistPayload,
  normalizeWishlistToggle,
} from "./dashboard-api";

interface WishlistSnapshot {
  ids: string[];
  ready: boolean;
}

const EMPTY_SNAPSHOT: WishlistSnapshot = { ids: [], ready: false };

let ids: string[] = [];
let status: "idle" | "loading" | "ready" = "idle";
let inFlight: Promise<void> | null = null;
let snapshot: WishlistSnapshot = EMPTY_SNAPSHOT;
const listeners = new Set<() => void>();

function emit() {
  snapshot = { ids: [...ids], ready: status === "ready" };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return snapshot;
}

function getServerSnapshot() {
  return EMPTY_SNAPSHOT;
}

/**
 * Loads the signed-in member's saved listing ids once. Guests get an empty,
 * "ready" list so heart buttons do not keep retrying after a 401.
 */
export function ensureWishlist(): Promise<void> {
  if (status === "ready") return Promise.resolve();
  if (inFlight) return inFlight;

  status = "loading";
  inFlight = (async () => {
    const result = await authFetch("/wishlist", { method: "GET" });
    if (result.ok) {
      const parsed = normalizeWishlistPayload(result.data);
      ids = parsed.ids;
    }
    status = "ready";
    inFlight = null;
    emit();
  })();
  return inFlight;
}

export async function refreshWishlist(): Promise<{
  ok: boolean;
  message: string;
  items: ReturnType<typeof normalizeWishlistPayload>["items"];
}> {
  const result = await authFetch("/wishlist", { method: "GET" });
  if (!result.ok) {
    return {
      ok: false,
      message: describeApiError(result, "We couldn't load your wishlist."),
      items: [],
    };
  }
  const parsed = normalizeWishlistPayload(result.data);
  ids = parsed.ids;
  status = "ready";
  emit();
  return { ok: true, message: "", items: parsed.items };
}

export interface WishlistToggleOutcome {
  ok: boolean;
  saved: boolean;
  message: string;
  status: number;
}

/** Optimistically toggles a listing, then persists the change through the API. */
export async function toggleWishlist(listingId: string): Promise<WishlistToggleOutcome> {
  if (!listingId) {
    return { ok: false, saved: false, message: "Listing unavailable.", status: 400 };
  }
  const wasSaved = ids.includes(listingId);
  const nextSaved = !wasSaved;

  ids = nextSaved ? [...ids, listingId] : ids.filter((id) => id !== listingId);
  emit();

  const result = await authFetch(
    `/wishlist/${encodeURIComponent(listingId)}`,
    { method: nextSaved ? "POST" : "DELETE" }
  );

  if (!result.ok) {
    ids = wasSaved ? [...ids, listingId] : ids.filter((id) => id !== listingId);
    emit();
    return {
      ok: false,
      saved: wasSaved,
      message: describeApiError(result, "We couldn't update your wishlist."),
      status: result.status,
    };
  }

  const parsed = normalizeWishlistToggle(result.data);
  ids = parsed.ids;
  status = "ready";
  emit();
  return {
    ok: true,
    saved: nextSaved,
    message: nextSaved ? "Saved to your wishlist." : "Removed from your wishlist.",
    status: result.status,
  };
}

/** Clears cached ids when a member signs out or switches accounts. */
export function resetWishlist() {
  ids = [];
  status = "idle";
  inFlight = null;
  emit();
}

export function useWishlist() {
  const current = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const idSet = new Set(current.ids);
  return {
    ids: current.ids,
    ready: current.ready,
    count: current.ids.length,
    isSaved: (listingId: string) => idSet.has(listingId),
    toggle: toggleWishlist,
  };
}
