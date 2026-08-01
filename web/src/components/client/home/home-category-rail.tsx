import Link from "next/link";
import { homeSectionIds } from "@/config/home.constants";
import { routes } from "@/config/routes";
import type { CatalogCategory } from "@/lib/catalog/get-catalog-categories";

/**
 * Category chips come only from `GET /api/categories` (active categories in admin).
 * "All" links to the full shop; each chip links to `?category=<slug>`.
 */
export function HomeCategoryRail({ categories }: { categories: CatalogCategory[] }) {
  return (
    <section id={homeSectionIds.collection} className="scroll-mt-24 border-b border-[var(--color-border)] py-6">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-foreground-muted)]">Categories</p>
        <div className="-mx-4 flex gap-2 overflow-x-auto scroll-smooth px-4 pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <Link
            href={routes.shop}
            className="shrink-0 rounded-full bg-[var(--color-foreground)] px-4 py-2 text-sm font-medium text-[var(--color-background)] transition hover:opacity-90"
          >
            All
          </Link>
          {categories.map((c) => (
            <Link
              key={c.id}
              href={`${routes.shop}?category=${encodeURIComponent(c.slug)}`}
              className="shrink-0 rounded-full border border-transparent bg-[var(--color-muted)] px-4 py-2 text-sm font-medium text-[var(--color-foreground-muted)] transition hover:border-[var(--color-border)] hover:text-[var(--color-foreground)]"
            >
              {c.name}
            </Link>
          ))}
        </div>
        {categories.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--color-foreground-muted)]">
            No categories yet. Create categories in the admin catalog to list them here.
          </p>
        ) : null}
      </div>
    </section>
  );
}
