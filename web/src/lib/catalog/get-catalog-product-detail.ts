import "server-only";

import { getApiBaseUrl } from "@/lib/api-base-url";
import type { CatalogDetailResponse, CatalogProduct, CatalogProductImage } from "@/lib/catalog/types";

export async function getCatalogProductDetail(
  slug: string,
): Promise<{ product: CatalogProduct | null; images: CatalogProductImage[] }> {
  const safeSlug = encodeURIComponent(slug.trim().toLowerCase());
  const url = `${getApiBaseUrl()}/api/products/${safeSlug}`;
  try {
    const res = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) return { product: null, images: [] };
    const data = (await res.json()) as CatalogDetailResponse;
    return {
      product: data.product ?? null,
      images: data.images ?? [],
    };
  } catch {
    return { product: null, images: [] };
  }
}
