import type { L } from '@/config/brand';

/* "Build your own box": the customer picks 3–6 products, a box colour and a name printed on the box.
   The box is one cart line (pid `box-custom`) that carries its picks; its price is the picks' total
   minus a tiered discount, and like every FORMETAK box it ships free. */

export type BoxPick = { pid: string; size: string; flavor?: string };
export type CustomBox = { name: string; color: string; picks: BoxPick[] };

export const CUSTOM_BOX_ID = 'box-custom';
export const BOX_MIN = 3;
export const BOX_MAX = 6;
export const BOX_NAME_MAX = 12;

/** discount by number of items in the box */
export const BOX_TIERS = [
  { n: 3, pct: 10 },
  { n: 4, pct: 15 },
  { n: 5, pct: 20 },
];
export const boxPct = (n: number) => [...BOX_TIERS].reverse().find((t) => n >= t.n)?.pct ?? 0;

export function boxQuote(picks: BoxPick[], priceOf: (pid: string, size: string) => number) {
  const full = picks.reduce((s, p) => s + priceOf(p.pid, p.size), 0);
  const pct = boxPct(picks.length);
  const price = pct ? Math.round((full * (1 - pct / 100)) / 5) * 5 : full;
  return { full, pct, price, saved: full - price };
}

export const BOX_COLORS: { id: string; hex: string; name: L }[] = [
  { id: 'volt', hex: '#d6ec1f', name: { ar: 'فولت', en: 'Volt' } },
  { id: 'black', hex: '#1b1b1b', name: { ar: 'أسود', en: 'Black' } },
  { id: 'blue', hex: '#8ea2ff', name: { ar: 'أزرق', en: 'Blue' } },
  { id: 'red', hex: '#e23d5b', name: { ar: 'أحمر', en: 'Red' } },
  { id: 'green', hex: '#3ddc97', name: { ar: 'أخضر', en: 'Green' } },
];
export const boxHex = (id: string) => BOX_COLORS.find((c) => c.id === id)?.hex ?? BOX_COLORS[0].hex;

/** the name is printed in Latin capitals (FORMETAK's label font); Arabic names are printed as typed */
export const cleanBoxName = (s: string) => s.replace(/\s+/g, ' ').slice(0, BOX_NAME_MAX);
