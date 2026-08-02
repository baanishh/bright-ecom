import { routes } from "@/config/routes";

export const siteBrand = {
  name: "Bright",
  suffix: "Store",
  tagline: "Curated essentials with reliable inventory. Built as a clean full-stack commerce reference.",
} as const;

export const headerNavItems = [
  { href: routes.home, label: "Home" },
  { href: routes.shop, label: "Shop" },
  { href: `${routes.shop}?featured=1`, label: "Featured" },
] as const;

export const footerColumns = [
  {
    title: "Shop",
    links: [
      { href: "/#featured", label: "New arrivals" },
      { href: "/#collection", label: "All products" },
      { href: "/#featured", label: "Best sellers" },
    ],
  },
  {
    title: "Help",
    links: [
      { href: "#", label: "Shipping" },
      { href: "#", label: "Returns" },
      { href: "#", label: "Contact" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "#", label: "About" },
      { href: "#", label: "Careers" },
      { href: "#", label: "Privacy" },
    ],
  },
] as const;

export const footerLegalNote = "Bright Star E-Commerce reference implementation.";

