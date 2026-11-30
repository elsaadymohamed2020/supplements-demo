'use client';

import { Suspense, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, ChevronDown, Search, SlidersHorizontal, X } from 'lucide-react';
import type { L } from '@/config/brand';
import { CATS, GOALS, type CatId, type Goal } from '@/data/catalog';
import { accentOf, stageAccentOf } from '@/data/art';
import { useLang } from '@/context/LangContext';
import { useStore } from '@/store/store';
import { cn, EASE } from '@/lib/utils';
import { Empty, Skeleton } from '@/components/ui';
import { ProductArt } from '@/components/art/ProductArt';
import { ProductCard } from '@/components/site/ProductCard';
import { StageBackdrop } from '@/components/pdp/Stage';
import { BoxArt } from '@/components/box/BoxArt';

const SAMPLE_BOX = [
  { pid: 'whey-isolate', size: '', flavor: 'choc' },
  { pid: 'hoodie', size: '', flavor: 'volt' },
  { pid: 'shaker', size: '', flavor: 'black' },
  { pid: 'creatine-mono', size: '' },
];

type Sort = 'popular' | 'low' | 'high' | 'rating';

const l = (ar: string, en: string): L => ({ ar, en });
const CAT_COPY: Record<CatId | 'all', L> = {
  all: l('كل اللي محتاجه عشان تتمرن صح: مكملات أصلية وملابس رياضية وعدة جيم، متوصلة لحد باب البيت.', 'Everything you need to train right: original supplements, activewear and gym kit, delivered to your door.'),
  creatine: l('أكتر مكمل اتعمل عليه أبحاث للقوة والأداء. ٥ جرام في اليوم وخلاص.', 'The most researched supplement for strength and performance. 5 g a day, that’s it.'),
  protein: l('أيزوليت وبلند بطعوم هتحبها، عشان توصل لهدف البروتين كل يوم.', 'Isolate and blends in flavours you’ll love, to hit your protein target every day.'),
  preworkout: l('طاقة وتركيز وبامب من أول سِت، من غير هبوط بعد التمرين.', 'Energy, focus and pump from the first set, with no crash after.'),
  gainer: l('سعرات نضيفة وبروتين عالي للي جسمه رفيع وعايز يزود.', 'Clean calories and serious protein for hard gainers.'),
  aminos: l('استشفاء وترطيب خلال التمرين وبعده، ورفيقك في التنشيف.', 'Recovery and hydration during and after training, and your cutting sidekick.'),
  health: l('الأساسيات اليومية: فيتامينات وأوميجا ٣ لجسم شغال صح.', 'The daily basics: vitamins and omega-3 for a body that runs right.'),
  apparel: l('FORMETAK Wear: تيشيرتات وهوديز وشورتات وليجن بخامات بتتنفس وطبعة فورمتك.', 'FORMETAK Wear: tees, hoodies, shorts and leggings in breathable fabrics with the FORMETAK print.'),
  accessories: l('جوانتي وركبة وستراب وحزام وشنطة وزجازة: كل عدة التمرين في مكان واحد.', 'Gloves, sleeves, straps, belts, bags and bottles: all your training kit in one place.'),
  boxes: l('بوكسات متجمعة بعناية بسعر أوفر من القطاعي، وشحنها مجاني.', 'Curated boxes for less than buying separately, with free delivery.'),
};

function ShopInner() {
  const { t, n, money, lang } = useLang();
  const { visibleProducts, ready } = useStore();
  const sp = useSearchParams();
  const router = useRouter();
  const catParam = sp.get('cat') as CatId | null;
  const goalParam = sp.get('goal') as Goal | null;
  const cat = catParam && CATS.some((c) => c.id === catParam) ? catParam : null;
  const goal = goalParam && GOALS.some((g) => g.id === goalParam) ? goalParam : null;
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<Sort>('popular');
  const [panel, setPanel] = useState(false);
  const Arrow = lang === 'ar' ? ArrowLeft : ArrowRight;

  const setParam = (k: 'cat' | 'goal', v: string | null) => {
    const p = new URLSearchParams(sp.toString());
    if (v) p.set(k, v);
    else p.delete(k);
    router.replace(`/shop${p.toString() ? `?${p}` : ''}`, { scroll: false });
  };
  const clearAll = () => {
    setQ('');
    router.replace(cat ? `/shop?cat=${cat}` : '/shop', { scroll: false });
  };

  const inCat = useMemo(() => visibleProducts.filter((p) => (!cat || p.cat === cat) && (!goal || p.goals.includes(goal))), [visibleProducts, cat, goal]);
  const list = useMemo(() => {
    let out = inCat;
    const s = q.trim().toLowerCase();
    if (s) {
      out = out.filter((p) => {
        const c = CATS.find((x) => x.id === p.cat);
        return [p.name.ar, p.short.ar, c?.name.ar ?? ''].some((x) => x.includes(s)) || [p.name.en, p.short.en, c?.name.en ?? ''].some((x) => x.toLowerCase().includes(s));
      });
    }
    const price = (p: (typeof out)[number]) => p.sizes[0].price;
    if (sort === 'low') out = [...out].sort((a, b) => price(a) - price(b));
    if (sort === 'high') out = [...out].sort((a, b) => price(b) - price(a));
    if (sort === 'rating') out = [...out].sort((a, b) => b.rating - a.rating);
    if (sort === 'popular') out = [...out].sort((a, b) => b.reviews - a.reviews);
    return out;
  }, [inCat, q, sort]);

  const catObj = cat ? CATS.find((c) => c.id === cat) : undefined;
  const goalObj = goal ? GOALS.find((g) => g.id === goal) : undefined;
  const title = catObj ? n(catObj.name) : goalObj ? n(goalObj.name) : t('كل المنتجات', 'All products');
  const copy = catObj ? n(CAT_COPY[catObj.id]) : goalObj ? n(goalObj.sub) : n(CAT_COPY.all);
  const featured = cat ? [...inCat].sort((a, b) => b.reviews - a.reviews)[0] : undefined;
  const boxes = visibleProducts.filter((p) => p.cat === 'boxes');
  const maxSave = Math.max(0, ...boxes.map((p) => (p.sizes[0].compare ?? p.sizes[0].price) - p.sizes[0].price));
  const tank = boxes.find((p) => p.id === 'box-tank') ?? boxes[0];
  const showPromo = !cat && !goal && !q.trim() && !!tank && list.length > 6;
  const active = (goal ? 1 : 0) + (q.trim() ? 1 : 0) + (sort !== 'popular' ? 1 : 0);

  const sorts: { v: Sort; l: string }[] = [
    { v: 'popular', l: t('الأكثر طلبًا', 'Most popular') },
    { v: 'rating', l: t('الأعلى تقييمًا', 'Top rated') },
    { v: 'low', l: t('السعر: من الأقل', 'Price: low to high') },
    { v: 'high', l: t('السعر: من الأعلى', 'Price: high to low') },
  ];

  const searchBox = (cls?: string) => (
    <label className={cn('relative block', cls)}>
      <Search size={16} className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-subtle" />
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('دوّر على منتج…', 'Search products…')} className="field rounded-full py-2.5 pe-9 ps-10 text-small" aria-label={t('بحث', 'Search')} />
      {q && (
        <button type="button" onClick={() => setQ('')} className="absolute end-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-raised hover:text-ink" aria-label={t('امسح البحث', 'Clear search')}>
          <X size={14} />
        </button>
      )}
    </label>
  );

  const goalChips = GOALS.map((g) => (
    <button key={g.id} type="button" onClick={() => setParam('goal', goal === g.id ? null : g.id)} className={cn('chip shrink-0 py-1 text-caption', goal === g.id && 'chip-on')} aria-pressed={goal === g.id}>
      {n(g.name)}
      {goal === g.id && <X size={12} />}
    </button>
  ));

  const items = list.map((p, i) => ({ kind: 'p' as const, p, i }));
  type Cell = (typeof items)[number] | { kind: 'promo' } | { kind: 'builder' };
  const grid: Cell[] = showPromo ? [...items.slice(0, 5), { kind: 'promo' }, ...items.slice(5)] : cat === 'boxes' && !q ? [{ kind: 'builder' }, ...items] : items;

  return (
    <div className="pb-16">
      {/* ---------- editorial header ---------- */}
      <header className="wrap pb-8 pt-10 lg:pb-12 lg:pt-16">
        <p className="eyebrow">
          <Link href="/shop" className="hover:opacity-80">
            {t('المتجر', 'Shop')}
          </Link>
          {(catObj || goalObj) && (
            <>
              <span className="text-subtle">/</span>
              <span className="text-muted">{title}</span>
            </>
          )}
        </p>
        <AnimatePresence mode="wait" initial={false}>
          <motion.h1 key={title} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.55, ease: EASE }} className="h-display mt-4 break-words text-[clamp(3.2rem,12.5vw,10rem)] text-ink">
            {title}
            {ready && (
              <sup className="num ms-2 align-super text-[0.2em] text-volt" dir="ltr">
                {inCat.length}
              </sup>
            )}
          </motion.h1>
        </AnimatePresence>
        <AnimatePresence mode="wait" initial={false}>
          <motion.p key={copy} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} className="mt-5 max-w-[38rem] text-[1.05rem] leading-relaxed text-muted">
            {copy}
          </motion.p>
        </AnimatePresence>
      </header>

      {/* ---------- featured banner (category view) ---------- */}
      <AnimatePresence initial={false}>
        {featured && (
          <motion.section key={featured.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.6, ease: EASE }} className="wrap pb-8 lg:pb-10">
            <Link href={`/product/${featured.id}`} className="group relative isolate grid grid-cols-1 overflow-hidden rounded-[2rem] sm:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)]">
              <StageBackdrop accent={stageAccentOf(featured, featured.flavors?.[0]?.id)} className="-z-10" />
              <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-black/25 to-transparent" />
              <div className="min-w-0 p-6 text-black sm:p-10 lg:p-14">
                <p className="caps text-[0.7rem] opacity-60">{t('الأكثر طلبًا في القسم', 'Featured in this category')}</p>
                <p className="h-display mt-3 text-[clamp(2rem,5vw,4rem)]">{n(featured.name)}</p>
                <p className="mt-3 max-w-[26rem] text-small font-semibold opacity-75">{n(featured.short)}</p>
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-2 rounded-full bg-black px-5 py-3 text-small font-bold text-white transition-transform duration-300 group-hover:scale-[1.03]">
                    {t('شوف المنتج', 'View product')} <Arrow size={16} />
                  </span>
                  <span className="text-[1.25rem] font-extrabold">{money(featured.sizes[0].price)}</span>
                </div>
              </div>
              <div className="relative h-[250px] sm:h-auto sm:min-h-[340px]">
                <ProductArt p={featured} flavor={featured.flavors?.[0]?.id} className="absolute inset-0 m-auto h-[92%] w-[92%] transition-transform duration-700 ease-out group-hover:-translate-y-2 group-hover:-rotate-3 group-hover:scale-105" />
              </div>
            </Link>
          </motion.section>
        )}
      </AnimatePresence>

      {/* ---------- sticky filter bar ---------- */}
      <div className="sticky top-16 z-30 border-y border-line bg-canvas/[0.88] backdrop-blur-xl lg:top-[72px]">
        <div className="wrap">
          <div className="flex items-center gap-2 py-3">
            <div className="no-scrollbar -ms-4 flex min-w-0 flex-1 items-center gap-2 overflow-x-auto ps-4 sm:-ms-6 sm:ps-6 lg:ms-0 lg:ps-0">
              <button type="button" onClick={() => setParam('cat', null)} className={cn('chip shrink-0', !cat && 'chip-on')} aria-pressed={!cat}>
                {t('الكل', 'All')}
              </button>
              {CATS.map((c) => (
                <button key={c.id} type="button" onClick={() => setParam('cat', cat === c.id ? null : c.id)} className={cn('chip shrink-0', cat === c.id && 'chip-on')} aria-pressed={cat === c.id}>
                  {n(c.name)}
                </button>
              ))}
            </div>
            {searchBox('hidden w-60 shrink-0 lg:block')}
            <label className="relative hidden shrink-0 lg:block">
              <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="field appearance-none rounded-full py-2.5 pe-9 ps-4 text-small" aria-label={t('ترتيب', 'Sort')}>
                {sorts.map((s) => (
                  <option key={s.v} value={s.v}>
                    {s.l}
                  </option>
                ))}
              </select>
              <ChevronDown size={15} className="pointer-events-none absolute end-3.5 top-1/2 -translate-y-1/2 text-subtle" />
            </label>
            <button type="button" onClick={() => setPanel((v) => !v)} aria-expanded={panel} className={cn('relative flex h-10 shrink-0 items-center gap-2 rounded-full border px-3.5 text-small font-bold transition-colors lg:hidden', panel ? 'border-volt text-volt' : 'border-line-strong text-ink')}>
              <SlidersHorizontal size={15} />
              {t('فلتر', 'Filter')}
              {active > 0 && (
                <span className="num flex h-5 min-w-5 items-center justify-center rounded-full bg-volt px-1 text-[0.7rem] text-on-volt" dir="ltr">
                  {active}
                </span>
              )}
            </button>
          </div>

          <div className="no-scrollbar hidden items-center gap-2 overflow-x-auto pb-3 lg:flex">
            <span className="shrink-0 text-caption font-bold text-subtle">{t('الهدف:', 'Goal:')}</span>
            {goalChips}
          </div>

          <AnimatePresence initial={false}>
            {panel && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: EASE }} className="overflow-hidden lg:hidden">
                <div className="space-y-4 border-t border-line pb-4 pt-4">
                  {searchBox()}
                  <div>
                    <p className="mb-2 text-caption font-bold text-subtle">{t('الهدف', 'Goal')}</p>
                    <div className="flex flex-wrap gap-2">{goalChips}</div>
                  </div>
                  <div>
                    <p className="mb-2 text-caption font-bold text-subtle">{t('ترتيب حسب', 'Sort by')}</p>
                    <div className="flex flex-wrap gap-2">
                      {sorts.map((s) => (
                        <button key={s.v} type="button" onClick={() => setSort(s.v)} className={cn('chip py-1 text-caption', sort === s.v && 'chip-on')} aria-pressed={sort === s.v}>
                          {s.l}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* ---------- results ---------- */}
      <div className="wrap">
        <div className="flex flex-wrap items-center gap-2 pb-5 pt-6">
          <p className="me-auto text-small text-muted">{ready ? t(`${list.length} منتج`, `${list.length} products`) : ' '}</p>
          {goalObj && (
            <button type="button" onClick={() => setParam('goal', null)} className="chip py-1 text-caption">
              {n(goalObj.name)} <X size={12} />
            </button>
          )}
          {q.trim() && (
            <button type="button" onClick={() => setQ('')} className="chip py-1 text-caption">
              “{q.trim()}” <X size={12} />
            </button>
          )}
          {(goalObj || q.trim()) && (
            <button type="button" onClick={clearAll} className="text-caption font-bold text-volt underline-offset-4 hover:underline">
              {t('امسح الفلاتر', 'Clear filters')}
            </button>
          )}
        </div>

        {!ready ? (
          <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-4 md:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i}>
                <Skeleton className="aspect-[4/5] rounded-[1.6rem]" />
                <Skeleton className="mt-3.5 h-4 w-3/4" />
                <Skeleton className="mt-2 h-3 w-1/2" />
              </div>
            ))}
          </div>
        ) : list.length === 0 ? (
          <Empty
            icon={<Search size={20} />}
            title={t('مفيش نتايج', 'No results')}
            sub={t('جرّب كلمة تانية أو شيل الفلتر.', 'Try another word or clear the filters.')}
            action={
              <button type="button" onClick={clearAll} className="btn-volt">
                {t('امسح الفلاتر', 'Clear filters')}
              </button>
            }
          />
        ) : (
          <motion.div layout className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-4 md:grid-cols-3 xl:grid-cols-4">
            <AnimatePresence mode="popLayout">
              {grid.map((it) =>
                it.kind === 'builder' ? (
                  <motion.div key="builder" layout initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.35 }} className="col-span-2 min-w-0">
                    <Link href="/box-builder" className="group relative isolate grid h-full min-h-[300px] grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] overflow-hidden rounded-[1.6rem] border border-volt/40 bg-surface">
                      <div className="relative z-10 flex flex-col p-5 sm:p-8">
                        <p className="eyebrow">{t('جديد', 'New')}</p>
                        <p className="h-display mt-3 text-[clamp(1.7rem,4.2vw,3rem)] text-ink">{t('اعمل البوكس بتاعك', 'Build your own box')}</p>
                        <p className="mt-2 text-small text-muted">{t('اختار من 3 لـ 6 منتجات، خصم لحد 20٪، واسمك على البوكس.', 'Pick 3 to 6 products, up to 20% off, your name on the box.')}</p>
                        <span className="btn-volt mt-auto w-fit px-4 py-2.5 text-small">
                          {t('ابدأ دلوقتي', 'Start building')} <Arrow size={15} />
                        </span>
                      </div>
                      <BoxArt picks={SAMPLE_BOX} color="volt" name={t('اسمك', 'YOUR NAME')} small className="h-full min-h-[260px] transition-transform duration-700 group-hover:scale-[1.03]" />
                    </Link>
                  </motion.div>
                ) : it.kind === 'promo' ? (
                  <motion.div key="promo" layout initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.35 }} className="col-span-2 min-w-0">
                    <Link href="/shop?cat=boxes" className="group relative isolate flex h-full min-h-[300px] overflow-hidden rounded-[1.6rem]">
                      <StageBackdrop accent="#d6ec1f" className="-z-10" />
                      <div className="relative z-10 flex max-w-[62%] flex-col p-5 text-black sm:p-8">
                        <p className="caps text-[0.68rem] opacity-60">{t('بوكسات فورمتك', 'Formetak boxes')}</p>
                        <p className="h-display mt-3 text-[clamp(1.7rem,4.2vw,3rem)]">{t(`وفّر لحد ${money(maxSave)}`, `Save up to ${money(maxSave)}`)}</p>
                        <p className="mt-2 text-small font-semibold opacity-70">{t('ستاك كامل في بوكس واحد، وشحنه مجاني.', 'A full stack in one box, delivered free.')}</p>
                        <span className="mt-auto inline-flex w-fit items-center gap-2 rounded-full bg-black px-4 py-2.5 text-small font-bold text-white">
                          {t('شوف البوكسات', 'Shop boxes')} <Arrow size={15} />
                        </span>
                      </div>
                      {tank && <ProductArt p={tank} className="absolute bottom-[4%] end-[-4%] h-[86%] w-[52%] transition-transform duration-700 ease-out group-hover:-translate-y-2 group-hover:-rotate-3 group-hover:scale-105" />}
                    </Link>
                  </motion.div>
                ) : (
                  <motion.div key={it.p.id} layout initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.35 }} className="min-w-0">
                    <ProductCard p={it.p} i={it.i} />
                  </motion.div>
                ),
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </div>
    </div>
  );
}

export default function ShopPage() {
  return (
    <Suspense fallback={<div className="wrap min-h-[60vh] py-20" />}>
      <ShopInner />
    </Suspense>
  );
}
