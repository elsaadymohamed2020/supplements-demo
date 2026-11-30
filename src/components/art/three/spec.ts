import { PRODUCTS, type Product } from '@/data/catalog';
import { accentOf, artOf } from '@/data/art';
import type { ModelSpec } from './models';

/** which baked render file represents this product + flavour */
export function renderKey(p: Product, flavor?: string) {
  if (p.cat === 'boxes' || !p.flavors?.length) return `${p.id}__default`;
  const f = p.flavors.find((x) => x.id === flavor) ?? p.flavors[0];
  return `${p.id}__${f.id}`;
}

/* what's inside each FORMETAK box (shown standing in the open box) */
const BOX_CONTENTS: Record<string, [string, string?][]> = {
  'box-tank': [['whey-isolate', 'choc'], ['shaker', 'volt'], ['creatine-mono', 'none']],
  'box-brother': [['creatine-mono', 'none'], ['creatine-mono', 'blue'], ['smartwatch', 'black']],
  'box-starter': [['creatine-mono', 'none'], ['bcaa', 'lemon'], ['shaker', 'black']],
  'box-shred': [['preworkout-volt', 'punch'], ['l-carnitine'], ['multivitamin']],
  'box-custom': [['whey-isolate', 'choc'], ['bottle', 'volt'], ['creatine-mono', 'none']],
};

export function specOf(p: Product, flavor?: string): ModelSpec {
  const a = artOf(p);
  const fl = p.flavors?.find((x) => x.id === flavor) ?? p.flavors?.[0];
  if (p.cat === 'boxes' && BOX_CONTENTS[p.id]) {
    return {
      kind: 'box',
      accent: a.color,
      word: a.word,
      sub: a.sub,
      spec: a.spec,
      contents: BOX_CONTENTS[p.id].map(([id, f]) => specOf(PRODUCTS.find((x) => x.id === id)!, f)),
    };
  }
  return {
    kind: a.kind,
    accent: accentOf(p, flavor),
    word: a.word,
    sub: a.sub,
    spec: a.spec,
    body: a.body,
    lid: a.kind === 'shaker' ? (fl?.id === 'volt' ? '#d6ec1f' : '#111111') : a.kind === 'watch' ? (fl?.id === 'orange' ? '#f97316' : '#1a1a1a') : undefined,
  };
}

/** every render the studio bakes */
export function allRenderJobs(products: Product[]) {
  const jobs: { key: string; p: Product; flavor?: string }[] = [];
  for (const p of products) {
    if (p.cat === 'boxes' || !p.flavors?.length) jobs.push({ key: renderKey(p), p });
    else for (const f of p.flavors) jobs.push({ key: renderKey(p, f.id), p, flavor: f.id });
  }
  return jobs;
}
