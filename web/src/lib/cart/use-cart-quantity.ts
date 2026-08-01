"use client";

import { useCallback, useEffect, useState } from "react";
import { getClientCart } from "@/lib/cart/client-cart";

export type CartLineSnapshot = {
  quantity: number;
  lineId?: string;
};

function readLine(productId: string): CartLineSnapshot {
  const line = getClientCart().find((i) => i.productId === productId);
  return { quantity: line?.quantity ?? 0, lineId: line?.lineId };
}

/** Live quantity of this product in the client cart mirror (guest or last server sync). */
export function useCartQuantityForProduct(productId: string): number {
  const { quantity } = useCartLineForProduct(productId);
  return quantity;
}

/** Quantity and API line id for this product (for PATCH / DELETE). */
export function useCartLineForProduct(productId: string): CartLineSnapshot {
  const read = useCallback(() => readLine(productId), [productId]);

  const [snap, setSnap] = useState<CartLineSnapshot>(() => readLine(productId));

  useEffect(() => {
    const on = () => setSnap(read());
    window.addEventListener("bright_ecom_cart_changed", on);
    window.addEventListener("storage", on);
    return () => {
      window.removeEventListener("bright_ecom_cart_changed", on);
      window.removeEventListener("storage", on);
    };
  }, [read]);

  return snap;
}
