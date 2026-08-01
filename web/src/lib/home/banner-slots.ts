/** Fixed homepage banner slots (maps to API `position` 1–4). */
export const BANNER_SLOT_COUNT = 4 as const;

export const BANNER_SLOT_OPTIONS: { value: number; label: string }[] = [
  { value: 1, label: "Slot 1 — Primary (wide)" },
  { value: 2, label: "Slot 2" },
  { value: 3, label: "Slot 3" },
  { value: 4, label: "Slot 4 — Full width" },
];

export function bannerSlotLabel(position: number): string {
  const opt = BANNER_SLOT_OPTIONS.find((o) => o.value === position);
  return opt?.label ?? `Slot ${position}`;
}

/** One banner per slot; lower sort tie-breaker by id. */
export function bannersByFixedSlot<T extends { id: string; position: number }>(banners: T[]): Map<number, T> {
  const sorted = [...banners].sort((a, b) => a.position - b.position || a.id.localeCompare(b.id));
  const map = new Map<number, T>();
  for (const b of sorted) {
    const slot = Math.min(BANNER_SLOT_COUNT, Math.max(1, b.position || 1));
    if (!map.has(slot)) map.set(slot, b);
  }
  return map;
}
