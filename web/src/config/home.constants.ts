/** DOM `id` values for in-page anchors (keep in sync with nav `href` hashes in `config/site.ts`). */
export const homeSectionIds = {
  collection: "collection",
  featured: "featured",
} as const;

export const homeTrustStripItems = [
  { title: "Free shipping", body: "On orders over ₹5,999" },
  { title: "Easy returns", body: "30-day policy" },
  { title: "Secure checkout", body: "Encrypted payments" },
] as const;
