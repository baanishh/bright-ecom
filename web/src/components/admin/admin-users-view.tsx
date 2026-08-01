"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";
import { AdminBreadcrumbs } from "@/components/admin/admin-breadcrumbs";
import { routes } from "@/config/routes";
import {
  adminListUsers,
  adminSetUserActive,
  clearAuthSession,
  readAuthSession,
  userHasRole,
  type AdminUserListItem,
  type AuthSession,
} from "@/lib/auth-client";
import { toast } from "@/lib/toast";

function formatRoles(roles: string[]): string {
  if (!roles.length) return "No roles";
  return roles.map((role) => role.charAt(0).toUpperCase() + role.slice(1)).join(", ");
}

export function AdminUsersView() {
  const router = useRouter();
  const [session, setSession] = useState<AuthSession | null>(null);
  const [users, setUsers] = useState<AdminUserListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [pendingById, setPendingById] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const s = readAuthSession();
    if (!s || !userHasRole(s.user, "admin")) {
      clearAuthSession();
      router.push(routes.adminLogin);
      return;
    }
    setSession(s);
    adminListUsers(s)
      .then((items) => setUsers(items))
      .catch((err) => {
        const msg = err instanceof Error ? err.message : "Unable to load users";
        toast.error("Could not load users", { description: msg });
      })
      .finally(() => setLoading(false));
  }, [router]);

  const totals = useMemo(() => {
    const total = users.length;
    const active = users.filter((u) => u.isActive).length;
    return { total, active, blocked: Math.max(0, total - active) };
  }, [users]);

  async function onToggleUser(target: AdminUserListItem) {
    if (!session) return;
    setPendingById((prev) => ({ ...prev, [target.id]: true }));
    try {
      await adminSetUserActive(session, target.id, !target.isActive);
      setUsers((prev) => prev.map((u) => (u.id === target.id ? { ...u, isActive: !u.isActive } : u)));
      toast.success(target.isActive ? "User blocked" : "User unblocked", {
        description: target.email,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not update user status";
      toast.error("Action failed", { description: msg });
    } finally {
      setPendingById((prev) => ({ ...prev, [target.id]: false }));
    }
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
      <AdminBreadcrumbs items={[{ label: "Admin", href: routes.admin }, { label: "Users" }]} />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Users</h1>
          <p className="mt-1 text-sm text-[var(--color-foreground-muted)]">
            Manage customer and admin accounts. Block or unblock user access.
          </p>
        </div>
      </div>

      <section className="mt-8 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-sm shadow-stone-900/5">
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--color-foreground-muted)]">Total users</p>
          <p className="mt-2 text-3xl font-semibold tabular-nums">{totals.total}</p>
        </div>
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-sm shadow-stone-900/5">
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--color-foreground-muted)]">Active users</p>
          <p className="mt-2 text-3xl font-semibold tabular-nums">{totals.active}</p>
        </div>
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-sm shadow-stone-900/5">
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--color-foreground-muted)]">Blocked users</p>
          <p className="mt-2 text-3xl font-semibold tabular-nums">{totals.blocked}</p>
        </div>
      </section>

      <section className="mt-8 overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-sm shadow-stone-900/5">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--color-border)] bg-[var(--color-muted)]/40">
                <th className="px-4 py-3 font-medium text-[var(--color-foreground-muted)]">User</th>
                <th className="px-4 py-3 font-medium text-[var(--color-foreground-muted)]">Roles</th>
                <th className="px-4 py-3 font-medium text-[var(--color-foreground-muted)]">Phone</th>
                <th className="px-4 py-3 font-medium text-[var(--color-foreground-muted)]">Status</th>
                <th className="px-4 py-3 text-right font-medium text-[var(--color-foreground-muted)]">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-[var(--color-foreground-muted)]">
                    Loading users...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-[var(--color-foreground-muted)]">
                    No users found.
                  </td>
                </tr>
              ) : (
                users.map((user) => {
                  const pending = Boolean(pendingById[user.id]);
                  return (
                    <tr key={user.id} className="border-b border-[var(--color-border)] last:border-b-0">
                      <td className="px-4 py-3">
                        <p className="font-medium">{user.name || "Unnamed user"}</p>
                        <p className="text-xs text-[var(--color-foreground-muted)]">{user.email}</p>
                      </td>
                      <td className="px-4 py-3 text-[var(--color-foreground-muted)]">{formatRoles(user.roles)}</td>
                      <td className="px-4 py-3 text-[var(--color-foreground-muted)]">{user.phone || "-"}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                            user.isActive
                              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
                              : "bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300"
                          }`}
                        >
                          {user.isActive ? "Active" : "Blocked"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          variant={user.isActive ? "outline" : "primary"}
                          disabled={pending}
                          onClick={() => onToggleUser(user)}
                          className="min-w-[110px]"
                        >
                          {pending ? "Saving..." : user.isActive ? "Block user" : "Unblock"}
                        </Button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
