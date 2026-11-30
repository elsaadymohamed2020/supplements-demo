import type { Product } from './catalog';

/* Packaging + stage colours for the rendered product line (see components/art/ProductArt.tsx).
   `color` = label colour when the product has no flavours; flavours override it. */
export type ArtKind =
  | 'tub' | 'tubXL' | 'pouch' | 'bottle' | 'liquid' | 'shaker' | 'box' | 'watch' | 'belt' | 'straps'
  | 'tee' | 'tank' | 'hoodie' | 'shorts' | 'joggers' | 'leggings'
  | 'gloves' | 'wraps' | 'sleeve' | 'bands' | 'rope' | 'bag' | 'jug';
export type Art = { kind: ArtKind; word: string; sub: string; spec: string; color: string; body?: 'black' | 'white' };

export const ART: Record<string, Art> = {
  'creatine-mono': { kind: 'tub', word: 'CREATINE', sub: 'MONOHYDRATE', spec: '300 G · 60 SERVINGS', color: '#d6ec1f' },
  'creatine-hcl': { kind: 'bottle', word: 'CREATINE', sub: 'HCL CAPSULES', spec: '120 CAPS', color: '#8ea2ff', body: 'white' },
  'whey-isolate': { kind: 'tubXL', word: 'ISO WHEY', sub: '27G PROTEIN', spec: '2 LB · 30 SERVINGS', color: '#6b3f2a' },
  'whey-blend': { kind: 'pouch', word: 'WHEY', sub: 'PROTEIN BLEND', spec: '2 LB · 28 SERVINGS', color: '#6b3f2a' },
  'mass-gainer': { kind: 'pouch', word: 'MASS', sub: 'GAINER 1250', spec: '3 KG · 18 SERVINGS', color: '#6b3f2a', body: 'white' },
  'preworkout-volt': { kind: 'tub', word: 'VOLT', sub: 'PRE-WORKOUT', spec: '30 SERVINGS', color: '#e23d5b' },
  bcaa: { kind: 'tub', word: 'BCAA', sub: '2:1:1 + ELECTROLYTES', spec: '30 SERVINGS', color: '#e8ea3a', body: 'white' },
  'l-carnitine': { kind: 'liquid', word: 'CARNITINE', sub: '3000 MG LIQUID', spec: '500 ML', color: '#ff6a3d' },
  omega3: { kind: 'bottle', word: 'OMEGA-3', sub: 'FISH OIL', spec: '90 SOFTGELS', color: '#f5b301' },
  multivitamin: { kind: 'bottle', word: 'MULTI', sub: 'SPORT VITAMINS', spec: '60 TABLETS', color: '#3ddc97', body: 'white' },
  shaker: { kind: 'shaker', word: 'FORMETAK', sub: 'SHAKER', spec: '700 ML', color: '#111111' },
  straps: { kind: 'straps', word: 'STRAPS', sub: 'LIFTING', spec: 'ONE SIZE', color: '#d6ec1f' },
  belt: { kind: 'belt', word: 'BELT', sub: 'LEATHER', spec: '10 CM', color: '#7a4a2a' },
  smartwatch: { kind: 'watch', word: 'X10', sub: 'SMARTWATCH', spec: '49 MM', color: '#111111' },
  'box-tank': { kind: 'box', word: 'TANK', sub: 'BOX', spec: 'WHEY · CREATINE · SHAKER · STRAPS', color: '#d6ec1f' },
  'box-brother': { kind: 'box', word: 'BROTHER', sub: 'BOX', spec: '2× CREATINE · 2× X10', color: '#8ea2ff' },
  'box-starter': { kind: 'box', word: 'STARTER', sub: 'BOX', spec: 'CREATINE · BCAA · SHAKER', color: '#3ddc97' },
  'box-shred': { kind: 'box', word: 'SHRED', sub: 'BOX', spec: 'PRE · CARNITINE · MULTI', color: '#ff6a3d' },
  'box-custom': { kind: 'box', word: 'YOURS', sub: 'BOX', spec: 'BUILD YOUR OWN', color: '#d6ec1f' },
  // FORMETAK Wear (colour comes from the selected colour option)
  'tee-pump': { kind: 'tee', word: 'FORMETAK', sub: 'PUMP', spec: '', color: '#111111' },
  'tank-stringer': { kind: 'tank', word: 'FORMETAK', sub: 'STRINGER', spec: '', color: '#111111' },
  'tee-compression': { kind: 'tee', word: 'FORMETAK', sub: 'COMPRESSION', spec: '', color: '#111111' },
  'shorts-train': { kind: 'shorts', word: 'FORMETAK', sub: '', spec: '', color: '#111111' },
  joggers: { kind: 'joggers', word: 'FORMETAK', sub: '', spec: '', color: '#111111' },
  hoodie: { kind: 'hoodie', word: 'FORMETAK', sub: '', spec: '', color: '#111111' },
  leggings: { kind: 'leggings', word: 'FORMETAK', sub: '', spec: '', color: '#111111' },
  // gym gear
  gloves: { kind: 'gloves', word: 'FORMETAK', sub: '', spec: '', color: '#111111' },
  wraps: { kind: 'wraps', word: 'FORMETAK', sub: '', spec: '', color: '#111111' },
  'knee-sleeves': { kind: 'sleeve', word: 'FORMETAK', sub: '7MM', spec: '', color: '#111111' },
  bands: { kind: 'bands', word: 'FORMETAK', sub: '', spec: '', color: '#d6ec1f' },
  'jump-rope': { kind: 'rope', word: 'FORMETAK', sub: '', spec: '', color: '#d6ec1f' },
  'gym-bag': { kind: 'bag', word: 'FORMETAK', sub: '', spec: '', color: '#111111' },
  bottle: { kind: 'jug', word: 'FORMETAK', sub: '1 L', spec: '', color: '#111111' },
};

/** apparel & gear whose colour option IS the product colour */
export const COLOR_KINDS: ArtKind[] = ['tee', 'tank', 'hoodie', 'shorts', 'joggers', 'leggings', 'gloves', 'wraps', 'sleeve', 'bag', 'jug'];

export const artOf = (p: Pick<Product, 'id'>): Art => ART[p.id] ?? { kind: 'tub', word: 'FORMETAK', sub: '', spec: '', color: '#d6ec1f' };

/* ---------- colour helpers ---------- */
const clamp = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n));
export function hexToHsl(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16) / 255;
  const g = parseInt(h.slice(2, 4), 16) / 255;
  const b = parseInt(h.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let hh = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    hh = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    hh /= 6;
  }
  return [hh * 360, s, l];
}
export const hsl = (h: number, s: number, l: number, a = 1) => `hsl(${Math.round(h)} ${Math.round(clamp(s) * 100)}% ${Math.round(clamp(l) * 100)}% / ${a})`;
export const shade = (hex: string, dl: number, ds = 0) => {
  const [h, s, l] = hexToHsl(hex);
  return hsl(h, s + ds, l + dl);
};
export const isLight = (hex: string) => hexToHsl(hex)[2] > 0.62;

/** the product's current accent colour (flavour wins) */
export function accentOf(p: Product, flavorId?: string) {
  const a = artOf(p);
  if (p.cat === 'boxes') return a.color;
  if (COLOR_KINDS.includes(a.kind)) return (p.flavors?.find((f) => f.id === flavorId) ?? p.flavors?.[0])?.hex ?? a.color;
  const fl = p.flavors?.find((f) => f.id === flavorId) ?? p.flavors?.[0];
  if (fl && !['black', 'volt', 'orange', 'none'].includes(fl.id) && p.cat !== 'accessories') return fl.hex;
  if (fl && p.cat === 'accessories' && fl.id !== 'black') return fl.hex;
  return a.color;
}

/** colour the studio stage is tinted with: products use their accent; apparel/gear sit on a neutral
    stone backdrop so every colour option (black, volt, white, olive) reads clearly */
export function stageAccentOf(p: Product, flavorId?: string) {
  return COLOR_KINDS.includes(artOf(p).kind) || artOf(p).kind === 'bands' || artOf(p).kind === 'rope' ? '#8f9488' : accentOf(p, flavorId);
}

/** background for the coloured "stage" behind a product (cards, product page) */
export function stageBg(hex: string) {
  const [h, s, l] = hexToHsl(hex);
  // keep stages rich but never neon-white or pitch black, so the dark packaging always reads
  const sat = s < 0.08 ? 0.06 : Math.min(0.85, s * 0.95);
  const base = Math.min(0.62, Math.max(0.3, l));
  return `radial-gradient(120% 90% at 50% 28%, ${hsl(h, sat, base + 0.16)} 0%, ${hsl(h, sat, base)} 45%, ${hsl(h, sat * 0.9, base - 0.16)} 100%)`;
}
