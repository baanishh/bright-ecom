"use client";

import { useCartStore } from "@/store/use-cart-store";

export type CartLineSnapshot = {
  quantity: number;
  lineId?: string;
};

/** Live quantity of this product in the client cart mirror (guest or last server sync). */
export function useCartQuantityForProduct(productId: string): number {
  const { quantity } = useCartLineForProduct(productId);
  return quantity;
}

/** Quantity and API line id for this product (for PATCH / DELETE). */
export function useCartLineForProduct(productId: string): CartLineSnapshot {
  const item = useCartStore((state) => state.items.find((i) => i.productId === productId));
  return {
    quantity: item?.quantity ?? 0,
    lineId: item?.lineId,
  };
}

