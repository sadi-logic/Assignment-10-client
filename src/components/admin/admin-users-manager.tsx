"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Image from "next/image";
import {
  Ban,
  Eye,
  LoaderCircle,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  ShieldCheck,
  ShoppingBag,
  Store,
  TriangleAlert,
  UserCheck,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Pagination } from "@/components/dashboard/pagination";
import {
  DashboardHeader,
  DashboardStatePanel,
  OrderStatusBadge,
  PaymentStatusBadge,
  StatusBadge,
  getInitials,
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
import {
  authFetch,
  describeApiError,
  normalizeAdminUserDetailPayload,
  normalizeAdminUsersPayload,
  type AdminUser,
  type AdminUserDetail,
  type AdminUserRole,
  type AdminUserRoleFilter,
  type AdminUsersResult,
} from "@/lib/dashboard-api";
import {
  formatCount,
  formatDateTime,
  formatListingDate,
  formatOrderRef,
  formatPrice,
} from "@/lib/format";
import { cn } from "@/lib/utils";

const PAGE_LIMIT = 8;

const TABS: { value: AdminUserRoleFilter; label: string }[] = [
  { value: "all", label: "All members" },
  { value: "user", label: "Buyers" },
  { value: "seller", label: "Sellers" },
  { value: "admin", label: "Admins" },
];

const ROLE_META: Record<AdminUserRole, { label: string; className: string; icon: typeof Users }> = {
  user: {
    label: "Buyer",
    className: "bg-brand-cream text-brand-plum",
    icon: UserRound,
  },
  seller: {
    label: "Seller",
    className: "bg-brand-violet/10 text-brand-violet",
    icon: Store,
  },
  admin: {
    label: "Admin",
    className: "bg-brand-plum text-brand-lime",
    icon: ShieldCheck,
  },
};

interface UsersState {
  key: string;
  data: AdminUsersResult | null;
  error: string | null;
}

interface DetailState {
  id: string;
  loading: boolean;
  data: AdminUserDetail | null;
  error: string | null;
}

type UserAction = "ban" | "unban" | "promote";

function tabCount(tab: AdminUserRoleFilter, counts: AdminUsersResult["counts"] | null): number | null {
  if (!counts) return null;
  if (tab === "all") return counts.total;
  if (tab === "user") return counts.buyers;
  if (tab === "seller") return counts.sellers;
  return counts.admins;
}

function RoleBadge({ role }: { role: AdminUserRole }) {
  const meta = ROLE_META[role];
  const Icon = meta.icon;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.1em]",
        meta.className
      )}
    >
      <Icon className="size-3" aria-hidden />
      {meta.label}
    </span>
  );
}

export function AdminUsersManager() {
  const [role, setRole] = useState<AdminUserRoleFilter>("all");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [reloadToken, setReloadToken] = useState(0);
  const [result, setResult] = useState<UsersState | null>(null);

  const [detail, setDetail] = useState<DetailState | null>(null);
  const [busy, setBusy] = useState<{ id: string; action: UserAction } | null>(null);
  const [confirm, setConfirm] = useState<{ user: AdminUser; action: UserAction } | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("limit", String(PAGE_LIMIT));
    if (role !== "all") params.set("role", role);
    if (search) params.set("search", search);
    return params.toString();
  }, [page, role, search]);

  const requestKey = `${queryString}#${reloadToken}`;

  useEffect(() => {
    let cancelled = false;
    authFetch<unknown>(`/admin/users?${queryString}`).then((res) => {
      if (cancelled) return;
      if (!res.ok) {
        setResult({
          key: requestKey,
          data: null,
          error:
            res.status === 403
              ? "Admin access is required to manage members."
              : describeApiError(res, "We couldn't load members right now."),
        });
        return;
      }
      setResult({ key: requestKey, data: normalizeAdminUsersPayload(res.data), error: null });
    });
    return () => {
      cancelled = true;
    };
  }, [queryString, requestKey]);

  const loading = result?.key !== requestKey;
  const data = result?.key === requestKey ? result.data : null;
  const error = result?.key === requestKey ? result.error : null;
  const counts = result?.data?.counts ?? null;
  const hasFilters = search !== "" || role !== "all";

  const retry = () => setReloadToken((token) => token + 1);

  const refreshAfter = (leavesView: boolean) => {
    if (leavesView && data !== null && data.users.length === 1 && page > 1) {
      setPage((current) => Math.max(1, current - 1));
    } else {
      retry();
    }
  };

  const changeRole = (next: AdminUserRoleFilter) => {
    if (next === role) return;
    setRole(next);
    setPage(1);
  };

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSearch(searchInput.trim());
    setPage(1);
  };

  const clearFilters = () => {
    setSearchInput("");
    setSearch("");
    setRole("all");
    setPage(1);
  };

  const loadDetail = (userId: string) => {
    setDetail({ id: userId, loading: true, data: null, error: null });
    authFetch<unknown>(`/admin/users/${userId}`).then((res) => {
      setDetail((current) => {
        if (!current || current.id !== userId) return current;
        if (!res.ok) {
          return {
            ...current,
            loading: false,
            error: describeApiError(res, "We couldn't load this member's details."),
          };
        }
        const parsed = normalizeAdminUserDetailPayload(res.data);
        if (!parsed) {
          return {
            ...current,
            loading: false,
            error: "This member's details came back in an unexpected format. Please try again.",
          };
        }
        return { id: userId, loading: false, data: parsed, error: null };
      });
    });
  };

  const openDetail = (user: AdminUser) => {
    loadDetail(user.id);
  };

  const runAction = async (user: AdminUser, action: UserAction) => {
    if (busy) return;
    setBusy({ id: user.id, action });
    const res =
      action === "promote"
        ? await authFetch<{ user?: unknown }>(`/admin/users/${user.id}/promote`, {
            method: "PATCH",
            body: JSON.stringify({}),
          })
        : await authFetch<{ user?: unknown }>(`/admin/users/${user.id}/status`, {
            method: "PATCH",
            body: JSON.stringify({ action }),
          });
    setBusy(null);

    if (!res.ok) {
      const message = describeApiError(res, "We couldn't update this member. Please try again.");
      if (action === "promote") toast.error(message);
      else setConfirmError(message);
      return;
    }

    toast.success(
      res.message ||
        (action === "ban"
          ? "Account banned."
          : action === "unban"
            ? "Account unbanned."
            : "Member promoted to an approved seller."),
      {
        description:
          action === "promote"
            ? `${user.name} can now open their seller dashboard and publish listings.`
            : action === "ban"
              ? "They can no longer sign in or use the marketplace."
              : "They can sign in and use Bechedaw again.",
      }
    );
    setConfirm(null);
    setConfirmError(null);
    // Role and status changes keep the member in the current list view.
    refreshAfter(false);
    if (detail?.id === user.id) loadDetail(user.id);
  };

  return (
    <div className="space-y-6">
      <DashboardHeader
        eyebrow={
          <>
            <ShieldCheck className="size-3.5" aria-hidden />
            Admin console
          </>
        }
        title="Members"
        description="Search everyone on Bechedaw, review a member's orders, ban or unban accounts, and promote trusted buyers to approved sellers."
      />

      {/* Filters */}
      <section className="space-y-4 rounded-[1.5rem] border border-brand-border bg-brand-surface p-4 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_24px_56px_-36px_rgba(36,19,47,0.4)] sm:p-5">
        <div role="group" aria-label="Filter members by role" className="flex flex-wrap gap-2">
          {TABS.map((tab) => {
            const active = role === tab.value;
            const count = tabCount(tab.value, counts);
            return (
              <button
                key={tab.value}
                type="button"
                aria-pressed={active}
                onClick={() => changeRole(tab.value)}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-[13px] font-semibold transition-[background-color,border-color,color] duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet",
                  active
                    ? "border-brand-plum bg-brand-plum text-brand-cream"
                    : "border-brand-border bg-brand-surface text-brand-plum hover:border-brand-violet/40 hover:bg-brand-cream"
                )}
              >
                {tab.label}
                {count !== null ? (
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold leading-none",
                      active ? "bg-brand-lime text-brand-plum" : "bg-brand-cream text-brand-muted"
                    )}
                  >
                    {count}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        <form onSubmit={submitSearch} role="search" className="flex items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-brand-muted"
              aria-hidden
            />
            <label htmlFor="admin-users-search" className="sr-only">
              Search members
            </label>
            <input
              id="admin-users-search"
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search by name, email or shop name…"
              className="h-11 w-full rounded-full border border-brand-border bg-brand-cream/50 pl-10 pr-9 text-sm text-brand-plum placeholder:text-brand-muted/70 focus-visible:border-brand-violet focus-visible:bg-brand-surface focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-brand-violet/20"
            />
            {searchInput ? (
              <button
                type="button"
                aria-label="Clear search text"
                onClick={() => {
                  setSearchInput("");
                  if (search) {
                    setSearch("");
                    setPage(1);
                  }
                }}
                className="absolute right-2.5 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full text-brand-muted transition-colors hover:bg-brand-cream hover:text-brand-plum focus-visible:outline-2 focus-visible:outline-brand-violet"
              >
                <X className="size-3.5" aria-hidden />
              </button>
            ) : null}
          </div>
          <Button
            type="submit"
            variant="outline"
            className="h-11 shrink-0 rounded-full border-brand-border bg-brand-surface px-4 text-[13px] font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-cream hover:text-brand-plum"
          >
            Search
          </Button>
        </form>

        {counts ? (
          <p className="text-xs leading-relaxed text-brand-muted">
            {formatCount(counts.total)} members · {formatCount(counts.buyers)} buyers ·{" "}
            {formatCount(counts.sellers)} sellers · {formatCount(counts.admins)} admins
            {counts.banned > 0 || counts.suspended > 0 ? (
              <>
                {" "}
                · <span className="font-medium text-[#b42318]">{formatCount(counts.banned)} banned</span>
                {counts.suspended > 0 ? ` · ${formatCount(counts.suspended)} suspended` : ""}
              </>
            ) : null}
          </p>
        ) : null}
      </section>

      {/* Results */}
      {loading ? (
        <UsersSkeleton />
      ) : error || !data ? (
        <DashboardStatePanel
          icon={TriangleAlert}
          tone="danger"
          title="We couldn't load members"
          text={error || "Something went wrong while fetching the member directory."}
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
      ) : data.users.length === 0 ? (
        hasFilters ? (
          <DashboardStatePanel
            icon={Search}
            title="No members match these filters"
            text="Try another role or a different search term — or clear the filters to see everyone on Bechedaw."
          >
            <Button
              type="button"
              onClick={clearFilters}
              className="h-11 rounded-full bg-brand-plum px-5 text-sm font-semibold text-brand-cream hover:bg-brand-plum/90"
            >
              Clear filters
            </Button>
          </DashboardStatePanel>
        ) : (
          <DashboardStatePanel
            icon={Users}
            title="No members yet"
            text="When people register on Bechedaw, their accounts will show up here."
          />
        )
      ) : (
        <>
          <ul aria-label="Members" className="space-y-3.5">
            {data.users.map((user) => {
              const rowBusy = busy?.id === user.id;
              return (
                <li
                  key={user.id}
                  className="rounded-[1.4rem] border border-brand-border bg-brand-surface p-4 shadow-[0_1px_2px_rgba(36,19,47,0.04),0_20px_44px_-34px_rgba(36,19,47,0.4)] sm:p-5"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                    <span
                      className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-full bg-brand-violet/10 font-display text-sm font-semibold text-brand-violet"
                      aria-hidden
                    >
                      {user.profileImage ? (
                        <Image
                          src={user.profileImage}
                          alt=""
                          width={48}
                          height={48}
                          unoptimized
                          className="size-full object-cover"
                        />
                      ) : user.role === "admin" ? (
                        <ShieldCheck className="size-5" />
                      ) : user.role === "seller" ? (
                        <Store className="size-5" />
                      ) : (
                        getInitials(user.name)
                      )}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="break-words font-display text-[1.08rem] font-semibold leading-snug tracking-[-0.015em] text-brand-plum">
                          {user.name}
                        </h2>
                        <RoleBadge role={user.role} />
                        {user.role === "seller" && user.sellerStatus ? (
                          <StatusBadge status={user.sellerStatus} />
                        ) : null}
                        {user.isBanned ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#b42318] px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-white">
                            <Ban className="size-3" aria-hidden />
                            Banned
                          </span>
                        ) : user.isSuspended ? (
                          <span className="rounded-full bg-[#f5d9a8] px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#93370d]">
                            Suspended
                          </span>
                        ) : null}
                      </div>

                      <p className="mt-1 break-words text-xs text-brand-muted">
                        {user.email || "No email on file"}
                        {user.phone ? ` · ${user.phone}` : ""}
                      </p>

                      <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-brand-muted">
                        <span className="inline-flex items-center gap-1.5">
                          <ShoppingBag className="size-3.5 text-brand-violet" aria-hidden />
                          {formatCount(user.ordersCount)}{" "}
                          {user.ordersCount === 1 ? "order" : "orders"} ·{" "}
                          <span className="font-medium text-brand-plum">
                            {formatPrice(user.totalSpent)}
                          </span>{" "}
                          spent
                        </span>
                        {user.listingsCount > 0 || user.role === "seller" ? (
                          <span className="inline-flex items-center gap-1.5">
                            <Store className="size-3.5 text-brand-violet" aria-hidden />
                            {formatCount(user.listingsCount)}{" "}
                            {user.listingsCount === 1 ? "listing" : "listings"}
                          </span>
                        ) : null}
                        {user.createdAt ? (
                          <span>Joined {formatListingDate(user.createdAt)}</span>
                        ) : null}
                      </div>
                      {user.businessName ? (
                        <p className="mt-1.5 break-words text-xs text-brand-muted">
                          Shop: <span className="font-medium text-brand-plum">{user.businessName}</span>
                        </p>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 sm:w-[136px] sm:shrink-0 sm:flex-col sm:items-stretch">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => openDetail(user)}
                        className="h-9 rounded-full border-brand-border bg-brand-surface px-3.5 text-xs font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-cream hover:text-brand-plum"
                      >
                        <Eye className="size-3.5" aria-hidden />
                        View details
                      </Button>

                      {user.role === "user" && !user.isBanned ? (
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => {
                            setConfirmError(null);
                            setConfirm({ user, action: "promote" });
                          }}
                          disabled={busy !== null}
                          className="h-9 rounded-full bg-brand-plum px-3.5 text-xs font-semibold text-brand-cream hover:bg-brand-plum/90"
                        >
                          {rowBusy && busy?.action === "promote" ? (
                            <LoaderCircle className="size-3.5 animate-spin" aria-hidden />
                          ) : (
                            <UserCheck className="size-3.5" aria-hidden />
                          )}
                          Promote
                        </Button>
                      ) : null}

                      {user.role !== "admin" ? (
                        user.isBanned ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setConfirmError(null);
                              setConfirm({ user, action: "unban" });
                            }}
                            disabled={busy !== null}
                            className="h-9 rounded-full border-brand-border bg-brand-surface px-3.5 text-xs font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-cream hover:text-brand-plum"
                          >
                            {rowBusy && busy?.action === "unban" ? (
                              <LoaderCircle className="size-3.5 animate-spin" aria-hidden />
                            ) : (
                              <UserCheck className="size-3.5" aria-hidden />
                            )}
                            Unban
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setConfirmError(null);
                              setConfirm({ user, action: "ban" });
                            }}
                            disabled={busy !== null}
                            className="h-9 rounded-full border-[#fecdca] bg-brand-surface px-3.5 text-xs font-semibold text-[#b42318] hover:bg-[#fef3f2] hover:text-[#912018]"
                          >
                            <Ban className="size-3.5" aria-hidden />
                            Ban
                          </Button>
                        )
                      ) : (
                        <span className="rounded-full bg-brand-cream px-3 py-2 text-center text-[11px] leading-relaxed text-brand-muted">
                          Admin account
                        </span>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          <Pagination
            page={data.pagination.page}
            totalPages={data.pagination.totalPages}
            total={data.pagination.total}
            limit={data.pagination.limit}
            shown={data.users.length}
            noun="members"
            onPage={(next) => setPage(next)}
          />
        </>
      )}

      {/* Member detail dialog */}
      <Dialog
        open={detail !== null}
        onOpenChange={(open) => {
          if (!open) setDetail(null);
        }}
      >
        <DialogContent className="max-h-[88vh] overflow-y-auto rounded-[1.5rem] border border-brand-border bg-brand-surface p-5 text-brand-plum shadow-[0_32px_64px_-24px_rgba(36,19,47,0.5)] sm:max-w-2xl sm:p-6">
          <DialogHeader className="text-left">
            <DialogTitle className="font-display text-xl font-semibold tracking-[-0.02em] text-brand-plum">
              {detail?.data?.user.name || "Member details"}
            </DialogTitle>
            <DialogDescription className="text-sm leading-relaxed text-brand-muted">
              {detail?.data
                ? `${detail.data.user.email || "No email on file"}${
                    detail.data.user.phone ? ` · ${detail.data.user.phone}` : ""
                  }`
                : "Contact details, marketplace activity and recent orders."}
            </DialogDescription>
          </DialogHeader>

          {detail?.loading ? (
            <div aria-label="Loading member details" className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {[0, 1, 2, 3].map((item) => (
                  <div
                    key={item}
                    className="h-[72px] animate-pulse rounded-2xl border border-brand-border bg-brand-cream/60"
                  />
                ))}
              </div>
              <div className="h-40 animate-pulse rounded-2xl border border-brand-border bg-brand-cream/60" />
            </div>
          ) : detail?.error || !detail?.data ? (
            <div className="rounded-2xl border border-[#fecdca] bg-[#fef3f2]/70 px-4 py-5 text-center">
              <p className="text-sm font-medium leading-relaxed text-[#b42318]">
                {detail?.error || "We couldn't load this member's details."}
              </p>
            </div>
          ) : (
            <MemberDetailBody detail={detail.data} />
          )}
        </DialogContent>
      </Dialog>

      {/* Confirm action dialog */}
      <Dialog
        open={confirm !== null}
        onOpenChange={(open) => {
          if (!open && !busy) {
            setConfirm(null);
            setConfirmError(null);
          }
        }}
      >
        <DialogContent className="rounded-[1.5rem] border border-brand-border bg-brand-surface p-6 text-brand-plum shadow-[0_32px_64px_-24px_rgba(36,19,47,0.5)] sm:max-w-lg">
          <DialogHeader className="text-left">
            <DialogTitle className="font-display text-xl font-semibold tracking-[-0.02em] text-brand-plum">
              {confirm?.action === "promote"
                ? "Promote this member to a seller?"
                : confirm?.action === "ban"
                  ? "Ban this member?"
                  : "Unban this member?"}
            </DialogTitle>
            <DialogDescription className="text-sm leading-relaxed text-brand-muted">
              {confirm?.action === "promote" ? (
                <>
                  <span className="font-medium text-brand-plum">{confirm.user.name}</span> will
                  become an approved seller straight away — no application review needed. They can
                  publish listings and open the seller dashboard.
                </>
              ) : confirm?.action === "ban" ? (
                <>
                  <span className="font-medium text-brand-plum">{confirm.user.name}</span> won&apos;t
                  be able to sign in, buy or sell on Bechedaw. Existing orders and listings stay on
                  record, and you can unban the account later.
                </>
              ) : confirm ? (
                <>
                  <span className="font-medium text-brand-plum">{confirm.user.name}</span> will be
                  able to sign in and use Bechedaw again.
                </>
              ) : null}
            </DialogDescription>
          </DialogHeader>

          {confirmError ? (
            <p
              role="alert"
              className="rounded-xl border border-[#fecdca] bg-[#fef3f2]/70 px-3.5 py-2.5 text-[13px] font-medium leading-relaxed text-[#b42318]"
            >
              {confirmError}
            </p>
          ) : null}

          <DialogFooter className="mt-2 flex-row justify-end gap-2 border-0 bg-transparent p-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setConfirm(null);
                setConfirmError(null);
              }}
              disabled={busy !== null}
              className="h-10 rounded-full border-brand-border bg-brand-surface px-4 text-[13px] font-semibold text-brand-plum hover:bg-brand-cream hover:text-brand-plum"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => {
                if (confirm) void runAction(confirm.user, confirm.action);
              }}
              disabled={busy !== null}
              className={cn(
                "h-10 rounded-full px-4 text-[13px] font-semibold",
                confirm?.action === "ban"
                  ? "bg-[#b42318] text-white hover:bg-[#912018]"
                  : "bg-brand-plum text-brand-cream hover:bg-brand-plum/90"
              )}
            >
              {busy ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden />
              ) : confirm?.action === "ban" ? (
                <Ban className="size-4" aria-hidden />
              ) : confirm?.action === "promote" ? (
                <UserCheck className="size-4" aria-hidden />
              ) : (
                <UserCheck className="size-4" aria-hidden />
              )}
              {busy
                ? "Saving…"
                : confirm?.action === "promote"
                  ? "Promote to seller"
                  : confirm?.action === "ban"
                    ? "Ban member"
                    : "Unban member"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function MemberDetailBody({ detail }: { detail: AdminUserDetail }) {
  const { user, orders } = detail;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <RoleBadge role={user.role} />
        {user.role === "seller" && user.sellerStatus ? (
          <StatusBadge status={user.sellerStatus} />
        ) : null}
        {user.isBanned ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#b42318] px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-white">
            <Ban className="size-3" aria-hidden />
            Banned
          </span>
        ) : user.isSuspended ? (
          <span className="rounded-full bg-[#f5d9a8] px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#93370d]">
            Suspended
          </span>
        ) : (
          <span className="rounded-full bg-brand-lime/45 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-brand-plum">
            Active
          </span>
        )}
      </div>

      <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <DetailStat label="Orders" value={formatCount(user.ordersCount)} />
        <DetailStat label="Total spent" value={formatPrice(user.totalSpent)} highlight />
        <DetailStat label="Listings" value={formatCount(user.listingsCount)} />
        <DetailStat
          label="Joined"
          value={user.createdAt ? formatListingDate(user.createdAt) : "—"}
        />
      </dl>

      <dl className="grid gap-3 rounded-2xl bg-brand-cream/70 p-4 text-sm sm:grid-cols-2">
        <div className="min-w-0">
          <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
            Email
          </dt>
          <dd className="mt-1 break-words text-brand-plum">{user.email || "Not provided"}</dd>
        </div>
        <div className="min-w-0">
          <dt className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
            <Phone className="size-3" aria-hidden />
            Phone
          </dt>
          <dd className="mt-1 break-words text-brand-plum">{user.phone || "Not provided"}</dd>
        </div>
        <div className="min-w-0 sm:col-span-2">
          <dt className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
            <MapPin className="size-3" aria-hidden />
            Address
          </dt>
          <dd className="mt-1 break-words text-brand-plum">{user.address || "Not provided"}</dd>
        </div>
        {user.businessName || user.businessDescription ? (
          <div className="min-w-0 sm:col-span-2">
            <dt className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
              <Store className="size-3" aria-hidden />
              Shop
            </dt>
            <dd className="mt-1 break-words text-brand-plum">
              {user.businessName ? (
                <span className="font-semibold">{user.businessName}</span>
              ) : null}
              {user.businessDescription ? (
                <p className="mt-1 text-xs leading-relaxed text-brand-muted">
                  {user.businessDescription}
                </p>
              ) : null}
            </dd>
          </div>
        ) : null}
      </dl>

      <section aria-label="Member orders" className="rounded-2xl border border-brand-border p-3.5">
        <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
          Recent orders ({formatCount(orders.length)})
        </h3>
        {orders.length === 0 ? (
          <p className="mt-2 rounded-xl bg-brand-cream/60 px-3 py-4 text-center text-xs leading-relaxed text-brand-muted">
            {user.role === "seller"
              ? "This member hasn't bought anything yet. Their sales are on the Sellers page."
              : "This member hasn't placed any orders yet."}
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-brand-border">
            {orders.map((order) => (
              <li key={order.id} className="flex items-start gap-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-brand-plum">
                    {order.listing?.title || "Bechedaw listing"}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-brand-muted">
                    Sold by {order.seller?.businessName || order.seller?.name || "Bechedaw seller"}{" "}
                    · <span className="font-mono">{formatOrderRef(order.id)}</span>
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <OrderStatusBadge status={order.status} />
                    <PaymentStatusBadge status={order.paymentStatus} />
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-brand-muted">
                      {formatDateTime(order.createdAt)}
                    </span>
                  </div>
                </div>
                <span className="shrink-0 font-display text-sm font-bold tracking-[-0.02em] text-brand-plum">
                  {formatPrice(order.amount)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function DetailStat({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl px-3.5 py-3",
        highlight ? "bg-brand-plum text-brand-cream" : "bg-brand-cream/70"
      )}
    >
      <dt
        className={cn(
          "font-mono text-[10px] font-semibold uppercase tracking-[0.14em]",
          highlight ? "text-brand-lime" : "text-brand-muted"
        )}
      >
        {label}
      </dt>
      <dd className="mt-1 font-display text-lg font-bold tracking-[-0.02em]">{value}</dd>
    </div>
  );
}

function UsersSkeleton() {
  return (
    <div aria-label="Loading members" className="space-y-3.5">
      {[0, 1, 2].map((item) => (
        <div
          key={item}
          className="h-[176px] animate-pulse rounded-[1.4rem] border border-brand-border bg-brand-surface sm:h-[132px]"
        />
      ))}
    </div>
  );
}
