"use client";

import { useState } from "react";
import * as React from "react";
import Link from "next/link";
import Script from "next/script";
import { readAuthSession } from "@/lib/auth-client";
import { setProductCartQuantity } from "@/lib/cart/cart-actions";
import { useStorefrontAccess } from "@/lib/storefront-access";
import { useCartQuantityForProduct } from "@/lib/cart/use-cart-quantity";
import { cn } from "@/lib/cn";
import { formatPrice } from "@/lib/format-currency";
import type { CatalogProduct, CatalogProductImage } from "@/lib/catalog/types";
import { toast } from "@/lib/toast";
import { routes } from "@/config/routes";

/** If stock is positive but at or below this number, show the low-stock badge. */
const LOW_STOCK_THRESHOLD = 10;

type StockLevel = "ok" | "low" | "out";

function stockLevel(stock: number): StockLevel {
  if (stock <= 0) return "out";
  if (stock <= LOW_STOCK_THRESHOLD) return "low";
  return "ok";
}

const stockBadgeStyles: Record<StockLevel, string> = {
  ok: "border-emerald-500/35 bg-emerald-500/10 text-emerald-900 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-200",
  low: "border-amber-500/40 bg-amber-500/12 text-amber-950 dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-100",
  out: "border-rose-500/40 bg-rose-500/12 text-rose-950 dark:border-rose-400/35 dark:bg-rose-500/15 dark:text-rose-100",
};

export function ProductDetailView({
  product,
  images,
}: {
  product: CatalogProduct;
  images: CatalogProductImage[];
}) {
  const [selected, setSelected] = useState<string | null>(
    images.find((i) => i.isPrimary)?.imageUrl ?? images[0]?.imageUrl ?? null,
  );
  const [mediaMode, setMediaMode] = useState<"image" | "3d">("image");
  const [cartPending, setCartPending] = useState(false);
  const [descExpanded, setDescExpanded] = useState(false);
  const { canShop, isAdmin } = useStorefrontAccess();
  const inCart = useCartQuantityForProduct(product.id);
  const hasDiscount = typeof product.discountPriceCents === "number" && product.discountPriceCents < product.priceCents;
  const canIncrease = product.stock > 0 && inCart < product.stock;
  const canDecrease = inCart > 0;
  const descriptionText = product.description?.trim() || "No description available.";
  const descriptionLong = descriptionText.length > 220;
  const inventory = stockLevel(product.stock);

  async function changeCartQuantity(delta: number) {
    const session = readAuthSession();
    const next = inCart + delta;
    if (next < 0 || next > product.stock) return;
    setCartPending(true);
    try {
      await setProductCartQuantity(session, product.id, next, product.stock);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not update cart";
      toast.error("Cart update failed", { description: msg });
    } finally {
      setCartPending(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
      <Script type="module" src="https://unpkg.com/@google/model-viewer/dist/model-viewer.min.js" />
      <div className="mb-8 text-sm text-[var(--color-foreground-muted)] sm:mb-10">
        <Link href={routes.home} className="transition hover:text-[var(--color-foreground)]">
          Home
        </Link>
        <span className="mx-2 text-[var(--color-border)]" aria-hidden>
          /
        </span>
        <span className="text-[var(--color-foreground)]">{product.name}</span>
      </div>
      <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-12">
        <section className="space-y-5">
          <div className="w-full overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] text-left shadow-sm shadow-stone-900/5">
            {mediaMode === "3d" && product.model3dUrl ? (
              <div className="h-[460px] bg-black/5">
                {React.createElement("model-viewer", {
                  src: product.model3dUrl,
                  alt: `${product.name} 3D model`,
                  "camera-controls": true,
                  "auto-rotate": true,
                  style: { width: "100%", height: "100%", background: "rgba(0,0,0,0.05)" },
                })}
              </div>
            ) : selected ? (
              <img src={selected} alt={product.name} className="h-[460px] w-full bg-black/5 object-contain" />
            ) : (
              <div className="flex h-[460px] items-center justify-center text-sm text-[var(--color-foreground-muted)]">No image</div>
            )}
          </div>
          {images.length > 0 || product.model3dUrl ? (
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
              {images.map((img) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => {
                    setSelected(img.imageUrl);
                    setMediaMode("image");
                  }}
                  className={`overflow-hidden rounded-lg border transition ${
                    mediaMode === "image" && selected === img.imageUrl
                      ? "border-[var(--color-foreground)] ring-1 ring-[var(--color-foreground)]"
                      : "border-[var(--color-border)]"
                  }`}
                >
                  <img src={img.imageUrl} alt={product.name} className="h-20 w-full object-cover" />
                </button>
              ))}
              {product.model3dUrl ? (
                <button
                  type="button"
                  onClick={() => {
                    setMediaMode("3d");
                  }}
                  className={`flex h-20 w-full items-center justify-center rounded-lg border text-xs font-semibold uppercase tracking-wider transition ${
                    mediaMode === "3d"
                      ? "border-[var(--color-foreground)] bg-[var(--color-foreground)] text-[var(--color-background)]"
                      : "border-[var(--color-border)] bg-[var(--color-muted)] text-[var(--color-foreground)]"
                  }`}
                >
                  3D
                </button>
              ) : null}
            </div>
          ) : null}
          {product.model3dUrl ? (
            <p className="text-xs leading-snug text-[var(--color-foreground-muted)]">Choose an image or 3D tile to preview above.</p>
          ) : null}
        </section>

        <section className="flex flex-col gap-5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-sm shadow-stone-900/5 sm:gap-6 sm:p-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              {product.model3dUrl ? (
                <span className="inline-flex w-fit rounded-full border border-sky-500/35 bg-sky-500/10 px-3 py-1 text-xs font-medium text-sky-950 dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-100">
                  3D preview
                </span>
              ) : null}
              <span
                className={cn(
                  "inline-flex w-fit rounded-full border px-3 py-1 text-xs font-medium tabular-nums",
                  stockBadgeStyles[inventory],
                )}
              >
                {inventory === "out"
                  ? "Out of stock"
                  : inventory === "low"
                    ? `Low stock · ${product.stock} left`
                    : `In stock · ${product.stock} available`}
              </span>
            </div>
            <h1 className="text-3xl font-semibold tracking-tight text-[var(--color-foreground)] sm:text-4xl">{product.name}</h1>
            <div className="rounded-xl border border-[var(--color-border)]/80 bg-[var(--color-muted)]/15 p-4 sm:p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--color-foreground-muted)]">Description</p>
              <p
                className={cn(
                  "mt-2 text-sm leading-relaxed text-[var(--color-foreground-muted)] [overflow-wrap:anywhere]",
                  !descExpanded && descriptionLong && "line-clamp-4",
                )}
              >
                {descriptionText}
              </p>
              {descriptionLong ? (
                <button
                  type="button"
                  onClick={() => setDescExpanded((v) => !v)}
                  className="mt-3 text-xs font-medium text-[var(--color-foreground)] underline-offset-4 hover:underline"
                >
                  {descExpanded ? "Show less" : "Show more"}
                </button>
              ) : null}
            </div>
          </div>

          <div className="border-t border-[var(--color-border)]/60 pt-4">
            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
              {hasDiscount ? (
                <>
                  <span className="text-2xl font-semibold tabular-nums tracking-tight text-[var(--color-foreground)]">
                    {formatPrice(product.discountPriceCents!)}
                  </span>
                  <span className="text-sm tabular-nums text-[var(--color-foreground-muted)] line-through decoration-[var(--color-foreground-muted)]/50">
                    {formatPrice(product.priceCents)}
                  </span>
                </>
              ) : (
                <span className="text-2xl font-semibold tabular-nums tracking-tight text-[var(--color-foreground)]">
                  {formatPrice(product.priceCents)}
                </span>
              )}
              <span className="text-sm text-[var(--color-foreground-muted)]">per unit</span>
            </div>
          </div>

          {isAdmin ? (
            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-muted)]/20 p-4 text-sm text-[var(--color-foreground-muted)]">
              <p>You are signed in as an administrator. Purchasing and cart are available to customer accounts.</p>
              <Link
                href={routes.admin}
                className="mt-3 inline-flex rounded-full bg-[var(--color-foreground)] px-5 py-2 text-sm font-medium text-[var(--color-background)] transition hover:opacity-90"
              >
                Open admin dashboard
              </Link>
            </div>
          ) : canShop ? (
            <div
              className="flex flex-col gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-muted)]/25 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
              aria-busy={cartPending}
            >
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--color-foreground-muted)]">
                Quantity
              </p>
              <div className="flex items-center gap-3 sm:justify-end">
                <div className="inline-grid h-11 shrink-0 grid-cols-[2.75rem_4.5ch_2.75rem] items-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] shadow-sm">
                  <button
                    type="button"
                    disabled={cartPending || product.stock <= 0 || !canDecrease}
                    className="flex h-full w-full items-center justify-center text-base font-medium transition hover:bg-[var(--color-muted)] disabled:opacity-40"
                    aria-label="Decrease quantity in cart"
                    onClick={() => void changeCartQuantity(-1)}
                  >
                    −
                  </button>
                  <span className="text-center text-sm font-semibold tabular-nums tracking-tight text-[var(--color-foreground)]" aria-live="polite">
                    {inCart}
                  </span>
                  <button
                    type="button"
                    disabled={cartPending || product.stock <= 0 || !canIncrease}
                    className="flex h-full w-full items-center justify-center text-base font-medium transition hover:bg-[var(--color-muted)] disabled:opacity-40"
                    aria-label="Increase quantity in cart"
                    onClick={() => void changeCartQuantity(1)}
                  >
                    +
                  </button>
                </div>
                <span
                  className="inline-flex min-w-[4.25rem] justify-start text-xs tabular-nums text-[var(--color-foreground-muted)]"
                  aria-hidden={!cartPending}
                >
                  <span className={cn("transition-opacity duration-150", cartPending ? "opacity-100" : "opacity-0")}>Saving…</span>
                </span>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-muted)]/20 p-4">
              <p className="text-sm text-[var(--color-foreground-muted)]">Sign in with a customer account to add this product to your cart.</p>
              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <Link
                  href={routes.login}
                  className="inline-flex justify-center rounded-full bg-[var(--color-foreground)] px-5 py-2.5 text-sm font-medium text-[var(--color-background)] transition hover:opacity-90"
                >
                  Sign in
                </Link>
                <Link
                  href={routes.signup}
                  className="inline-flex justify-center rounded-full px-5 py-2.5 text-sm font-medium text-[var(--color-foreground)] ring-1 ring-[var(--color-border)] transition hover:bg-[var(--color-muted)]"
                >
                  Create account
                </Link>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
