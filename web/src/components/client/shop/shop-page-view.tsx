import Link from "next/link";
import type { CatalogProduct } from "@/lib/catalog/types";
import type { CatalogCategory } from "@/lib/catalog/get-catalog-categories";
import { HomeProductCard } from "@/components/client/home/home-product-card";
import { routes } from "@/config/routes";

export function ShopPageView({
  products,
  categories,
  selectedCategory,
  searchQuery,
  featuredOnly,
}: {
  products: CatalogProduct[];
  categories: CatalogCategory[];
  selectedCategory?: string;
  searchQuery?: string;
  featuredOnly: boolean;
}) {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-6 text-sm text-[var(--color-foreground-muted)]">
        <Link href={routes.home} className="hover:text-[var(--color-foreground)]">
          Home
        </Link>{" "}
        / <span className="text-[var(--color-foreground)]">Shop</span>
      </div>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">Shop products</h1>
          <p className="mt-1 text-sm text-[var(--color-foreground-muted)]">
            Browse products with backend-powered category and featured filters.
          </p>
        </div>
      </div>

      <div className="mb-6 flex flex-wrap gap-2">
        <Link
          href={routes.shop}
          className={`rounded-full px-4 py-2 text-sm ${!selectedCategory && !featuredOnly ? "bg-[var(--color-foreground)] text-[var(--color-background)]" : "border border-[var(--color-border)] text-[var(--color-foreground-muted)]"}`}
        >
          All
        </Link>
        <Link
          href={`${routes.shop}?featured=1`}
          className={`rounded-full px-4 py-2 text-sm ${featuredOnly ? "bg-[var(--color-foreground)] text-[var(--color-background)]" : "border border-[var(--color-border)] text-[var(--color-foreground-muted)]"}`}
        >
          Featured
        </Link>
        {categories.map((category) => (
          <Link
            key={category.id}
            href={`${routes.shop}?category=${encodeURIComponent(category.slug)}`}
            className={`rounded-full px-4 py-2 text-sm ${
              selectedCategory === category.slug
                ? "bg-[var(--color-foreground)] text-[var(--color-background)]"
                : "border border-[var(--color-border)] text-[var(--color-foreground-muted)]"
            }`}
          >
            {category.name}
          </Link>
        ))}
      </div>

      {searchQuery ? (
        <p className="mb-4 text-sm text-[var(--color-foreground-muted)]">Search: "{searchQuery}"</p>
      ) : null}

      {products.length === 0 ? (
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-sm text-[var(--color-foreground-muted)]">
          No products found for this filter.
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {products.map((product) => (
            <HomeProductCard key={product.id} product={product} />
          ))}
        </ul>
      )}
    </main>
  );
}
