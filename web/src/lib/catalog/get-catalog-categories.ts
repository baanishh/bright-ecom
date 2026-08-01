import "server-only";

import { getApiBaseUrl } from "@/lib/api-base-url";

export type CatalogCategory = {
  id: string;
  name: string;
  slug: string;
  parentId?: string | null;
  imageUrl?: string | null;
  isActive: boolean;
};

export async function getCatalogCategories(): Promise<CatalogCategory[]> {
  const url = `${getApiBaseUrl()}/api/categories`;
  try {
    const res = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { categories?: CatalogCategory[] };
    return data.categories ?? [];
  } catch {
    return [];
  }
}
