import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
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

interface CartState {
  items: ClientCartItem[];
  hasHydrated: boolean;
  
  // Actions
  setHasHydrated: (state: boolean) => void;
  addItem: (item: Omit<ClientCartItem, "quantity">, quantity?: number) => void;
  removeItem: (productId: string) => void;
  setQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  applyServerCart: (cart: ApiCart) => void;
  replaceCart: (items: ClientCartItem[]) => void;
  
  // Selectors/Getters
  getTotalCount: () => number;
  getProductQuantity: (productId: string) => number;
  getProductLineId: (productId: string) => string | undefined;
}

const STORAGE_KEY = "bright_ecom_cart";

function notifyCartChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("bright_ecom_cart_changed"));
  }
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      hasHydrated: false,

      setHasHydrated: (state: boolean) => set({ hasHydrated: state }),

      addItem: (item, quantity = 1) => {
        const qtyToAdd = Math.max(1, quantity);
        set((state) => {
          const idx = state.items.findIndex((it) => it.productId === item.productId);
          let updated: ClientCartItem[];
          if (idx >= 0) {
            updated = [...state.items];
            updated[idx] = {
              ...updated[idx],
              quantity: updated[idx].quantity + qtyToAdd,
            };
          } else {
            updated = [...state.items, { ...item, quantity: qtyToAdd }];
          }
          return { items: updated };
        });
        notifyCartChanged();
      },

      removeItem: (productId: string) => {
        set((state) => ({
          items: state.items.filter((it) => it.productId !== productId),
        }));
        notifyCartChanged();
      },

      setQuantity: (productId: string, quantity: number) => {
        set((state) => {
          if (quantity < 1) {
            return { items: state.items.filter((it) => it.productId !== productId) };
          }
          const idx = state.items.findIndex((it) => it.productId === productId);
          if (idx < 0) return state;
          const updated = [...state.items];
          updated[idx] = { ...updated[idx], quantity };
          return { items: updated };
        });
        notifyCartChanged();
      },

      clearCart: () => {
        set({ items: [] });
        notifyCartChanged();
      },

      applyServerCart: (cart: ApiCart) => {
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
        set({ items });
        notifyCartChanged();
      },

      replaceCart: (items: ClientCartItem[]) => {
        set({ items });
        notifyCartChanged();
      },

      getTotalCount: () => {
        return get().items.reduce((sum, item) => sum + item.quantity, 0);
      },

      getProductQuantity: (productId: string) => {
        const item = get().items.find((it) => it.productId === productId);
        return item?.quantity ?? 0;
      },

      getProductLineId: (productId: string) => {
        const item = get().items.find((it) => it.productId === productId);
        return item?.lineId;
      },
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => (typeof window !== "undefined" ? localStorage : (undefined as unknown as Storage))),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);
