import { publicAppUrls } from "@/config/public-urls";
import { routes } from "@/config/routes";
import { AdminBreadcrumbs } from "@/components/admin/admin-breadcrumbs";
import Link from "next/link";

function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-sm shadow-stone-900/5">
      <p className="text-xs font-medium uppercase tracking-wider text-[var(--color-foreground-muted)]">{label}</p>
      <p className="mt-2 text-3xl font-semibold tabular-nums tracking-tight text-[var(--color-foreground)]">{value}</p>
      <p className="mt-2 text-xs text-[var(--color-foreground-muted)]">{hint}</p>
    </div>
  );
}

export function AdminDashboardView() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
      <AdminBreadcrumbs items={[{ label: "Admin", href: routes.admin }, { label: "Dashboard" }]} />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--color-foreground)] sm:text-3xl">Admin Dashboard</h1>
          <p className="mt-1 max-w-xl text-sm text-[var(--color-foreground-muted)]">
            Track storefront health, operations, and customer activity.
          </p>
        </div>
        <Link
          href={routes.home}
          className="shrink-0 rounded-xl border border-[var(--color-border)] px-4 py-2 text-center text-sm font-medium text-[var(--color-foreground)] transition hover:bg-[var(--color-muted)]"
        >
          Open storefront
        </Link>
      </div>

      <section className="mt-10 grid gap-4 sm:grid-cols-3">
        <StatCard label="Orders today" value="128" hint="+12% compared to yesterday" />
        <StatCard label="Active SKUs" value="2,438" hint="48 low-stock alerts" />
        <StatCard label="Members" value="14,209" hint="324 new this week" />
      </section>

      <section className="mt-10 grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-sm shadow-stone-900/5 lg:col-span-2">
          <h2 className="text-sm font-semibold text-[var(--color-foreground)]">Recent activity</h2>
          <ul className="mt-4 space-y-3 text-sm text-[var(--color-foreground-muted)]">
            <li className="flex gap-3 border-b border-[var(--color-border)] pb-3">
              <span className="shrink-0 rounded-md bg-[var(--color-muted)] px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-[var(--color-foreground)]">
                Orders
              </span>
              <span>Order #ORD-9A71C42 packed and handed to courier.</span>
            </li>
            <li className="flex gap-3 border-b border-[var(--color-border)] pb-3">
              <span className="shrink-0 rounded-md bg-[var(--color-muted)] px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-[var(--color-foreground)]">
                Catalog
              </span>
              <span>12 products updated with new promotional pricing.</span>
            </li>
            <li className="flex gap-3">
              <span className="shrink-0 rounded-md bg-[var(--color-muted)] px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-[var(--color-foreground)]">
                Security
              </span>
              <span>No suspicious admin logins detected in the last 24 hours.</span>
            </li>
          </ul>
        </div>

        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-sm shadow-stone-900/5">
          <h2 className="text-sm font-semibold text-[var(--color-foreground)]">Dev origins</h2>
          <dl className="mt-4 space-y-4 text-xs">
            <div>
              <dt className="font-medium text-[var(--color-foreground-muted)]">Client (storefront)</dt>
              <dd className="mt-1 break-all font-mono text-[var(--color-foreground-muted)]">{publicAppUrls.clientOrigin}</dd>
            </div>
            <div>
              <dt className="font-medium text-[var(--color-foreground-muted)]">Admin</dt>
              <dd className="mt-1 break-all font-mono text-[var(--color-foreground-muted)]">{publicAppUrls.adminOrigin}</dd>
            </div>
          </dl>
        </div>
      </section>
    </main>
  );
}
