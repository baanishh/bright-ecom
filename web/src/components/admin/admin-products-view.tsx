"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";
import { AdminBreadcrumbs } from "@/components/admin/admin-breadcrumbs";
import { routes } from "@/config/routes";
import {
  adminListProducts,
  adminSetProductActive,
  clearAuthSession,
  readAuthSession,
  userHasRole,
  type AdminProduct,
  type AuthSession,
} from "@/lib/auth-client";
import { formatPrice } from "@/lib/format-currency";
import { toast } from "@/lib/toast";

export function AdminProductsView() {
  const router = useRouter();
  const [session, setSession] = useState<AuthSession | null>(null);
  const [items, setItems] = useState<AdminProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [sortBy, setSortBy] = useState<"newest" | "name" | "price" | "stock">("newest");
  const [page, setPage] = useState(1);
  const pageSize = 10;

  useEffect(() => {
    const s = readAuthSession();
    if (!s || !userHasRole(s.user, "admin")) {
      clearAuthSession();
      router.push(routes.adminLogin);
      return;
    }
    setSession(s);
    adminListProducts(s)
      .then(setItems)
      .catch((err) => toast.error("Could not load products", { description: err instanceof Error ? err.message : "" }))
      .finally(() => setLoading(false));
  }, [router]);

  async function onToggle(item: AdminProduct) {
    if (!session) return;
    try {
      const updated = await adminSetProductActive(session, item.id, !item.isActive);
      setItems((prev) => prev.map((p) => (p.id === item.id ? updated : p)));
    } catch (err) {
      toast.error("Could not update product", { description: err instanceof Error ? err.message : "" });
    }
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base = items.filter((item) => {
      const matchesQuery = !q || item.name.toLowerCase().includes(q) || item.slug.toLowerCase().includes(q);
      const matchesStatus =
        statusFilter === "all" || (statusFilter === "active" ? item.isActive : !item.isActive);
      return matchesQuery && matchesStatus;
    });
    base.sort((a, b) => {
      if (sortBy === "name") return a.name.localeCompare(b.name);
      if (sortBy === "price") return b.priceCents - a.priceCents;
      if (sortBy === "stock") return b.stock - a.stock;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
    return base;
  }, [items, query, statusFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
      <AdminBreadcrumbs items={[{ label: "Admin", href: routes.admin }, { label: "Catalog" }, { label: "Products" }]} />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Products</h1>
          <p className="mt-1 text-sm text-[var(--color-foreground-muted)]">
            Standard roofing product catalog with pricing, discounts, and inventory.
          </p>
        </div>
        <Link href={`${routes.adminProducts}/new`}>
          <Button type="button">Add product</Button>
        </Link>
      </div>

      <section className="mt-8 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="flex flex-wrap gap-3 border-b border-[var(--color-border)] p-4">
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search by name or slug"
            className="min-w-[220px] rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm outline-none"
          />
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as "all" | "active" | "inactive");
              setPage(1);
            }}
            className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm outline-none"
          >
            <option value="all">All status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as "newest" | "name" | "price" | "stock")}
            className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm outline-none"
          >
            <option value="newest">Sort: Newest</option>
            <option value="name">Sort: Name</option>
            <option value="price">Sort: Price</option>
            <option value="stock">Sort: Stock</option>
          </select>
        </div>
        {loading ? (
          <p className="p-5 text-sm text-[var(--color-foreground-muted)]">Loading products...</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px] text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--color-border)] bg-[var(--color-muted)]/40">
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paged.map((item) => (
                  <tr key={item.id} className="border-b border-[var(--color-border)] last:border-b-0">
                    <td className="px-4 py-3">
                      <p className="font-medium">{item.name}</p>
                      <p className="text-xs text-[var(--color-foreground-muted)]">{item.slug}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p>{formatPrice(item.priceCents)}</p>
                      {typeof item.discountPriceCents === "number" ? (
                        <p className="text-xs text-emerald-600 dark:text-emerald-400">Discount: {formatPrice(item.discountPriceCents)}</p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">{item.stock}</td>
                    <td className="px-4 py-3">{item.isActive ? "Active" : "Inactive"}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        <Link href={`${routes.adminProducts}/${item.id}/edit`}>
                          <Button type="button" variant="outline">
                            Edit
                          </Button>
                        </Link>
                        <Button type="button" variant={item.isActive ? "outline" : "primary"} onClick={() => onToggle(item)}>
                          {item.isActive ? "Make inactive" : "Make active"}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!loading ? (
          <div className="flex items-center justify-between border-t border-[var(--color-border)] p-4 text-sm">
            <span className="text-[var(--color-foreground-muted)]">
              Showing {paged.length} of {filtered.length} products
            </span>
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Prev
              </Button>
              <span>
                Page {page} / {totalPages}
              </span>
              <Button
                type="button"
                variant="outline"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        ) : null}
      </section>
    </main>
  );
}
