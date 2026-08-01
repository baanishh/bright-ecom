import { HomeCategoryRail } from "@/components/client/home/home-category-rail";
import { HomeHeroSection } from "@/components/client/home/home-hero-section";
import { HomeProductGrid } from "@/components/client/home/home-product-grid";
import { HomeTrustStrip } from "@/components/client/home/home-trust-strip";
import type { HomeContentResponse } from "@/lib/home/get-home-content";
import { HomeSalesStrip } from "@/components/client/home/home-sales-strip";
import { homeSectionIds } from "@/config/home.constants";
import { HomeBannerStrip } from "@/components/client/home/home-banner-strip";
import type { CatalogCategory } from "@/lib/catalog/get-catalog-categories";

export type HomePageViewProps = {
  content: HomeContentResponse;
  categories: CatalogCategory[];
};

export function HomePageView({ content, categories }: HomePageViewProps) {
  return (
    <>
      <HomeHeroSection recentProducts={content.latestProducts} />
      <HomeTrustStrip />
      <HomeBannerStrip banners={content.banners} />
      <HomeSalesStrip ads={content.ads} />
      <HomeCategoryRail categories={categories} />
      <HomeProductGrid
        products={content.latestProducts}
        sectionId="latest-products"
        eyebrow="New arrivals"
        title="Latest 5 products"
        description="Recently added products from your admin catalog."
      />
      <HomeProductGrid
        products={content.featuredProducts}
        sectionId={homeSectionIds.featured}
        eyebrow="Top picks"
        title="Featured products"
        description="Hand-picked featured products configured by admin."
      />
    </>
  );
}
