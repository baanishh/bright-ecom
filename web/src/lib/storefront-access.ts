"use client";

import { useEffect, useState } from "react";
import {
  canShopOnStorefront,
  isAdminSession,
  readAuthSession,
  type AuthSession,
} from "@/lib/auth-client";

export function useStorefrontAccess(): {
  session: AuthSession | null;
  canShop: boolean;
  isAdmin: boolean;
} {
  const [session, setSession] = useState<AuthSession | null>(() =>
    typeof window !== "undefined" ? readAuthSession() : null,
  );

  useEffect(() => {
    const sync = () => setSession(readAuthSession());
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener("bright_ecom_auth_changed", sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("bright_ecom_auth_changed", sync);
    };
  }, []);

  return {
    session,
    canShop: canShopOnStorefront(session),
    isAdmin: isAdminSession(session),
  };
}
