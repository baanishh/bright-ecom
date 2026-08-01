"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { routes } from "@/config/routes";
import { canShopOnStorefront, isAdminSession, readAuthSession, type AuthSession } from "@/lib/auth-client";
import { apiClearCart, apiGetCart, apiRemoveCartItem, apiUpdateCartItem } from "@/lib/cart/api-cart";
import { applyServerCart, clearClientCart, getClientCart, getClientCartCount, type ClientCartItem } from "@/lib/cart/client-cart";
import { formatPrice } from "@/lib/format-currency";
import { cn } from "@/lib/cn";
import { toast } from "@/lib/toast";

function lineTotalCents(line: ClientCartItem): number {
  return line.priceCents * line.quantity;
}

export function CartPageView() {
  const router = useRouter();
  const [session, setSession] = useState<AuthSession | null>(null);
  const [items, setItems] = useState<ClientCartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);

  const refreshLocal = useCallback(() => {
    setItems(getClientCart());
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      const s = readAuthSession();
      setSession(s);

      if (isAdminSession(s)) {
        router.replace(routes.admin);
        if (!cancelled) setLoading(false);
        return;
      }

      if (!canShopOnStorefront(s)) {
        clearClientCart();
        if (!cancelled) {
          refreshLocal();
          setLoading(false);
        }
        return;
      }

      try {
        const cart = await apiGetCart(s!);
        if (!cancelled) applyServerCart(cart);
      } catch {
        if (!cancelled) toast.error("Could not load cart", { description: "Try again in a moment." });
      } finally {
        if (!cancelled) {
          refreshLocal();
          setLoading(false);
        }
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [router, refreshLocal]);

  const subtotalCents = useMemo(() => items.reduce((sum, it) => sum + lineTotalCents(it), 0), [items]);

  async function remove(line: ClientCartItem) {
    const s = readAuthSession();
    if (s?.accessToken && line.lineId) {
      setPending(true);
      try {
        const cart = await apiRemoveCartItem(s, line.lineId);
        applyServerCart(cart);
        refreshLocal();
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Remove failed";
        toast.error("Could not remove item", { description: msg });
      } finally {
        setPending(false);
      }
      return;
    }
    refreshLocal();
  }

  async function changeQty(line: ClientCartItem, next: number) {
    if (next < 1) {
      await remove(line);
      return;
    }
    const s = readAuthSession();
    if (s?.accessToken) {
      if (!line.lineId) {
        toast.error("Syncing cart…", { description: "Refresh the page and try again." });
        return;
      }
      setPending(true);
      try {
        const cart = await apiUpdateCartItem(s, line.lineId, next);
        applyServerCart(cart);
        refreshLocal();
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Update failed";
        toast.error("Could not update quantity", { description: msg });
      } finally {
        setPending(false);
      }
      return;
    }
    refreshLocal();
  }

  async function clearAll() {
    const s = readAuthSession();
    if (!canShopOnStorefront(s)) return;
    setPending(true);
    try {
      const cart = await apiClearCart(s!);
      applyServerCart(cart);
      refreshLocal();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not clear cart";
      toast.error("Clear cart failed", { description: msg });
    } finally {
      setPending(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center text-sm text-[var(--color-foreground-muted)]">
        Loading cart…
      </div>
    );
  }

  if (!canShopOnStorefront(session)) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--color-foreground)]">Sign in to use your cart</h1>
        <p className="mt-2 text-sm text-[var(--color-foreground-muted)]">
          You can browse the store without an account. Create an account or sign in to save items and check out.
        </p>
        <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
          <Link
            href={routes.login}
            className="inline-flex rounded-full bg-[var(--color-foreground)] px-6 py-2.5 text-sm font-medium text-[var(--color-background)] transition hover:opacity-90"
          >
            Sign in
          </Link>
          <Link
            href={routes.signup}
            className="inline-flex rounded-full px-6 py-2.5 text-sm font-medium text-[var(--color-foreground)] ring-1 ring-[var(--color-border)] transition hover:bg-[var(--color-muted)]"
          >
            Create account
          </Link>
        </div>
        <Link href={routes.shop} className="mt-6 inline-block text-sm text-[var(--color-foreground-muted)] underline-offset-4 hover:text-[var(--color-foreground)] hover:underline">
          Continue shopping
        </Link>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--color-foreground)]">Your cart is empty</h1>
        <p className="mt-2 text-sm text-[var(--color-foreground-muted)]">Add items from the shop to see them here.</p>
        <Link
          href={routes.shop}
          className="mt-8 inline-flex rounded-full bg-[var(--color-foreground)] px-6 py-2.5 text-sm font-medium text-[var(--color-background)] transition hover:opacity-90"
        >
          Continue shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-12">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-[var(--color-foreground)]">Cart</h1>
          <p className="mt-1 text-sm text-[var(--color-foreground-muted)]">
            {getClientCartCount()} {getClientCartCount() === 1 ? "item" : "items"} · Saved to your account
          </p>
        </div>
        <button
          type="button"
          onClick={() => void clearAll()}
          disabled={pending}
          className="text-sm font-medium text-rose-600 underline-offset-4 hover:underline disabled:opacity-50 dark:text-rose-400"
        >
          Clear cart
        </button>
      </div>

      <ul className="mt-8 divide-y divide-[var(--color-border)] rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]">
        {items.map((line) => (
          <li key={`${line.lineId ?? "g"}-${line.productId}`} className="flex gap-4 p-4 sm:p-5">
            <Link
              href={`/products/${encodeURIComponent(line.slug)}`}
              className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-muted)]"
            >
              {line.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={line.imageUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                <span className="flex h-full items-center justify-center text-xs text-[var(--color-foreground-muted)]">
                  No image
                </span>
              )}
            </Link>
            <div className="min-w-0 flex-1">
              <Link
                href={`/products/${encodeURIComponent(line.slug)}`}
                className="font-medium text-[var(--color-foreground)] hover:underline"
              >
                {line.name}
              </Link>
              <p className="mt-1 text-sm text-[var(--color-foreground-muted)]">{formatPrice(line.priceCents)} each</p>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <div className="inline-flex items-center rounded-full border border-[var(--color-border)] bg-[var(--color-background)]">
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => void changeQty(line, line.quantity - 1)}
                    className="px-3 py-1.5 text-sm transition hover:bg-[var(--color-muted)] disabled:opacity-40"
                  >
                    −
                  </button>
                  <span className="min-w-[2rem] px-2 text-center text-sm">{line.quantity}</span>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => void changeQty(line, line.quantity + 1)}
                    className="px-3 py-1.5 text-sm transition hover:bg-[var(--color-muted)] disabled:opacity-40"
                  >
                    +
                  </button>
                </div>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => void remove(line)}
                  className="text-sm text-[var(--color-foreground-muted)] underline-offset-4 hover:text-[var(--color-foreground)] hover:underline"
                >
                  Remove
                </button>
              </div>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-sm font-semibold text-[var(--color-foreground)]">{formatPrice(lineTotalCents(line))}</p>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-8 flex flex-col gap-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-muted)]/20 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm text-[var(--color-foreground-muted)]">Subtotal</p>
          <p className="text-2xl font-semibold text-[var(--color-foreground)]">{formatPrice(subtotalCents)}</p>
        </div>
        <Link
          href={routes.shop}
          className={cn(
            "inline-flex justify-center rounded-full px-6 py-2.5 text-sm font-medium transition",
            "ring-1 ring-[var(--color-border)] text-[var(--color-foreground)] hover:bg-[var(--color-muted)]",
          )}
        >
          Continue shopping
        </Link>
      </div>
    </div>
  );
}
