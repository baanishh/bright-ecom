import type { ApiCart } from "@/lib/cart/api-cart";
import { type ClientCartItem, useCartStore } from "@/store/use-cart-store";

export type { ClientCartItem };

export function getClientCart(): ClientCartItem[] {
  return useCartStore.getState().items;
}

export function addToClientCart(item: Omit<ClientCartItem, "quantity">, quantity: number = 1): ClientCartItem[] {
  useCartStore.getState().addItem(item, quantity);
  return useCartStore.getState().items;
}

export function getClientCartCount(): number {
  return useCartStore.getState().getTotalCount();
}

export function replaceClientCart(items: ClientCartItem[]): void {
  useCartStore.getState().replaceCart(items);
}

export function applyServerCart(cart: ApiCart): void {
  useCartStore.getState().applyServerCart(cart);
}

export function removeClientCartLine(productId: string): void {
  useCartStore.getState().removeItem(productId);
}

export function setClientCartLineQuantity(productId: string, quantity: number): void {
  useCartStore.getState().setQuantity(productId, quantity);
}

export function clearClientCart(): void {
  useCartStore.getState().clearCart();
}

