/**
 * Client- and server-safe API origin (no `next/headers`).
 * Import this from Client Components and shared utilities.
 */
function stripTrailingSlash(s: string) {
  return s.replace(/\/$/, "");
}

export function getApiBaseUrl(): string {
  return stripTrailingSlash(process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:3002");
}
