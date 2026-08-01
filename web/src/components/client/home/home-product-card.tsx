"use client";

import Link from "next/link";
import type { CatalogProduct } from "@/lib/catalog/types";
import { productCardGradient, productInitials } from "@/lib/catalog/product-card-visual";
import { formatPrice } from "@/lib/format-currency";
import { cn } from "@/lib/cn";
import { routes } from "@/config/routes";
import { addToCart } from "@/lib/cart/cart-actions";
import { readAuthSession } from "@/lib/auth-client";
import { useStorefrontAccess } from "@/lib/storefront-access";
import { useCartQuantityForProduct } from "@/lib/cart/use-cart-quantity";
import { toast } from "@/lib/toast";

export type HomeProductCardProps = {
  product: CatalogProduct;
};

export function HomeProductCard({ product }: HomeProductCardProps) {
  const slug = product.slug ?? product.sku;
  const detailsHref = `/products/${encodeURIComponent(slug)}`;
  const { canShop, isAdmin } = useStorefrontAccess();
  const cartQty = useCartQuantityForProduct(product.id);
  const hasDiscount =
    typeof product.discountPriceCents === "number" && product.discountPriceCents < product.priceCents;

  return (
    <li className="group relative flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-[var(--color-border)]/70 bg-[var(--color-surface)]/95 backdrop-blur transition duration-300 hover:-translate-y-1 hover:border-[var(--color-foreground)]/20 hover:shadow-xl hover:shadow-stone-900/10">
      <Link
        href={detailsHref}
        className="absolute inset-0 z-[1] rounded-2xl outline-none ring-inset focus-visible:ring-2 focus-visible:ring-[var(--color-foreground)] focus-visible:ring-offset-0"
        aria-label={`View ${product.name}`}
      />
      <div className="relative z-[2] flex flex-1 flex-col pointer-events-none">
        <div className="relative aspect-[4/4.7] overflow-hidden" style={{ background: productCardGradient(product.id) }}>
          {product.primaryImageUrl ? (
            <img
              src={product.primaryImageUrl}
              alt={product.name}
              className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.06]"
            />
          ) : (
            <span className="absolute inset-0 flex items-center justify-center text-3xl font-semibold tracking-tight text-white/90 drop-shadow-sm">
              {productInitials(product.name)}
            </span>
          )}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/35 via-black/10 to-transparent" />
          {product.isFeatured ? (
            <span className="absolute left-3 top-3 rounded-full bg-[var(--color-foreground)] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--color-background)] shadow">
              Featured
            </span>
          ) : null}
          {hasDiscount ? (
            <span className="absolute left-3 top-12 rounded-full bg-rose-500 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white shadow">
              Sale
            </span>
          ) : null}
          {product.model3dUrl ? (
            <span className="absolute right-3 top-3 rounded-full border border-white/50 bg-black/55 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white backdrop-blur">
              3D
            </span>
          ) : null}
        </div>
        <div className="flex flex-1 flex-col p-4">
          <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--color-foreground-muted)]">
            {slug}
          </span>
          <h3 className="mt-1 line-clamp-1 text-base font-semibold tracking-tight text-[var(--color-foreground)] sm:text-[1.05rem]">{product.name}</h3>
          <p className="mt-1.5 line-clamp-2 flex-1 text-[13px] leading-relaxed text-[var(--color-foreground-muted)]">
            {product.description || "—"}
          </p>
          <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--color-border)]/80 pt-3">
            <div className="flex flex-wrap items-baseline gap-2">
              {hasDiscount ? (
                <>
                  <span className="text-base font-semibold text-[var(--color-foreground)]">
                    {formatPrice(product.discountPriceCents!)}
                  </span>
                  <span className="text-xs text-[var(--color-foreground-muted)] line-through">
                    {formatPrice(product.priceCents)}
                  </span>
                </>
              ) : (
                <span className="text-base font-semibold text-[var(--color-foreground)]">
                  {formatPrice(product.priceCents)}
                </span>
              )}
            </div>
            <span
              className={cn(
                "rounded-full px-2 py-1 text-[10px] font-medium",
                product.stock > 0
                  ? "bg-emerald-100/80 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300"
                  : "bg-rose-100/80 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300",
              )}
            >
              {product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}
            </span>
          </div>
          <div className="mt-3">
            {isAdmin ? (
              <Link
                href={routes.admin}
                className="relative z-[3] block w-full rounded-xl border border-[var(--color-border)] py-2 text-center text-xs font-medium text-[var(--color-foreground)] transition hover:bg-[var(--color-muted)]/80 pointer-events-auto"
              >
                Manage in admin
              </Link>
            ) : canShop && cartQty > 0 ? (
              <div className="relative z-[3] flex flex-col gap-2 pointer-events-auto">
                <p className="text-center text-xs font-medium text-[var(--color-foreground-muted)]">
                  {cartQty} in bag — adjust in cart
                </p>
                <Link
                  href={routes.cart}
                  className="w-full rounded-xl border border-[var(--color-border)] py-2 text-center text-xs font-medium text-[var(--color-foreground)] transition hover:bg-[var(--color-muted)]/80"
                >
                  View cart
                </Link>
              </div>
            ) : canShop ? (
              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={() => {
                  void (async () => {
                    try {
                      await addToCart(
                        {
                          productId: product.id,
                          slug,
                          name: product.name,
                          priceCents: product.discountPriceCents ?? product.priceCents,
                          imageUrl: product.primaryImageUrl ?? null,
                        },
                        1,
                        readAuthSession(),
                      );
                      toast.success("Added to cart", { description: product.name });
                    } catch (err) {
                      const msg = err instanceof Error ? err.message : "Could not add to cart";
                      toast.error("Add to cart failed", { description: msg });
                    }
                  })();
                }}
                className={cn(
                  "relative z-[3] w-full rounded-xl py-2 text-center text-xs font-medium transition pointer-events-auto",
                  product.stock > 0
                    ? "bg-[var(--color-foreground)] text-[var(--color-background)] hover:opacity-90"
                    : "cursor-not-allowed bg-[var(--color-muted)] text-[var(--color-foreground-muted)]",
                )}
              >
                {product.stock > 0 ? "Add to bag" : "Unavailable"}
              </button>
            ) : (
              <Link
                href={routes.login}
                className={cn(
                  "relative z-[3] block w-full rounded-xl py-2 text-center text-xs font-medium transition pointer-events-auto",
                  product.stock > 0
                    ? "ring-1 ring-[var(--color-border)] text-[var(--color-foreground)] hover:bg-[var(--color-muted)]/80"
                    : "cursor-not-allowed bg-[var(--color-muted)] text-[var(--color-foreground-muted)]",
                )}
                aria-disabled={product.stock <= 0}
                onClick={(e) => product.stock <= 0 && e.preventDefault()}
              >
                {product.stock > 0 ? "Sign in to add" : "Unavailable"}
              </Link>
            )}
          </div>
        </div>
      </div>
    </li>
  );
}
