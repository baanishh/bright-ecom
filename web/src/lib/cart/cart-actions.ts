import type { AuthSession } from "@/lib/auth-client";
import { canShopOnStorefront } from "@/lib/auth-client";
import { apiAddCartItem, apiGetCart, apiRemoveCartItem, apiSyncCart, apiUpdateCartItem } from "@/lib/cart/api-cart";
import { applyServerCart, type ClientCartItem, getClientCart } from "@/lib/cart/client-cart";

export async function addToCart(
  item: Omit<ClientCartItem, "quantity" | "lineId">,
  quantity: number,
  session: AuthSession | null,
): Promise<void> {
  if (!canShopOnStorefront(session)) {
    throw new Error("Sign in with a customer account to add items to your cart.");
  }
  const q = Math.max(1, quantity);
  const cart = await apiAddCartItem(session!, item.productId, q);
  applyServerCart(cart);
}

/**
 * Set total quantity for this product in the server cart (persisted in DB).
 * Uses PATCH when a line exists, POST add when new, DELETE when target is 0.
 */
export async function setProductCartQuantity(
  session: AuthSession | null,
  productId: string,
  targetQty: number,
  maxStock: number,
): Promise<void> {
  if (!canShopOnStorefront(session)) {
    throw new Error("Sign in with a customer account to add items to your cart.");
  }
  const capped = Math.max(0, Math.min(Math.floor(targetQty), Math.floor(maxStock)));
  const line = getClientCart().find((i) => i.productId === productId);

  if (capped <= 0) {
    if (line?.lineId) {
      const cart = await apiRemoveCartItem(session!, line.lineId);
      applyServerCart(cart);
    }
    return;
  }

  if (line?.lineId) {
    const cart = await apiUpdateCartItem(session!, line.lineId, capped);
    applyServerCart(cart);
    return;
  }

  const cart = await apiAddCartItem(session!, productId, capped);
  applyServerCart(cart);
}

export async function refreshServerCartInStorage(session: AuthSession): Promise<void> {
  const cart = await apiGetCart(session);
  applyServerCart(cart);
}

export async function mergeGuestCartAfterAuth(session: AuthSession): Promise<void> {
  if (!canShopOnStorefront(session)) return;
  const guest = getClientCart();
  if (guest.length === 0) {
    await refreshServerCartInStorage(session);
    return;
  }
  const items = guest.map((it) => ({ productId: it.productId, quantity: it.quantity }));
  const cart = await apiSyncCart(session, items);
  applyServerCart(cart);
}
