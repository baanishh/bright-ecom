import type { ReactNode } from "react";

/** Shared `/admin` URL segment; child route groups add dashboard chrome vs auth-only layout. */
export default function AdminSegmentLayout({ children }: { children: ReactNode }) {
  return children;
}
