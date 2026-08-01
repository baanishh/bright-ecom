import type { ReactNode } from "react";
import { SiteFooter } from "@/components/client/layout/site-footer";
import { SiteHeader } from "@/components/client/layout/site-header";

export default function ShopLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </>
  );
}
