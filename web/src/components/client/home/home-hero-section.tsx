import Link from "next/link";
import { routes } from "@/config/routes";
import { Container } from "@/components/ui/container";
import { buttonPrimaryClass } from "@/components/ui/button-styles";
import type { CatalogProduct } from "@/lib/catalog/types";
import { HomeHeroRecentProducts } from "@/components/client/home/home-hero-recent-products";

export function HomeHeroSection({ recentProducts }: { recentProducts: CatalogProduct[] }) {
  return (
    <section className="relative overflow-hidden border-b border-[var(--color-border)] bg-[var(--color-background)]">
      <Container className="relative grid gap-10 py-14 sm:py-16 lg:grid-cols-2 lg:items-stretch lg:gap-12 lg:py-20">
        <div className="flex max-w-xl flex-col justify-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--color-foreground-muted)]">Spring collection</p>
          <h1 className="mt-4 text-4xl font-semibold leading-[1.1] tracking-tight text-[var(--color-foreground)] sm:text-5xl lg:text-6xl">
            Elevated essentials for everyday life.
          </h1>
          <p className="mt-6 text-base leading-relaxed text-[var(--color-foreground-muted)] sm:text-lg">
            Honest pricing and live inventory from your catalog.
          </p>
          <div className="mt-8">
            <Link href={routes.shop} className={`${buttonPrimaryClass} inline-flex min-w-[10rem] justify-center text-center`}>
              Shop now
            </Link>
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-md lg:mx-0 lg:max-w-none lg:aspect-[4/5]">
          <HomeHeroRecentProducts products={recentProducts} />
        </div>
      </Container>
    </section>
  );
}
