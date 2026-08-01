"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { headerNavItems } from "@/config/site";
import { routes } from "@/config/routes";
import { Container } from "@/components/ui/container";
import { SiteLogo } from "@/components/client/layout/site-logo";
import { refreshServerCartInStorage } from "@/lib/cart/cart-actions";
import { getClientCartCount } from "@/lib/cart/client-cart";
import { useStorefrontAccess } from "@/lib/storefront-access";
import { cn } from "@/lib/cn";

export function SiteHeader() {
  const { session, canShop, isAdmin } = useStorefrontAccess();
  const [cartCount, setCartCount] = useState(0);

  useEffect(() => {
    const sync = () => setCartCount(getClientCartCount());
    sync();
    window.addEventListener("bright_ecom_cart_changed", sync);
    window.addEventListener("bright_ecom_auth_changed", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("bright_ecom_cart_changed", sync);
      window.removeEventListener("bright_ecom_auth_changed", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  useEffect(() => {
    if (!canShop || !session?.accessToken) return;
    let cancelled = false;
    void refreshServerCartInStorage(session)
      .then(() => {
        if (!cancelled) setCartCount(getClientCartCount());
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [canShop, session?.accessToken, session?.user?.id]);

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--color-border)] bg-[var(--color-background)]/90 backdrop-blur-md">
      <Container className="flex h-16 items-center justify-between gap-4 sm:h-[4.25rem]">
        <SiteLogo />
        <nav className="hidden items-center gap-8 text-sm font-medium md:flex" aria-label="Primary">
          {headerNavItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-[var(--color-foreground-muted)] transition hover:text-[var(--color-foreground)]"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-3 sm:gap-4">
          <button
            type="button"
            className="hidden rounded-full p-2 text-[var(--color-foreground-muted)] hover:bg-[var(--color-muted)] hover:text-[var(--color-foreground)] sm:block"
            aria-label="Search"
          >
            <SearchIcon className="h-5 w-5" />
          </button>
          {isAdmin ? (
            <Link
              href={routes.admin}
              className="rounded-full px-4 py-2 text-sm font-medium text-[var(--color-foreground)] ring-1 ring-[var(--color-border)] transition hover:bg-[var(--color-muted)]"
            >
              Admin
            </Link>
          ) : null}
          {session && canShop ? (
            <Link
              href={routes.profile}
              className="relative rounded-full p-2 text-[var(--color-foreground)] ring-1 ring-[var(--color-border)] transition hover:bg-[var(--color-muted)]"
              aria-label="Profile"
              title={session.user.name || "Profile"}
            >
              <ProfileIcon className="h-5 w-5" />
            </Link>
          ) : null}
          {!session ? (
            <>
              <Link
                href={routes.signup}
                className="hidden rounded-full px-4 py-2 text-sm font-medium text-[var(--color-foreground-muted)] transition hover:text-[var(--color-foreground)] sm:inline"
              >
                Sign up
              </Link>
              <Link
                href={routes.login}
                className="rounded-full px-4 py-2 text-sm font-medium text-[var(--color-foreground)] ring-1 ring-[var(--color-border)] transition hover:bg-[var(--color-muted)]"
              >
                Sign in
              </Link>
            </>
          ) : null}
          {canShop ? (
            <Link
              href={routes.cart}
              className="relative rounded-full p-2 text-[var(--color-foreground)] hover:bg-[var(--color-muted)]"
              aria-label="Cart"
            >
              <CartIcon className="h-5 w-5" />
              {cartCount > 0 ? (
                <span className="absolute -right-1 -top-1 rounded-full bg-[var(--color-foreground)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--color-background)]">
                  {cartCount}
                </span>
              ) : null}
            </Link>
          ) : null}
        </div>
      </Container>
    </header>
  );
}

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg className={cn(className)} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
    </svg>
  );
}

function CartIcon({ className }: { className?: string }) {
  return (
    <svg className={cn(className)} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <path d="M6 6h15l-1.5 9h-12z" strokeLinejoin="round" />
      <path d="M6 6 5 3H2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="9" cy="20" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="18" cy="20" r="1.5" fill="currentColor" stroke="none" />
    </svg>
  );
}

function ProfileIcon({ className }: { className?: string }) {
  return (
    <svg className={cn(className)} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20c0-3.314 3.134-6 7-6s7 2.686 7 6" strokeLinecap="round" />
    </svg>
  );
}
