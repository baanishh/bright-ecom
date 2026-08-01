import Link from "next/link";
import { routes } from "@/config/routes";
import { siteBrand } from "@/config/site";
import { cn } from "@/lib/cn";

export type SiteLogoProps = {
  variant?: "default" | "inverse";
  className?: string;
};

export function SiteLogo({ variant = "default", className }: SiteLogoProps) {
  const isInverse = variant === "inverse";
  return (
    <Link
      href={routes.home}
      className={cn("group flex items-baseline gap-0.5 font-semibold tracking-tight", className)}
    >
      <span className={cn("text-lg", isInverse ? "text-white" : "text-[var(--color-foreground)]")}>
        {siteBrand.name}
      </span>
      <span
        className={cn(
          "text-lg font-light",
          isInverse ? "text-white/70" : "text-[var(--color-foreground-muted)]",
        )}
      >
        {siteBrand.suffix}
      </span>
    </Link>
  );
}
