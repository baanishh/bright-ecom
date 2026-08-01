/**
 * Bases for cross-linking when client (storefront) and admin dev servers run on different ports.
 * Defaults match `npm run dev` (3000) and `npm run dev:admin -w web` (3001).
 */
const clientFromEnv =
  process.env.NEXT_PUBLIC_CLIENT_ORIGIN ?? process.env.NEXT_PUBLIC_CUSTOMER_ORIGIN;

export const publicAppUrls = {
  /** Storefront (client app) origin. */
  clientOrigin: clientFromEnv ?? "http://127.0.0.1:3000",
  adminOrigin: process.env.NEXT_PUBLIC_ADMIN_ORIGIN ?? "http://127.0.0.1:3001",
} as const;
