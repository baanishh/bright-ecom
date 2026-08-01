import Image from "next/image";
import { authHeroImageAlt, authHeroImageSrc, authHeroOverlay } from "@/config/auth-hero";
import { SiteLogo } from "@/components/client/layout/site-logo";
import { cn } from "@/lib/cn";

type AuthHeroImageProps = {
  className?: string;
};

const shellClass =
  "relative w-full min-h-[280px] shrink-0 overflow-hidden bg-stone-200 dark:bg-zinc-900 lg:min-h-screen lg:shrink";

/** Bottom-heavy scrim + corner wash — single layer, fewer repaints than stacked divs. */
function HeroScrim() {
  return (
    <div
      className="pointer-events-none absolute inset-0"
      style={{
        background: [
          "linear-gradient(to top, rgb(0 0 0 / 0.92) 0%, rgb(24 24 27 / 0.55) 52%, rgb(244 244 245 / 0.08) 100%)",
          "linear-gradient(to bottom right, rgb(255 255 255 / 0.12) 0%, transparent 42%, rgb(0 0 0 / 0.38) 100%)",
        ].join(","),
      }}
      aria-hidden
    />
  );
}

function HeroLogoBar() {
  return (
    <div className="absolute inset-x-0 top-0 z-20 flex justify-start p-5 sm:p-7 lg:p-10">
      <SiteLogo
        variant="inverse"
        className="rounded-md outline-none transition hover:opacity-90 focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
      />
    </div>
  );
}

function HeroMarketingCopy() {
  const { kicker, title, description } = authHeroOverlay;
  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-end p-6 sm:p-8 lg:p-12">
      <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-zinc-400">{kicker}</p>
      <h2 className="mt-3 max-w-lg text-balance text-2xl font-semibold leading-tight tracking-tight text-white sm:text-3xl lg:text-4xl">
        {title}
      </h2>
      <p className="mt-4 max-w-md text-pretty text-sm leading-relaxed text-zinc-300 sm:text-base">{description}</p>
      <div className="mt-6 h-px max-w-[4.5rem] bg-gradient-to-r from-white/80 to-zinc-600/60" aria-hidden />
    </div>
  );
}

/** Roofing hero: cover image, scrim, logo, marketing copy (login / signup). */
export function AuthHeroImage({ className }: AuthHeroImageProps) {
  return (
    <section className={cn(shellClass, className)} aria-label="Bright Roofing">
      <Image
        src={authHeroImageSrc}
        alt={authHeroImageAlt}
        fill
        priority
        quality={85}
        sizes="(max-width: 1023px) 100vw, 50vw"
        className="object-cover object-center"
      />
      <HeroScrim />
      <HeroLogoBar />
      <HeroMarketingCopy />
    </section>
  );
}
