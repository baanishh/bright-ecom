import "server-only";

import { getApiBaseUrl } from "@/lib/api-base-url";
import type { CatalogProduct } from "@/lib/catalog/types";

export type HomeBanner = {
  id: string;
  title: string;
  subtitle?: string | null;
  description?: string | null;
  imageUrl: string;
  ctaLabel?: string | null;
  ctaHref?: string | null;
  position: number;
  isActive: boolean;
};

export type HomeAd = {
  id: string;
  title: string;
  description?: string | null;
  imageUrl: string;
  placement: string;
  ctaLabel?: string | null;
  ctaHref?: string | null;
  position: number;
  isActive: boolean;
};

export type HomeContentResponse = {
  banners: HomeBanner[];
  ads: HomeAd[];
  latestProducts: CatalogProduct[];
  featuredProducts: CatalogProduct[];
};

export async function getHomeContent(): Promise<HomeContentResponse> {
  const url = `${getApiBaseUrl()}/api/content/home`;
  try {
    const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(15_000) });
    if (!res.ok) {
      return { banners: [], ads: [], latestProducts: [], featuredProducts: [] };
    }
    const data = (await res.json()) as HomeContentResponse;
    return {
      banners: data.banners ?? [],
      ads: data.ads ?? [],
      latestProducts: data.latestProducts ?? [],
      featuredProducts: data.featuredProducts ?? [],
    };
  } catch {
    return { banners: [], ads: [], latestProducts: [], featuredProducts: [] };
  }
}
