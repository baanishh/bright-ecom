import Link from "next/link";
import { footerColumns, footerLegalNote, siteBrand } from "@/config/site";
import { Container } from "@/components/ui/container";
import { SiteLogo } from "@/components/client/layout/site-logo";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-[var(--color-border)] bg-[var(--color-surface)]">
      <Container className="py-14">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-1">
            <SiteLogo />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-[var(--color-foreground-muted)]">
              {siteBrand.tagline}
            </p>
          </div>
          {footerColumns.map((col) => (
            <div key={col.title}>
              <h3 className="text-xs font-semibold uppercase tracking-widest text-[var(--color-foreground)]">
                {col.title}
              </h3>
              <ul className="mt-4 space-y-3">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-sm text-[var(--color-foreground-muted)] transition hover:text-[var(--color-foreground)]"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-[var(--color-border)] pt-8 text-xs text-[var(--color-foreground-muted)] sm:flex-row sm:items-center">
          <p>
            © {new Date().getFullYear()} {siteBrand.name} {siteBrand.suffix}. All rights reserved.
          </p>
          <p className="max-w-md text-left sm:text-right">{footerLegalNote}</p>
        </div>
      </Container>
    </footer>
  );
}
