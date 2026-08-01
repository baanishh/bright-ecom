import type { ReactNode } from "react";

/** Route group for the public storefront + member auth. URLs are unchanged: `/`, `/login`, … */
export default function ClientLayout({ children }: { children: ReactNode }) {
  return children;
}
