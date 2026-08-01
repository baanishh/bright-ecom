import type { ApiCart } from "@/lib/cart/api-cart";

export type ClientCartItem = {
  productId: string;
  /** Present when cart was synced from the API (authenticated). */
  lineId?: string;
  slug: string;
  name: string;
  priceCents: number;
  imageUrl?: string | null;
  quantity: number;
};

const STORAGE_KEY = "bright_ecom_cart";

function readRaw(): ClientCartItem[] {
  if (typeof window === "undefined") return [];
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as ClientCartItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeRaw(items: ClientCartItem[]): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  window.dispatchEvent(new CustomEvent("bright_ecom_cart_changed"));
}

export function getClientCart(): ClientCartItem[] {
  return readRaw();
}

export function addToClientCart(item: Omit<ClientCartItem, "quantity">, quantity: number = 1): ClientCartItem[] {
  const items = readRaw();
  const idx = items.findIndex((it) => it.productId === item.productId);
  if (idx >= 0) {
    items[idx] = { ...items[idx], quantity: items[idx].quantity + Math.max(1, quantity) };
  } else {
    items.push({ ...item, quantity: Math.max(1, quantity) });
  }
  writeRaw(items);
  return items;
}

export function getClientCartCount(): number {
  return readRaw().reduce((sum, it) => sum + it.quantity, 0);
}

export function replaceClientCart(items: ClientCartItem[]): void {
  writeRaw(items);
}

export function applyServerCart(cart: ApiCart): void {
  const items: ClientCartItem[] = cart.items.map((row) => ({
    lineId: row.id,
    productId: row.product.id,
    slug: row.product.slug,
    name: row.product.name,
    priceCents:
      typeof row.product.discountPriceCents === "number" && row.product.discountPriceCents < row.product.priceCents
        ? row.product.discountPriceCents
        : row.product.priceCents,
    imageUrl: row.product.primaryImageUrl ?? null,
    quantity: row.quantity,
  }));
  writeRaw(items);
}

export function removeClientCartLine(productId: string): void {
  const items = readRaw().filter((it) => it.productId !== productId);
  writeRaw(items);
}

export function setClientCartLineQuantity(productId: string, quantity: number): void {
  const items = readRaw();
  const idx = items.findIndex((it) => it.productId === productId);
  if (idx < 0) return;
  if (quantity < 1) {
    items.splice(idx, 1);
  } else {
    items[idx] = { ...items[idx], quantity };
  }
  writeRaw(items);
}

export function clearClientCart(): void {
  writeRaw([]);
}
