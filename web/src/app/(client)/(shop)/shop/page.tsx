import { ShopPageView } from "@/components/client/shop/shop-page-view";
import { getCatalogCategories } from "@/lib/catalog/get-catalog-categories";
import { getCatalogProducts } from "@/lib/catalog/get-catalog-products";

export const dynamic = "force-dynamic";

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; featured?: string; q?: string }>;
}) {
  const params = await searchParams;
  const category = params.category?.trim() || undefined;
  const featuredOnly = params.featured === "1" || params.featured === "true";
  const q = params.q?.trim() || undefined;

  const [products, categories] = await Promise.all([
    getCatalogProducts({ category, featured: featuredOnly, q }),
    getCatalogCategories(),
  ]);

  return (
    <ShopPageView
      products={products}
      categories={categories}
      selectedCategory={category}
      searchQuery={q}
      featuredOnly={featuredOnly}
    />
  );
}
