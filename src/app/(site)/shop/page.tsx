'use client';

import { Suspense, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { CATS, GOALS, type CatId, type Goal } from '@/data/catalog';
import { useLang } from '@/context/LangContext';
import { useStore } from '@/store/store';
import { cn } from '@/lib/utils';
import { Empty, Skeleton } from '@/components/ui';
import { ProductCard } from '@/components/site/ProductCard';

type Sort = 'popular' | 'low' | 'high' | 'rating';

function ShopInner() {
  const { t, n } = useLang();
  const { visibleProducts, ready } = useStore();
  const sp = useSearchParams();
  const router = useRouter();
  const cat = (sp.get('cat') as CatId | null) ?? null;
  const goal = (sp.get('goal') as Goal | null) ?? null;
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<Sort>('popular');

  const setParam = (k: 'cat' | 'goal', v: string | null) => {
    const p = new URLSearchParams(sp.toString());
    if (v) p.set(k, v);
    else p.delete(k);
    router.replace(`/shop${p.toString() ? `?${p}` : ''}`, { scroll: false });
  };

  const list = useMemo(() => {
    let l = visibleProducts.filter((p) => (!cat || p.cat === cat) && (!goal || p.goals.includes(goal)));
    if (q.trim()) {
      const s = q.trim().toLowerCase();
      l = l.filter((p) => p.name.ar.includes(s) || p.name.en.toLowerCase().includes(s) || p.short.ar.includes(s) || p.short.en.toLowerCase().includes(s));
    }
    const price = (p: (typeof l)[number]) => p.sizes[0].price;
    if (sort === 'low') l = [...l].sort((a, b) => price(a) - price(b));
    if (sort === 'high') l = [...l].sort((a, b) => price(b) - price(a));
    if (sort === 'rating') l = [...l].sort((a, b) => b.rating - a.rating);
    if (sort === 'popular') l = [...l].sort((a, b) => b.reviews - a.reviews);
    return l;
  }, [visibleProducts, cat, goal, q, sort]);

  const title = cat ? n(CATS.find((c) => c.id === cat)!.name) : goal ? n(GOALS.find((g) => g.id === goal)!.name) : t('كل المنتجات', 'All products');

  return (
    <div className="wrap pb-10 pt-8 lg:pt-12">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-3">{t('المتجر', 'Shop')}</p>
          <motion.h1 key={title} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="h-display text-[clamp(2.4rem,7vw,4.6rem)] text-ink">
            {title}
          </motion.h1>
        </div>
        <div className="flex w-full items-center gap-2 sm:w-auto">
          <label className="relative flex-1 sm:w-72">
            <Search size={16} className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-subtle" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('دوّر على منتج…', 'Search products…')} className="field rounded-full py-2.5 ps-10" />
          </label>
          <label className="relative">
            <SlidersHorizontal size={15} className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-subtle" />
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="field appearance-none rounded-full py-2.5 pe-4 ps-9 text-small" aria-label={t('ترتيب', 'Sort')}>
              <option value="popular">{t('الأكثر طلبًا', 'Most popular')}</option>
              <option value="rating">{t('الأعلى تقييمًا', 'Top rated')}</option>
              <option value="low">{t('السعر: من الأقل', 'Price: low to high')}</option>
              <option value="high">{t('السعر: من الأعلى', 'Price: high to low')}</option>
            </select>
          </label>
        </div>
      </div>

      <div className="no-scrollbar -mx-4 mb-3 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
        <button type="button" onClick={() => setParam('cat', null)} className={cn('chip', !cat && 'chip-on')}>
          {t('الكل', 'All')}
        </button>
        {CATS.map((c) => (
          <button key={c.id} type="button" onClick={() => setParam('cat', cat === c.id ? null : c.id)} className={cn('chip', cat === c.id && 'chip-on')}>
            {n(c.name)}
          </button>
        ))}
      </div>
      <div className="no-scrollbar -mx-4 mb-8 flex items-center gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
        <span className="shrink-0 text-caption font-bold text-subtle">{t('الهدف:', 'Goal:')}</span>
        {GOALS.map((g) => (
          <button key={g.id} type="button" onClick={() => setParam('goal', goal === g.id ? null : g.id)} className={cn('chip py-1 text-caption', goal === g.id && 'chip-on')}>
            {n(g.name)}
            {goal === g.id && <X size={12} />}
          </button>
        ))}
      </div>

      {!ready ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="aspect-[4/6]" />
          ))}
        </div>
      ) : list.length === 0 ? (
        <Empty icon={<Search size={20} />} title={t('مفيش نتايج', 'No results')} sub={t('جرّب كلمة تانية أو شيل الفلتر.', 'Try another word or clear the filters.')} />
      ) : (
        <>
          <p className="mb-4 text-small text-muted">{t(`${list.length} منتج`, `${list.length} products`)}</p>
          <motion.div layout className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <AnimatePresence mode="popLayout">
              {list.map((p, i) => (
                <motion.div key={p.id} layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.3 }}>
                  <ProductCard p={p} i={i} />
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        </>
      )}
    </div>
  );
}

export default function ShopPage() {
  return (
    <Suspense fallback={<div className="wrap py-20" />}>
      <ShopInner />
    </Suspense>
  );
}
