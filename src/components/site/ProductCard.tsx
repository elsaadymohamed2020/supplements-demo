'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Plus, Zap } from 'lucide-react';
import { BRAND } from '@/config/brand';
import type { Product } from '@/data/catalog';
import { useLang } from '@/context/LangContext';
import { useStore } from '@/store/store';
import { cn, EASE } from '@/lib/utils';
import { Stars, useToast } from '@/components/ui';

export function Badge({ kind, className }: { kind: NonNullable<Product['badge']>; className?: string }) {
  const { t } = useLang();
  const map = {
    best: { txt: t('الأكثر مبيعًا', 'Best seller'), cls: 'bg-volt text-on-volt' },
    new: { txt: t('جديد', 'New'), cls: 'bg-ink text-canvas' },
    sale: { txt: t('خصم', 'Sale'), cls: 'bg-red text-white' },
    box: { txt: t('بوكس', 'Box'), cls: 'bg-gradient-to-l from-volt to-[#9fe11f] text-on-volt' },
  } as const;
  return <span className={cn('whitespace-nowrap rounded-full px-2.5 py-1 text-[0.7rem] font-extrabold', map[kind].cls, className)}>{map[kind].txt}</span>;
}

export function ProductImg({ p, className }: { p: Product; className?: string }) {
  return (
    <div className={cn('relative overflow-hidden bg-raised', className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={p.img} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
    </div>
  );
}

export function ProductCard({ p, i = 0 }: { p: Product; i?: number }) {
  const { n, t, money, num } = useLang();
  const { addToCart, stockOf, ready } = useStore();
  const toast = useToast();
  const size = p.sizes[0];
  const out = ready && stockOf(p.id) <= 0;
  const perServing = size.servings ? Math.round(size.price / size.servings) : null;
  const points = Math.floor(size.price * BRAND.pointsPerEGP);

  return (
    <motion.article
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.6, ease: EASE, delay: (i % 4) * 0.06 }}
      className="group relative flex min-w-0 flex-col overflow-hidden rounded-3xl border border-line bg-surface transition-[border-color,transform] duration-300 hover:-translate-y-1 hover:border-volt/50"
    >
      <Link href={`/product/${p.id}`} className="block" aria-label={n(p.name)}>
        <ProductImg p={p} className="aspect-[4/5]" />
      </Link>
      <div className="pointer-events-none absolute inset-x-3 top-3 flex items-start justify-between gap-2">
        {p.badge ? <Badge kind={p.badge} /> : <span />}
        {size.compare && <span className="num rounded-full bg-red px-2 py-1 text-[0.72rem] text-white" dir="ltr">-{Math.round((1 - size.price / size.compare) * 100)}%</span>}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-center gap-1.5 text-caption text-muted">
          <Stars value={p.rating} size={12} />
          <span className="num" dir="ltr">
            {p.rating.toFixed(1)}
          </span>
          <span>({num(p.reviews)})</span>
        </div>
        <Link href={`/product/${p.id}`} className="line-clamp-2 min-h-[2.6em] text-[0.98rem] font-bold leading-snug text-ink hover:text-volt">
          {n(p.name)}
        </Link>
        <p className="line-clamp-1 text-caption text-subtle">{n(p.short)}</p>

        <div className="mt-auto flex items-end justify-between gap-2 pt-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2">
              <span className="text-[1.15rem] font-extrabold text-ink">{money(size.price)}</span>
              {size.compare && <span className="text-caption text-subtle line-through">{money(size.compare)}</span>}
            </div>
            <p className="truncate text-[0.7rem] text-muted">
              {perServing ? t(`${perServing} ج.م للحصة`, `EGP ${perServing}/serving`) + ' · ' : ''}
              <span className="text-volt">
                <Zap size={10} className="-mt-0.5 inline" /> +{points} {t('نقطة', 'pts')}
              </span>
            </p>
          </div>
          <button
            type="button"
            disabled={out}
            onClick={() => {
              addToCart(p.id, size.id, p.flavors?.[0]?.id, 1, false);
              toast(t('اتضاف للسلة 💪', 'Added to cart 💪'));
            }}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-volt text-on-volt transition-transform duration-300 hover:rotate-90 hover:scale-110 disabled:bg-raised disabled:text-subtle"
            aria-label={out ? t('خلص من المخزن', 'Sold out') : t('إضافة سريعة', 'Quick add')}
          >
            <Plus size={18} strokeWidth={2.6} />
          </button>
        </div>
        {out && <span className="text-caption font-bold text-red">{t('خلص من المخزن، هيرجع قريب', 'Sold out, back soon')}</span>}
      </div>
    </motion.article>
  );
}
