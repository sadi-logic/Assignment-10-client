"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  Bell,
  Check,
  CheckCheck,
  ChevronDown,
  Inbox,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  authFetch,
  describeApiError,
  normalizeNotificationsPayload,
  type NotificationItem,
  type NotificationsResult,
} from "@/lib/dashboard-api";
import { dropdownVariants } from "@/lib/motion";
import { cn } from "@/lib/utils";

interface NotificationsBellProps {
  /** Identifies the signed-in member so the bell resets when the session changes. */
  userKey: string;
  variant?: "desktop" | "inline";
  /** Called after a notification link is followed (used to close the mobile menu). */
  onNavigate?: () => void;
}

interface BellState {
  key: string;
  data: NotificationsResult | null;
  error: string | null;
}

const PANEL_LIMIT = 8;

/** Only internal marketplace links are turned into anchors. */
function safeInternalLink(link: string): string {
  return link.startsWith("/") && !link.startsWith("//") ? link : "";
}

/** Short relative timestamp; falls back to a readable date for older items. */
function formatWhen(iso: string): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const diffMs = Date.now() - date.getTime();
  if (diffMs < 60_000) return "Just now";
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function NotificationBody({ item }: { item: NotificationItem }) {
  return (
    <>
      <span
        className={cn(
          "block break-words text-[13px] leading-snug",
          item.read ? "font-medium text-brand-plum/80" : "font-semibold text-brand-plum"
        )}
      >
        {item.title || "Notification"}
      </span>
      {item.message ? (
        <span className="mt-0.5 block break-words text-xs leading-relaxed text-brand-muted">
          {item.message}
        </span>
      ) : null}
      {item.createdAt ? (
        <span className="mt-1 block font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-brand-muted/80">
          {formatWhen(item.createdAt)}
        </span>
      ) : null}
    </>
  );
}

/**
 * Header notifications bell. Shows the signed-in member's latest
 * notifications with an unread badge, optimistic mark-as-read actions and a
 * mark-all-read shortcut. Rendered as a dropdown on desktop and an inline
 * expandable panel inside the mobile menu.
 */
export function NotificationsBell({
  userKey,
  variant = "desktop",
  onNavigate,
}: NotificationsBellProps) {
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);

  const [open, setOpen] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);
  const [result, setResult] = useState<BellState | null>(null);
  const [markingAll, setMarkingAll] = useState(false);
  const [markingId, setMarkingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Reset local state when a different member signs in (no effect needed).
  const [owner, setOwner] = useState(userKey);
  if (owner !== userKey) {
    setOwner(userKey);
    setOpen(false);
    setReloadToken(0);
    setResult(null);
    setMarkingAll(false);
    setMarkingId(null);
    setActionError(null);
  }

  const requestKey = `${userKey}#${reloadToken}`;

  useEffect(() => {
    if (!userKey) return;
    let cancelled = false;
    authFetch<unknown>(`/notifications?limit=${PANEL_LIMIT}`).then((res) => {
      if (cancelled) return;
      if (!res.ok) {
        setResult((current) => ({
          key: requestKey,
          data: current?.data ?? null,
          error:
            res.status === 401
              ? "Your session has expired. Log in again to see notifications."
              : describeApiError(res, "We couldn't load your notifications right now."),
        }));
        return;
      }
      setResult({
        key: requestKey,
        data: normalizeNotificationsPayload(res.data),
        error: null,
      });
    });
    return () => {
      cancelled = true;
    };
  }, [requestKey, userKey]);

  // Close the desktop dropdown on outside click or Escape.
  useEffect(() => {
    if (!open || variant !== "desktop") return;
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, variant]);

  const data = result?.data ?? null;
  const error = result?.key === requestKey ? result.error : null;
  const loading = result === null || (result.key !== requestKey && result.data === null);
  const refreshing = result !== null && result.key !== requestKey && result.data !== null;
  const unreadCount = data?.unreadCount ?? 0;
  const bannerError = actionError ?? (error && data ? error : null);

  const togglePanel = () => {
    setActionError(null);
    if (!open) setReloadToken((token) => token + 1);
    setOpen(!open);
  };

  const closePanel = () => {
    setOpen(false);
    onNavigate?.();
  };

  const retry = () => {
    setActionError(null);
    setReloadToken((token) => token + 1);
  };

  const markRead = useCallback(
    async (item: NotificationItem) => {
      if (item.read || markingId === item.id) return;
      setMarkingId(item.id);
      setActionError(null);
      setResult((current) => {
        if (!current?.data) return current;
        return {
          ...current,
          data: {
            ...current.data,
            unreadCount: Math.max(0, current.data.unreadCount - 1),
            notifications: current.data.notifications.map((entry) =>
              entry.id === item.id ? { ...entry, read: true } : entry
            ),
          },
        };
      });

      const res = await authFetch<{ unreadCount?: number }>(`/notifications/${item.id}/read`, {
        method: "PATCH",
      });
      setMarkingId(null);

      if (!res.ok) {
        setActionError(describeApiError(res, "We couldn't mark that notification as read."));
        setReloadToken((token) => token + 1);
        return;
      }

      const nextUnread = Number(res.data?.unreadCount);
      if (Number.isFinite(nextUnread)) {
        setResult((current) => {
          if (!current?.data) return current;
          return {
            ...current,
            data: { ...current.data, unreadCount: Math.max(0, nextUnread) },
          };
        });
      }
    },
    [markingId]
  );

  const markAllRead = async () => {
    if (markingAll || unreadCount === 0) return;
    setMarkingAll(true);
    setActionError(null);
    const res = await authFetch<{ modified?: number; unreadCount?: number }>(
      "/notifications/read-all",
      { method: "POST" }
    );
    setMarkingAll(false);

    if (!res.ok) {
      setActionError(describeApiError(res, "We couldn't mark your notifications as read."));
      return;
    }

    setResult((current) => {
      if (!current?.data) return current;
      return {
        ...current,
        data: {
          ...current.data,
          unreadCount: 0,
          notifications: current.data.notifications.map((entry) => ({
            ...entry,
            read: true,
          })),
        },
      };
    });
  };

  if (!userKey) return null;

  const panel = (
    <>
      <div className="flex items-center justify-between gap-2 border-b border-brand-border px-3 py-2.5">
        <p className="flex items-center gap-2 text-sm font-semibold text-brand-plum">
          Notifications
          {unreadCount > 0 ? (
            <span className="rounded-full bg-brand-plum px-2 py-0.5 font-mono text-[10px] font-bold leading-none text-brand-lime">
              {unreadCount > 99 ? "99+" : `${unreadCount} new`}
            </span>
          ) : null}
        </p>
        <button
          type="button"
          onClick={() => void markAllRead()}
          disabled={markingAll || unreadCount === 0}
          className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[11px] font-semibold text-brand-violet transition-colors hover:bg-brand-cream hover:text-brand-plum focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet disabled:cursor-default disabled:opacity-45"
        >
          {markingAll ? (
            <LoaderCircle className="size-3.5 animate-spin" aria-hidden />
          ) : (
            <CheckCheck className="size-3.5" aria-hidden />
          )}
          Mark all read
        </button>
      </div>

      {bannerError ? (
        <p
          role="alert"
          className="mx-3 mt-2.5 rounded-xl border border-[#fecdca] bg-[#fef3f2]/70 px-3 py-2 text-xs font-medium leading-relaxed text-[#b42318]"
        >
          {bannerError}
        </p>
      ) : null}

      {loading ? (
        <div aria-label="Loading notifications" className="space-y-2 p-3">
          {[0, 1, 2].map((item) => (
            <div key={item} className="h-[62px] animate-pulse rounded-xl bg-brand-cream" />
          ))}
        </div>
      ) : error && !data ? (
        <div className="flex flex-col items-center gap-2.5 px-4 py-7 text-center">
          <p className="text-xs leading-relaxed text-brand-muted">{error}</p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={retry}
            className="h-8 rounded-full border-brand-border bg-brand-surface px-3 text-xs font-semibold text-brand-plum hover:bg-brand-cream hover:text-brand-plum"
          >
            <RefreshCw className="size-3.5" aria-hidden />
            Try again
          </Button>
        </div>
      ) : !data || data.notifications.length === 0 ? (
        <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
          <span
            className="grid size-10 place-items-center rounded-full bg-brand-cream text-brand-violet"
            aria-hidden
          >
            <Inbox className="size-4" />
          </span>
          <p className="text-[13px] font-semibold text-brand-plum">You&apos;re all caught up</p>
          <p className="max-w-[16rem] text-xs leading-relaxed text-brand-muted">
            Order updates, payment receipts, listing reviews and seller decisions will show up
            here.
          </p>
        </div>
      ) : (
        <>
          <ul
            aria-label="Notifications"
            className="max-h-[22rem] space-y-0.5 overflow-y-auto p-1.5"
          >
            {data.notifications.map((item) => {
              const href = safeInternalLink(item.link);
              const rowBusy = markingId === item.id;
              const body = <NotificationBody item={item} />;
              return (
                <li
                  key={item.id}
                  className={cn(
                    "flex items-start gap-2 rounded-xl px-2.5 py-2.5 transition-colors",
                    item.read ? "hover:bg-brand-cream/70" : "bg-brand-lime/20 hover:bg-brand-lime/30"
                  )}
                >
                  <span
                    className={cn(
                      "mt-1.5 size-2 shrink-0 rounded-full",
                      item.read ? "bg-brand-border" : "bg-brand-violet"
                    )}
                    aria-hidden
                  />
                  <div className="min-w-0 flex-1">
                    {href ? (
                      <Link
                        href={href}
                        onClick={() => {
                          void markRead(item);
                          closePanel();
                        }}
                        className="block rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
                      >
                        {body}
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void markRead(item)}
                        disabled={item.read || rowBusy}
                        className="block w-full rounded-lg text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet disabled:cursor-default"
                      >
                        {body}
                      </button>
                    )}
                  </div>
                  {!item.read && href ? (
                    <button
                      type="button"
                      onClick={() => void markRead(item)}
                      disabled={markingId !== null}
                      aria-label={`Mark ${item.title || "notification"} as read`}
                      title="Mark as read"
                      className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full text-brand-muted transition-colors hover:bg-brand-surface hover:text-brand-plum focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet disabled:opacity-50"
                    >
                      {rowBusy ? (
                        <LoaderCircle className="size-3.5 animate-spin" aria-hidden />
                      ) : (
                        <Check className="size-3.5" aria-hidden />
                      )}
                    </button>
                  ) : null}
                </li>
              );
            })}
          </ul>

          {data.pagination.total > data.notifications.length || refreshing ? (
            <p className="border-t border-brand-border px-3 py-2 text-center text-[11px] leading-relaxed text-brand-muted">
              {refreshing
                ? "Refreshing notifications…"
                : `Showing the ${data.notifications.length} most recent of ${data.pagination.total} notifications.`}
            </p>
          ) : null}
        </>
      )}
    </>
  );

  if (variant === "inline") {
    return (
      <div ref={rootRef}>
        <button
          type="button"
          onClick={togglePanel}
          aria-expanded={open}
          aria-controls={panelId}
          className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-sm font-medium text-brand-plum transition-colors hover:bg-brand-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
        >
          <Bell className="size-4 text-brand-violet" aria-hidden />
          <span className="flex-1 text-left">Notifications</span>
          {unreadCount > 0 ? (
            <span className="rounded-full bg-brand-plum px-2 py-0.5 font-mono text-[10px] font-bold leading-none text-brand-lime">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          ) : null}
          <ChevronDown
            className={cn(
              "size-3.5 text-brand-muted transition-transform duration-200",
              open && "rotate-180"
            )}
            aria-hidden
          />
        </button>
        {open ? (
          <div
            id={panelId}
            className="mt-1 overflow-hidden rounded-2xl border border-brand-border bg-brand-surface"
          >
            {panel}
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={togglePanel}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={
          unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"
        }
        className={cn(
          "relative grid size-10 place-items-center rounded-full transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet",
          open ? "bg-brand-plum text-brand-cream" : "text-brand-plum hover:bg-brand-plum/6"
        )}
      >
        <Bell className="size-[18px]" aria-hidden />
        {unreadCount > 0 ? (
          <span
            className={cn(
              "absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full px-1 font-mono text-[10px] font-bold leading-none",
              open ? "bg-brand-lime text-brand-plum" : "bg-brand-plum text-brand-lime"
            )}
            aria-hidden
          >
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        ) : null}
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div
            id={panelId}
            key="notifications-panel"
            variants={dropdownVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="absolute right-0 top-[calc(100%+10px)] w-[22rem] origin-top-right overflow-hidden rounded-2xl border border-brand-border bg-brand-surface shadow-[0_28px_64px_-24px_rgba(36,19,47,0.5)]"
          >
            {panel}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
