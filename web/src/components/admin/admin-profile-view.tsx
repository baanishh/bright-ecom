"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";
import { AdminBreadcrumbs } from "@/components/admin/admin-breadcrumbs";
import { routes } from "@/config/routes";
import { authMe, clearAuthSession, readAuthSession, userHasRole, type AuthSession, type AuthUser } from "@/lib/auth-client";
import { toast } from "@/lib/toast";

export function AdminProfileView() {
  const router = useRouter();
  const [session, setSession] = useState<AuthSession | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const s = readAuthSession();
    if (!s || !userHasRole(s.user, "admin")) {
      clearAuthSession();
      router.push(routes.adminLogin);
      return;
    }
    setSession(s);
    authMe(s)
      .then((u) => setUser(u))
      .catch((err) => {
        const msg = err instanceof Error ? err.message : "Could not load profile";
        toast.error("Could not load admin profile", { description: msg });
      })
      .finally(() => setLoading(false));
  }, [router]);

  function onLogout() {
    clearAuthSession();
    router.push(routes.adminLogin);
    router.refresh();
  }

  const current = user ?? session?.user ?? null;

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <AdminBreadcrumbs items={[{ label: "Admin", href: routes.admin }, { label: "Profile" }]} />
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Admin profile</h1>
      <p className="mt-1 text-sm text-[var(--color-foreground-muted)]">This profile is specific to the admin portal.</p>

      <section className="mt-8 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-sm shadow-stone-900/5">
        {loading ? (
          <p className="text-sm text-[var(--color-foreground-muted)]">Loading profile...</p>
        ) : (
          <div className="space-y-5">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-full border border-[var(--color-border)] bg-[var(--color-muted)] text-sm font-semibold">
                {current?.profileImageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={current.profileImageUrl} alt="Admin profile" className="h-full w-full object-cover" />
                ) : (
                  (current?.name || current?.email || "A").charAt(0).toUpperCase()
                )}
              </div>
              <div>
                <p className="font-medium">{current?.name || "Admin user"}</p>
                <p className="text-sm text-[var(--color-foreground-muted)]">{current?.email || "-"}</p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-muted)]/30 p-4">
                <p className="text-xs uppercase tracking-wider text-[var(--color-foreground-muted)]">Roles</p>
                <p className="mt-1 text-sm font-medium">{current?.roles?.join(", ") || "admin"}</p>
              </div>
              <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-muted)]/30 p-4">
                <p className="text-xs uppercase tracking-wider text-[var(--color-foreground-muted)]">Phone</p>
                <p className="mt-1 text-sm font-medium">{current?.phone || "-"}</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <Button type="button" variant="outline" onClick={() => router.push(routes.adminUsers)}>
                Manage users
              </Button>
              <Button type="button" variant="primary" onClick={onLogout}>
                Sign out
              </Button>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
