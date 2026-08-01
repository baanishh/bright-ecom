import { HomePageView } from "@/components/client/home/home-page-view";
import { getCatalogCategories } from "@/lib/catalog/get-catalog-categories";
import { getHomeContent } from "@/lib/home/get-home-content";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [content, categories] = await Promise.all([getHomeContent(), getCatalogCategories()]);
  return <HomePageView content={content} categories={categories} />;
}
