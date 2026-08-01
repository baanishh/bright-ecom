import type { CatalogProduct } from "@/lib/catalog/types";
import { homeSectionIds } from "@/config/home.constants";
import { CatalogEmptyState } from "@/components/client/home/catalog-empty-state";
import { HomeProductCard } from "@/components/client/home/home-product-card";

export type HomeProductGridProps = {
  products: CatalogProduct[];
  title: string;
  eyebrow: string;
  description: string;
  sectionId: string;
};

export function HomeProductGrid({ products, title, eyebrow, description, sectionId }: HomeProductGridProps) {
  return (
    <section id={sectionId || homeSectionIds.featured} className="scroll-mt-24 py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--color-foreground-muted)]">
              {eyebrow}
            </h2>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-[var(--color-foreground)] sm:text-3xl">
              {title}
            </p>
          </div>
          <p className="max-w-md text-sm text-[var(--color-foreground-muted)]">
            {description}
          </p>
        </div>

        {products.length === 0 ? (
          <CatalogEmptyState />
        ) : (
          <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => (
              <HomeProductCard key={product.id} product={product} />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
