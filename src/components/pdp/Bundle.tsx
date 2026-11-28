'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Plus, ShoppingBag } from 'lucide-react';
import type { Product, Size } from '@/data/catalog';
import { useLang } from '@/context/LangContext';
import { useStore } from '@/store/store';
import { cn, EASE } from '@/lib/utils';
import { ProductStage } from '@/components/site/ProductCard';

type Item = { p: Product; size: Size; flavor?: string };

/** "Frequently bought together": current product + its best pair, each toggleable */
export function Bundle({ a, b, onAdd }: { a: Item; b: Item; onAdd: (el: HTMLElement, items: Item[]) => void }) {
  const { t, n, money } = useLang();
  const { priceOf } = useStore();
  const [sel, setSel] = useState([true, true]);
  const items = [a, b];
  const chosen = items.filter((_, i) => sel[i]);
  const total = chosen.reduce((s, it) => s + priceOf(it.p.id, it.size.id), 0);
  const toggle = (i: number) => setSel((s) => s.map((v, j) => (j === i ? !v : v)));

  return (
    <div className="grid grid-cols-1 gap-6 rounded-[2rem] border border-line bg-surface p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,340px)] lg:items-center lg:gap-10 lg:p-8">
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:gap-4">
        {items.map((it, i) => (
          <div key={it.p.id} className="contents">
            {i === 1 && (
              <span className="flex h-9 w-9 items-center justify-center rounded-full border border-line-strong bg-canvas text-ink sm:h-11 sm:w-11">
                <Plus size={18} strokeWidth={2.6} />
              </span>
            )}
            <div className={cn('min-w-0 transition-opacity duration-300', !sel[i] && 'opacity-45')}>
              <div className="relative">
                <Link href={`/product/${it.p.id}`} aria-label={n(it.p.name)} className="block">
                  <ProductStage p={it.p} flavor={it.flavor} className="aspect-[4/5] rounded-[1.4rem]" />
                </Link>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={sel[i]}
                  aria-label={n(it.p.name)}
                  onClick={() => toggle(i)}
                  className={cn('absolute end-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full ring-2 transition-colors', sel[i] ? 'bg-black text-volt ring-black' : 'bg-white/70 text-transparent ring-black/30 backdrop-blur')}
                >
                  <Check size={15} strokeWidth={3} />
                </button>
              </div>
              <p className="mt-2.5 line-clamp-2 text-small font-bold leading-snug text-ink">{n(it.p.name)}</p>
              <p className="text-caption text-muted">
                {n(it.size.label)} · <span className="font-bold text-ink">{money(priceOf(it.p.id, it.size.id))}</span>
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="min-w-0 lg:border-s lg:border-line lg:ps-10">
        <p className="eyebrow">{t('بيتطلبوا مع بعض', 'Frequently bought together')}</p>
        <p className="h-display mt-3 text-[clamp(1.9rem,4vw,2.8rem)] text-ink">{t('كمّل الستاك بتاعك', 'Complete the stack')}</p>
        <div className="mt-5 flex items-end justify-between gap-3 border-t border-line pt-5">
          <span className="text-small text-muted">{t(`الإجمالي (${chosen.length})`, `Total (${chosen.length})`)}</span>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span key={total} initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -12, opacity: 0 }} transition={{ duration: 0.3, ease: EASE }} className="text-[1.6rem] font-extrabold leading-none text-ink">
              {money(total)}
            </motion.span>
          </AnimatePresence>
        </div>
        <button type="button" disabled={!chosen.length} onClick={(e) => onAdd(e.currentTarget, chosen)} className="btn-volt mt-5 w-full py-3.5 text-[1rem]">
          <ShoppingBag size={17} strokeWidth={2.4} />
          {chosen.length === 2 ? t('ضيف الاتنين للسلة', 'Add both to cart') : t('ضيف للسلة', 'Add to cart')}
        </button>
      </div>
    </div>
  );
}
