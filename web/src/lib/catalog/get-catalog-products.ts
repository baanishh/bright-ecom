import "server-only";

import { getApiBaseUrl } from "@/lib/api-base-url";
import type { CatalogListResponse, CatalogProduct } from "@/lib/catalog/types";

/**
 * Always call the API origin from the server. Using the public app host +
 * `/api-proxy` during RSC can deadlock Next dev: the server waits on itself.
 */
export async function getCatalogProducts(params?: {
  category?: string;
  featured?: boolean;
  q?: string;
}): Promise<CatalogProduct[]> {
  const query = new URLSearchParams();
  if (params?.category) query.set("category", params.category);
  if (params?.featured) query.set("featured", "true");
  if (params?.q) query.set("q", params.q);
  const qs = query.toString();
  const url = `${getApiBaseUrl()}/api/products${qs ? `?${qs}` : ""}`;
  try {
    const res = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as CatalogListResponse;
    return data.products ?? [];
  } catch {
    return [];
  }
}
