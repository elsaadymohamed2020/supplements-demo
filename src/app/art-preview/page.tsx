'use client';

/* TEMPORARY dev page to eyeball product renders, delete before handing over */
import { PRODUCTS } from '@/data/catalog';
import { accentOf } from '@/data/art';
import { ProductArt, stageStyle } from '@/components/art/ProductArt';

export default function ArtPreview() {
  return (
    <div className="grid grid-cols-2 gap-2 bg-canvas p-2" dir="ltr">
      {PRODUCTS.map((p) => (
        <div key={p.id} className="relative aspect-[4/5] overflow-hidden rounded-2xl" style={stageStyle(accentOf(p))}>
          <ProductArt p={p} className="absolute inset-0 h-full w-full" />
          <span className="absolute start-1 top-1 text-[9px] text-black/60">{p.id}</span>
        </div>
      ))}
    </div>
  );
}
