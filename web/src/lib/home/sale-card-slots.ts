/** Sale cards on home use fixed order slots 1–3. */
export const SALE_CARD_SLOT_COUNT = 3 as const;

export const SALE_CARD_SLOT_OPTIONS: { value: number; label: string }[] = [
  { value: 1, label: "Order 1 — Left" },
  { value: 2, label: "Order 2 — Right" },
  { value: 3, label: "Order 3 — Below (wide)" },
];

export function saleCardSlotLabel(position: number): string {
  const opt = SALE_CARD_SLOT_OPTIONS.find((o) => o.value === position);
  return opt?.label ?? `Order ${position}`;
}

/** One sale card per slot; tie-break by id. */
export function adsByFixedSlot<T extends { id: string; position: number }>(ads: T[]): Map<number, T> {
  const sorted = [...ads].sort((a, b) => a.position - b.position || a.id.localeCompare(b.id));
  const map = new Map<number, T>();
  for (const ad of sorted) {
    const slot = Math.min(SALE_CARD_SLOT_COUNT, Math.max(1, ad.position || 1));
    if (!map.has(slot)) map.set(slot, ad);
  }
  return map;
}
