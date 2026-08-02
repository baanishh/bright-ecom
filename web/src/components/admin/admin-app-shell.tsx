"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { routes } from "@/config/routes";
import { publicAppUrls } from "@/config/public-urls";
import { clearAuthSession, readAuthSession } from "@/lib/auth-client";
import { cn } from "@/lib/cn";

type NavItem = {
  href: string;
  label: string;
  disabled?: boolean;
};

const nav: NavItem[] = [
  { href: routes.admin, label: "Dashboard" },
  { href: routes.adminUsers, label: "Users" },
  { href: routes.adminCategories, label: "Categories" },
  { href: routes.adminProducts, label: "Products" },
  { href: routes.adminContent, label: "Home Content" },
  { href: `${routes.admin}#orders`, label: "Orders", disabled: true },
];

export function AdminAppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const session = readAuthSession();
  const profileImageUrl = session?.user?.profileImageUrl ?? null;
  const profileInitial = (session?.user?.name || session?.user?.email || "A")
    .trim()
    .charAt(0)
    .toUpperCase();

  function handleSignOut() {
    clearAuthSession();
    router.push(routes.adminLogin);
    router.refresh();
  }

  return (
    <div className="flex min-h-screen w-full bg-[var(--color-background)] text-[var(--color-foreground)]">
      <aside className="hidden min-h-screen w-60 shrink-0 border-r border-[var(--color-border)] bg-[var(--color-surface)] lg:flex lg:flex-col">
        <div className="flex h-14 items-center border-b border-[var(--color-border)] px-5">
          <Link
            href={routes.admin}
            className="text-sm font-semibold tracking-tight text-[var(--color-foreground)] outline-none transition hover:opacity-80 focus-visible:ring-2 focus-visible:ring-[var(--color-foreground)]/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-surface)]"
          >
            Bright Admin
          </Link>
        </div>
        <nav className="flex flex-1 flex-col gap-0.5 p-3" aria-label="Admin">
          {nav.map((item) => {
            const active =
              !item.disabled && pathname === item.href.split("#")[0];
            const className = cn(
              "rounded-lg px-3 py-2.5 text-sm font-medium transition outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-foreground)]/50",
              item.disabled
                ? "cursor-not-allowed text-[var(--color-foreground-muted)]/50"
                : active
                  ? "bg-[var(--color-muted)] text-[var(--color-foreground)]"
                  : "text-[var(--color-foreground-muted)] hover:bg-[var(--color-muted)] hover:text-[var(--color-foreground)]",
            );
            return item.disabled ? (
              <span key={item.label} className={className}>
                {item.label}
                <span className="ml-1 text-[10px] font-normal uppercase text-[var(--color-foreground-muted)]/60">
                  Soon
                </span>
              </span>
            ) : (
              <Link key={item.href} href={item.href} className={className}>
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-(--color-border) p-3">
          <button
            type="button"
            onClick={handleSignOut}
            className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-[var(--color-foreground-muted)] transition hover:bg-[var(--color-muted)] hover:text-[var(--color-foreground)]"
          >
            Sign out
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-[var(--color-border)] bg-[var(--color-background)]/90 px-4 backdrop-blur sm:px-6">
          <Link
            href={routes.admin}
            className="text-sm font-semibold text-(--color-foreground) lg:hidden"
          >
            Bright Admin
          </Link>
          <span className="hidden text-xs font-medium uppercase tracking-wider text-[var(--color-foreground-muted)] lg:inline">
            Operations
          </span>
          <div className="flex items-center gap-3">
            <a
              href={publicAppUrls.clientOrigin}
              className="text-sm text-(--color-foreground-muted) transition hover:text-[var(--color-foreground)]"
              target="_blank"
              rel="noreferrer"
            >
              Open storefront
            </a>
            <Link
              href={routes.adminProfile}
              className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] text-xs font-semibold text-[var(--color-foreground)] transition hover:bg-[var(--color-muted)]"
              aria-label="Open profile"
            >
              {profileImageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={profileImageUrl}
                  alt="Profile"
                  className="h-full w-full object-cover"
                />
              ) : (
                profileInitial
              )}
            </Link>
          </div>
        </header>
        <div className="flex-1 overflow-auto">{children}</div>
      </div>
    </div>
  );
}
