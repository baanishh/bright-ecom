import Link from "next/link";
import type { HomeAd } from "@/lib/home/get-home-content";
import { adsByFixedSlot } from "@/lib/home/sale-card-slots";

function SaleCard({ ad, wide }: { ad: HomeAd; wide?: boolean }) {
  const minH = wide ? "min-h-[13rem] sm:min-h-[15rem]" : "min-h-[15rem] sm:min-h-[17rem]";
  const body = (
    <article
      className={`relative overflow-hidden rounded-3xl border border-[var(--color-border)]/80 bg-[var(--color-surface)] shadow-md shadow-stone-900/5 transition duration-300 group-hover:-translate-y-1 group-hover:shadow-xl group-hover:shadow-stone-900/10 ${minH}`}
    >
      <span className="absolute left-4 top-4 z-[3] rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-neutral-900 shadow-sm">
        Offer
      </span>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={ad.imageUrl}
        alt={ad.title}
        className={`absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]`}
      />
      <div className="absolute inset-0 z-[1] bg-gradient-to-t from-black/85 via-black/35 to-black/10" />
      <div className="relative z-[2] flex min-h-[inherit] flex-col justify-end p-5 sm:p-6 md:p-7">
        <p className="text-xl font-semibold tracking-tight text-white sm:text-2xl">{ad.title}</p>
        {ad.description ? <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/80">{ad.description}</p> : null}
        {ad.ctaHref ? (
          <span className="mt-4 inline-flex w-fit rounded-full bg-white px-4 py-2 text-xs font-semibold text-neutral-900 shadow-sm transition group-hover:bg-white/95 sm:text-sm">
            {ad.ctaLabel || "Shop the deal"}
          </span>
        ) : null}
      </div>
    </article>
  );
  return ad.ctaHref ? (
    <Link
      href={ad.ctaHref}
      className="group block h-full outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-foreground)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-background)]"
    >
      {body}
    </Link>
  ) : (
    body
  );
}

/** Fixed slots 1–2 side by side, slot 3 full width below. */
export function HomeSalesStrip({ ads }: { ads: HomeAd[] }) {
  if (ads.length === 0) return null;
  const bySlot = adsByFixedSlot(ads);
  const a1 = bySlot.get(1);
  const a2 = bySlot.get(2);
  const a3 = bySlot.get(3);

  if (!a1 && !a2 && !a3) return null;

  return (
    <section className="border-t border-[var(--color-border)]/60 bg-[var(--color-muted)]/10 py-10 sm:py-14">
      <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--color-foreground-muted)]">Limited time</p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--color-foreground)] sm:text-3xl">Offers &amp; highlights</h2>
          </div>
        </div>
        {a1 || a2 ? (
          <div className="grid gap-5 md:grid-cols-2 md:items-stretch">
            {a1 ? <SaleCard ad={a1} /> : null}
            {a2 ? <SaleCard ad={a2} /> : null}
          </div>
        ) : null}
        {a3 ? <SaleCard ad={a3} wide /> : null}
      </div>
    </section>
  );
}
