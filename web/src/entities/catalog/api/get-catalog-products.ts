/**
 * Compatibility shim — catalog fetching lives in `@/lib/catalog/get-catalog-products`.
 * Prefer importing from `@/lib/catalog/get-catalog-products` in new code.
 */
export { getCatalogProducts } from "@/lib/catalog/get-catalog-products";
