import { authHeader, type AuthSession } from "@/lib/auth-client";
import { getApiBaseUrl } from "@/lib/api-base-url";

export type ApiCartProduct = {
  id: string;
  slug: string;
  sku: string;
  name: string;
  description: string;
  priceCents: number;
  discountPriceCents?: number;
  stock: number;
  primaryImageUrl?: string | null;
  isActive: boolean;
  isFeatured: boolean;
};

export type ApiCartLine = {
  id: string;
  quantity: number;
  product: ApiCartProduct;
};

export type ApiCart = {
  cartId: string;
  items: ApiCartLine[];
  subtotalCents: number;
  itemCount: number;
};

function parseErrorMessage(payload: unknown, status: number): string {
  if (payload && typeof payload === "object") {
    const p = payload as Record<string, unknown>;
    if (typeof p.error === "string") return p.error;
    const d = p.detail;
    if (typeof d === "string") return d;
  }
  return `Request failed (${status})`;
}

export async function apiGetCart(session: AuthSession): Promise<ApiCart> {
  const res = await fetch(`${getApiBaseUrl()}/api/cart`, { headers: authHeader(session) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseErrorMessage(data, res.status));
  return (data as { cart: ApiCart }).cart;
}

export async function apiAddCartItem(session: AuthSession, productId: string, quantity: number): Promise<ApiCart> {
  const res = await fetch(`${getApiBaseUrl()}/api/cart/items`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeader(session) },
    body: JSON.stringify({ productId, quantity }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseErrorMessage(data, res.status));
  return (data as { cart: ApiCart }).cart;
}

export async function apiUpdateCartItem(
  session: AuthSession,
  lineId: string,
  quantity: number,
): Promise<ApiCart> {
  const res = await fetch(`${getApiBaseUrl()}/api/cart/items/${encodeURIComponent(lineId)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...authHeader(session) },
    body: JSON.stringify({ quantity }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseErrorMessage(data, res.status));
  return (data as { cart: ApiCart }).cart;
}

export async function apiRemoveCartItem(session: AuthSession, lineId: string): Promise<ApiCart> {
  const res = await fetch(`${getApiBaseUrl()}/api/cart/items/${encodeURIComponent(lineId)}`, {
    method: "DELETE",
    headers: authHeader(session),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseErrorMessage(data, res.status));
  return (data as { cart: ApiCart }).cart;
}

export async function apiClearCart(session: AuthSession): Promise<ApiCart> {
  const res = await fetch(`${getApiBaseUrl()}/api/cart`, {
    method: "DELETE",
    headers: authHeader(session),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseErrorMessage(data, res.status));
  return (data as { cart: ApiCart }).cart;
}

export async function apiSyncCart(
  session: AuthSession,
  items: Array<{ productId: string; quantity: number }>,
): Promise<ApiCart> {
  const res = await fetch(`${getApiBaseUrl()}/api/cart/sync`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeader(session) },
    body: JSON.stringify({ items }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseErrorMessage(data, res.status));
  return (data as { cart: ApiCart }).cart;
}
