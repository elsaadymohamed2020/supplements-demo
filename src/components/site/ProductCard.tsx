'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Plus, Zap } from 'lucide-react';
import { BRAND } from '@/config/brand';
import type { Product } from '@/data/catalog';
import { accentOf, stageAccentOf } from '@/data/art';
import { useLang } from '@/context/LangContext';
import { useStore } from '@/store/store';
import { cn, EASE } from '@/lib/utils';
import { Stars, useToast } from '@/components/ui';
import { ProductArt, stageStyle } from '@/components/art/ProductArt';
import { flyToCart } from './FlyToCart';

export function Badge({ kind, className }: { kind: NonNullable<Product['badge']>; className?: string }) {
  const { t } = useLang();
  const map = {
    best: { txt: t('الأكثر مبيعًا', 'Best seller'), cls: 'bg-black text-volt' },
    new: { txt: t('جديد', 'New'), cls: 'bg-white text-black' },
    sale: { txt: t('خصم', 'Sale'), cls: 'bg-red text-white' },
    box: { txt: t('بوكس', 'Box'), cls: 'bg-black text-white' },
  } as const;
  return <span className={cn('whitespace-nowrap rounded-full px-2.5 py-1 text-[0.68rem] font-extrabold shadow-sm', map[kind].cls, className)}>{map[kind].txt}</span>;
}

/** coloured studio stage + rendered packaging; used by cards, product page, cart */
export function ProductStage({ p, flavor, className, artClass, children }: { p: Product; flavor?: string; className?: string; artClass?: string; children?: React.ReactNode }) {
  const accent = stageAccentOf(p, flavor);
  return (
    <div className={cn('relative overflow-hidden', className)} style={{ ...stageStyle(accent), transition: 'background 600ms cubic-bezier(.16,1,.3,1)' }}>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/25 to-transparent" />
      <ProductArt p={p} flavor={flavor} className={cn('absolute inset-0 m-auto h-[88%] w-[88%]', artClass)} />
      {children}
    </div>
  );
}

export function ProductCard({ p, i = 0, className }: { p: Product; i?: number; className?: string }) {
  const { n, t, money } = useLang();
  const { addToCart, stockOf, ready } = useStore();
  const toast = useToast();
  const [flavor, setFlavor] = useState(p.flavors?.[0]?.id);
  const btn = useRef<HTMLButtonElement>(null);
  const size = p.sizes[0];
  const out = ready && stockOf(p.id) <= 0;
  const perServing = size.servings ? Math.round(size.price / size.servings) : null;
  const points = Math.floor(size.price * BRAND.pointsPerEGP);
  const off = size.compare ? Math.round((1 - size.price / size.compare) * 100) : 0;

  const add = () => {
    addToCart(p.id, size.id, flavor, 1, false);
    if (btn.current) flyToCart(btn.current, accentOf(p, flavor));
    toast(t('اتضاف للسلة 💪', 'Added to cart 💪'));
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.7, ease: EASE, delay: (i % 4) * 0.07 }}
      className={cn('group relative flex min-w-0 flex-col', className)}
    >
      <div className="relative overflow-hidden rounded-[1.6rem]">
        <Link href={`/product/${p.id}`} aria-label={n(p.name)} className="block">
          <ProductStage p={p} flavor={flavor} className="aspect-[4/5]" artClass="transition-transform duration-700 ease-out group-hover:-translate-y-2 group-hover:scale-[1.05] group-hover:-rotate-2">
            <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
              {p.badge ? <Badge kind={p.badge} /> : <span />}
              {off > 0 && (
                <span className="num rounded-full bg-black/80 px-2 py-1 text-[0.72rem] text-white backdrop-blur" dir="ltr">
                  -{off}%
                </span>
              )}
            </div>
          </ProductStage>
        </Link>
        {/* quick add (desktop hover) */}
        <button
          ref={btn}
          type="button"
          disabled={out}
          onClick={add}
          className="absolute inset-x-3 bottom-3 hidden translate-y-3 items-center justify-center gap-2 rounded-full bg-black/85 py-3 text-small font-bold text-white opacity-0 backdrop-blur-md transition-all duration-300 hover:bg-black focus-visible:translate-y-0 focus-visible:opacity-100 group-hover:translate-y-0 group-hover:opacity-100 disabled:!hidden lg:flex"
        >
          <Plus size={16} /> {t('إضافة سريعة', 'Quick add')} · {money(size.price)}
        </button>
      </div>

      <div className="flex flex-1 flex-col px-1 pt-3.5">
        <div className="flex items-start justify-between gap-2">
          <Link href={`/product/${p.id}`} className="line-clamp-1 text-[1rem] font-extrabold leading-snug text-ink transition-colors hover:text-volt">
            {n(p.name)}
          </Link>
        </div>
        <p className="mt-0.5 line-clamp-1 text-caption text-muted">{n(p.short)}</p>

        <div className="mt-2 flex items-center gap-2">
          {p.flavors && p.flavors.length > 1 && (
            <div className="flex -space-x-1 rtl:space-x-reverse">
              {p.flavors.slice(0, 4).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onMouseEnter={() => setFlavor(f.id)}
                  onClick={() => setFlavor(f.id)}
                  aria-label={n(f.name)}
                  title={n(f.name)}
                  className={cn('h-4 w-4 rounded-full ring-2 transition-transform hover:scale-125', flavor === f.id ? 'z-10 ring-ink' : 'ring-canvas')}
                  style={{ background: f.hex }}
                />
              ))}
            </div>
          )}
          <span className="flex items-center gap-1 text-caption text-muted">
            <Stars value={p.rating} size={11} />
            <span className="num" dir="ltr">
              {p.rating.toFixed(1)}
            </span>
          </span>
        </div>

        <div className="mt-auto flex items-end justify-between gap-2 pt-2.5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2">
              <span className="text-[1.12rem] font-extrabold text-ink">{money(size.price)}</span>
              {size.compare && <span className="text-caption text-subtle line-through">{money(size.compare)}</span>}
            </div>
            <p className="truncate text-[0.7rem] text-muted">
              {perServing ? t(`${perServing} ج.م للحصة`, `EGP ${perServing}/serving`) + ' · ' : ''}
              <span className="text-volt">
                <Zap size={10} className="-mt-0.5 inline" /> +{points}
              </span>
            </p>
          </div>
          <button
            type="button"
            disabled={out}
            onClick={add}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-volt text-on-volt transition-transform duration-300 hover:rotate-90 hover:scale-110 disabled:bg-raised disabled:text-subtle lg:hidden"
            aria-label={out ? t('خلص من المخزن', 'Sold out') : t('إضافة سريعة', 'Quick add')}
          >
            <Plus size={18} strokeWidth={2.6} />
          </button>
        </div>
        {out && <span className="mt-1 text-caption font-bold text-red">{t('خلص من المخزن، هيرجع قريب', 'Sold out, back soon')}</span>}
      </div>
    </motion.article>
  );
}
