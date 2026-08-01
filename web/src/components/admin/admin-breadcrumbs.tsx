"use client";

import Link from "next/link";

type Crumb = {
  label: string;
  href?: string;
};

export function AdminBreadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-4 text-xs text-[var(--color-foreground-muted)]">
      <ol className="flex flex-wrap items-center gap-2">
        {items.map((item, idx) => (
          <li key={`${item.label}-${idx}`} className="flex items-center gap-2">
            {idx > 0 ? <span>/</span> : null}
            {item.href ? (
              <Link href={item.href} className="transition hover:text-[var(--color-foreground)]">
                {item.label}
              </Link>
            ) : (
              <span className="text-[var(--color-foreground)]">{item.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
