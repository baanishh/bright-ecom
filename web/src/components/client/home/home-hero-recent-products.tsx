"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { CatalogProduct } from "@/lib/catalog/types";
import { formatPrice } from "@/lib/format-currency";

/** Same visual language as sale/ad cards: image, left-to-right gradient, bottom copy + pill CTA. */
export function HomeHeroRecentProducts({ products }: { products: CatalogProduct[] }) {
  const items = useMemo(() => products.slice(0, 5), [products]);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (items.length <= 1) return;
    const id = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % items.length);
    }, 4000);
    return () => window.clearInterval(id);
  }, [items.length]);

  const active = items[activeIndex];
  if (!active) {
    return (
      <article className="relative flex min-h-[min(70vw,22rem)] w-full items-end overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] sm:min-h-[24rem] lg:min-h-0 lg:h-full">
        <div className="absolute inset-0 bg-gradient-to-r from-black/50 via-black/20 to-transparent" />
        <div className="relative p-5 text-white sm:p-6">
          <p className="text-lg font-semibold sm:text-xl">New arrivals</p>
          <p className="mt-1 text-sm text-white/85">Add products in admin to showcase them here.</p>
        </div>
      </article>
    );
  }

  const price = typeof active.discountPriceCents === "number" ? active.discountPriceCents : active.priceCents;
  const href = `/products/${encodeURIComponent(active.slug ?? active.sku)}`;
  const rawDesc = active.description?.trim() ?? "";
  const blurb = rawDesc.length > 120 ? `${rawDesc.slice(0, 120)}…` : rawDesc || null;

  return (
    <article className="relative h-full min-h-[min(70vw,22rem)] w-full overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-sm sm:min-h-[24rem] lg:min-h-0">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={active.primaryImageUrl || "/roof.png"}
        alt={active.name}
        className="absolute inset-0 h-full w-full object-cover transition duration-500"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-black/65 via-black/30 to-transparent" />
      <div className="absolute inset-0 flex flex-col justify-end p-5 text-white sm:p-6">
        <p className="text-lg font-semibold sm:text-xl">{active.name}</p>
        <p className="mt-1 text-sm font-medium text-white/90">{formatPrice(price)}</p>
        {blurb ? <p className="mt-2 line-clamp-2 text-sm text-white/85">{blurb}</p> : null}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <Link
            href={href}
            className="inline-flex rounded-full border border-white/70 bg-white/10 px-3 py-1.5 text-xs font-medium backdrop-blur-sm transition hover:bg-white/20"
          >
            View product
          </Link>
          {items.length > 1 ? (
            <div className="flex gap-1.5" role="tablist" aria-label="Promoted products">
              {items.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === activeIndex}
                  onClick={() => setActiveIndex(idx)}
                  className={`h-1.5 rounded-full transition ${idx === activeIndex ? "w-6 bg-white" : "w-2 bg-white/45"}`}
                  aria-label={`Show product ${idx + 1}`}
                />
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </article>
  );
}
