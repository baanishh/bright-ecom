"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { HomeBanner } from "@/lib/home/get-home-content";

function sortBanners(banners: HomeBanner[]) {
  return [...banners].sort((a, b) => a.position - b.position || a.id.localeCompare(b.id));
}

function BannerSlide({ banner }: { banner: HomeBanner }) {
  const inner = (
    <article className="group relative h-[8.25rem] w-full overflow-hidden rounded-xl border border-[var(--color-border)] shadow-md shadow-stone-900/8 sm:h-[9.25rem] md:h-[10rem]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={banner.imageUrl}
        alt={banner.title}
        className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-[1.02]"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-black/78 via-black/48 to-black/10 sm:from-black/72 sm:via-black/38 sm:to-transparent" />
      <div className="relative flex h-full items-center px-5 py-3 text-left text-white sm:px-8 sm:py-3.5 md:pl-10 md:pr-14">
        <div className="flex min-w-0 max-w-[min(100%,17.5rem)] flex-col gap-1.5 sm:max-w-xs sm:gap-2 md:max-w-md">
          {banner.subtitle ? (
            <p className="text-[9px] font-semibold uppercase tracking-[0.22em] text-white/72 sm:text-[10px]">{banner.subtitle}</p>
          ) : null}
          <p className="text-lg font-semibold leading-snug tracking-tight sm:text-xl md:text-[1.3rem] md:leading-snug">{banner.title}</p>
          {banner.description ? (
            <p className="line-clamp-2 text-[11px] leading-relaxed text-white/80 sm:text-xs md:text-[13px]">{banner.description}</p>
          ) : null}
          {banner.ctaHref ? (
            <span className="mt-0.5 inline-flex w-fit rounded-full bg-white px-3.5 py-1.5 text-[11px] font-medium text-black shadow-sm transition group-hover:bg-white/92 sm:mt-1 sm:px-4 sm:text-xs">
              {banner.ctaLabel || "Shop now"}
            </span>
          ) : null}
        </div>
      </div>
    </article>
  );

  return banner.ctaHref ? (
    <Link
      href={banner.ctaHref}
      className="block h-full outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-foreground)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-background)]"
    >
      {inner}
    </Link>
  ) : (
    inner
  );
}

const AUTO_MS = 5500;

export function HomeBannerStrip({ banners }: { banners: HomeBanner[] }) {
  const sorted = useMemo(() => sortBanners(banners), [banners]);
  const [index, setIndex] = useState(0);
  const count = sorted.length;

  const go = useCallback(
    (delta: number) => {
      if (count <= 0) return;
      setIndex((i) => (i + delta + count) % count);
    },
    [count],
  );

  useEffect(() => {
    if (count <= 1) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => go(1), AUTO_MS);
    return () => window.clearInterval(id);
  }, [count, go]);

  useEffect(() => {
    if (index >= count) setIndex(0);
  }, [count, index]);

  if (count === 0) return null;

  return (
    <section className="border-y border-[var(--color-border)]/80 bg-[var(--color-muted)]/15 py-4 sm:py-5">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative">
          {count > 1 ? (
            <>
              <button
                type="button"
                onClick={() => go(-1)}
                className="absolute left-1.5 top-1/2 z-10 hidden h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-black/45 text-sm text-white backdrop-blur-sm transition hover:bg-black/60 sm:flex md:left-2"
                aria-label="Previous banner"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={() => go(1)}
                className="absolute right-1.5 top-1/2 z-10 hidden h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-black/45 text-sm text-white backdrop-blur-sm transition hover:bg-black/60 sm:flex md:right-2"
                aria-label="Next banner"
              >
                ›
              </button>
            </>
          ) : null}

          <div className="overflow-hidden rounded-xl">
            <div
              className="flex transition-transform duration-500 ease-out motion-reduce:transition-none"
              style={{ transform: `translateX(-${index * 100}%)` }}
            >
              {sorted.map((banner) => (
                <div key={banner.id} className="w-full shrink-0">
                  <BannerSlide banner={banner} />
                </div>
              ))}
            </div>
          </div>

          {count > 1 ? (
            <div className="mt-2.5 flex justify-center gap-1.5" role="tablist" aria-label="Banner slides">
              {sorted.map((b, i) => (
                <button
                  key={b.id}
                  type="button"
                  role="tab"
                  aria-selected={i === index}
                  onClick={() => setIndex(i)}
                  className={`h-1.5 rounded-full transition ${i === index ? "w-6 bg-[var(--color-foreground)]" : "w-1.5 bg-[var(--color-foreground-muted)]/40 hover:bg-[var(--color-foreground-muted)]/60"}`}
                  aria-label={`Go to banner ${i + 1}`}
                />
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
