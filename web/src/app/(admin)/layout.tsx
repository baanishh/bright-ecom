import type { ReactNode } from "react";

/** Back-office route group. URLs under `/admin`, … — separate from the client storefront. */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return <div className="flex min-h-screen flex-col bg-[var(--color-background)] text-[var(--color-foreground)]">{children}</div>;
}
