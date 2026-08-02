import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { AuthSession } from "@/lib/auth-client";
import { useCartStore } from "@/store/use-cart-store";

interface AuthState {
  session: AuthSession | null;
  hasHydrated: boolean;

  setHasHydrated: (state: boolean) => void;
  setSession: (session: AuthSession | null) => void;
  clearSession: () => void;
  isAuthenticated: () => boolean;
}

const STORAGE_KEY = "bright_ecom_auth";
const AUTH_META_COOKIE = "bright_ecom_auth_meta";

function syncAuthMetaCookie(session: AuthSession | null): void {
  if (typeof document === "undefined") return;
  if (!session) {
    document.cookie = `${AUTH_META_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
    return;
  }
  const meta = JSON.stringify({ roles: session.user.roles || [] });
  document.cookie = `${AUTH_META_COOKIE}=${encodeURIComponent(meta)}; path=/; max-age=2592000; SameSite=Lax`;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      session: null,
      hasHydrated: false,

      setHasHydrated: (state: boolean) => set({ hasHydrated: state }),

      setSession: (session: AuthSession | null) => {
        syncAuthMetaCookie(session);
        set({ session });
      },

      clearSession: () => {
        syncAuthMetaCookie(null);
        set({ session: null });
        useCartStore.getState().clearCart();
      },

      isAuthenticated: () => {
        return get().session !== null;
      },
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => (typeof window !== "undefined" ? localStorage : (undefined as unknown as Storage))),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
        if (state?.session) {
          syncAuthMetaCookie(state.session);
        }
      },
    },
  ),
);
