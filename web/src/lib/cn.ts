/**
 * Joins class names (clsx-like). No external deps so Next always resolves this module.
 * For conflicting Tailwind utilities in one string, prefer a single conditional expression.
 */
export type ClassValue =
  | string
  | number
  | bigint
  | boolean
  | null
  | undefined
  | ClassValue[]
  | Record<string, boolean | null | undefined>;

function pushParts(out: string[], input: ClassValue): void {
  if (input == null || input === false) return;
  if (typeof input === "string" || typeof input === "number" || typeof input === "bigint") {
    const s = String(input).trim();
    if (s) out.push(s);
    return;
  }
  if (Array.isArray(input)) {
    for (const item of input) pushParts(out, item);
    return;
  }
  if (typeof input === "object") {
    for (const [key, value] of Object.entries(input)) {
      if (value) pushParts(out, key);
    }
  }
}

export function cn(...inputs: ClassValue[]): string {
  const out: string[] = [];
  for (const input of inputs) pushParts(out, input);
  return out.join(" ");
}
