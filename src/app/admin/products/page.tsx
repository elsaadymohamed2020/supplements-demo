'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { ChevronDown, EyeOff, Minus, Package, PackagePlus, PackageX, Plus, RotateCcw, TrendingUp, TriangleExclamationPoint } from 'lucide-react';
import { useLang } from '@/context/LangContext';
import { CATS, MIN_STOCK, productById, type CatId, type Product } from '@/data/catalog';
import { cn, todayISO } from '@/lib/utils';
import { useStore } from '@/store/store';
import { Empty, Pill, Switch, useToast } from '@/components/ui';
import { lastDays, ordersBetween, unitsByProduct } from '@/components/admin/format';
import { CountTabs, fadeUp, Ltr, PageHead, PageSkeleton, SearchBox, Stat, Thumb } from '@/components/admin/kit';

type F = 'all' | 'low' | 'out' | 'hidden';

export default function ProductsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Products />
    </Suspense>
  );
}

function PriceInput({ value, onCommit, label }: { value: number; onCommit: (v: number) => void; label: string }) {
  const { t } = useLang();
  const [v, setV] = useState(String(value));
  const [focus, setFocus] = useState(false);
  useEffect(() => {
    if (!focus) setV(String(value));
  }, [value, focus]);
  const commit = () => {
    const x = Math.round(Number(v));
    if (Number.isFinite(x) && x > 0 && x !== value) onCommit(x);
    else setV(String(value));
  };
  return (
    <span className="relative inline-flex items-center">
      <input
        inputMode="numeric"
        dir="ltr"
        aria-label={label}
        value={v}
        onChange={(e) => setV(e.target.value.replace(/[^\d]/g, '').slice(0, 6))}
        onFocus={(e) => {
          setFocus(true);
          e.currentTarget.select();
        }}
        onBlur={() => {
          setFocus(false);
          commit();
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur();
          if (e.key === 'Escape') {
            setV(String(value));
            e.currentTarget.blur();
          }
        }}
        className="num h-9 w-[104px] rounded-xl border border-line-strong bg-inset pe-12 ps-3 text-start text-small text-ink outline-none transition-colors focus:border-volt"
      />
      <span className="pointer-events-none absolute end-3 text-[0.68rem] text-subtle">{t('ج.م', 'EGP')}</span>
    </span>
  );
}

function ProductCard({ p, i, sold }: { p: Product; i: number; sold?: { units: number; revenue: number } }) {
  const { s, stockOf, setStock, setPrice, toggleProduct } = useStore();
  const { t, n, money, num } = useLang();
  const toast = useToast();
  const q = stockOf(p.id);
  const hidden = s.hiddenProducts.includes(p.id);
  const base = productById(p.id)!;
  const cat = CATS.find((c) => c.id === p.cat);

  return (
    <motion.article {...fadeUp(i)} layout className={cn('card flex min-w-0 flex-col p-4 transition-opacity', hidden && 'opacity-60')}>
      <div className="flex gap-3.5">
        <Thumb src={p.img} alt={n(p.name)} className="h-[76px] w-[76px]" rounded="rounded-2xl" />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="line-clamp-2 text-small font-bold leading-5 text-ink">{n(p.name)}</h3>
              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                <span className="text-caption text-subtle">{cat ? n(cat.name) : p.cat}</span>
                {hidden && (
                  <Pill tone="mute">
                    <EyeOff size={10} /> {t('مخفي', 'Hidden')}
                  </Pill>
                )}
              </div>
            </div>
            <Switch
              on={!hidden}
              label={t('ظاهر في المتجر', 'Visible on store')}
              onChange={() => {
                toggleProduct(p.id);
                toast(hidden ? t('المنتج ظهر في المتجر', 'Product is visible') : t('المنتج اتخفى من المتجر', 'Product hidden from store'));
              }}
            />
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-caption text-muted">
            <TrendingUp size={12} className="text-volt" />
            <span className="num text-ink">{num(sold?.units ?? 0)}</span> {t('قطعة في ٣٠ يوم', 'sold in 30d')}
            <span className="text-subtle">·</span>
            <span className="num">{money(sold?.revenue ?? 0)}</span>
          </div>
        </div>
      </div>

      {/* sizes / prices */}
      <ul className="mt-4 space-y-2 border-t border-line pt-3.5">
        {p.sizes.map((z) => {
          const orig = base.sizes.find((x) => x.id === z.id)?.price ?? z.price;
          const edited = s.prices[`${p.id}:${z.id}`] != null && z.price !== orig;
          return (
            <li key={z.id} className="flex items-center justify-between gap-2">
              <span className="min-w-0 truncate text-small text-muted">{n(z.label)}</span>
              <span className="flex shrink-0 items-center gap-1.5">
                {edited && (
                  <button
                    type="button"
                    onClick={() => {
                      setPrice(p.id, z.id, orig);
                      toast(t('رجع للسعر الأصلي', 'Price restored'));
                    }}
                    title={t(`السعر الأصلي ${orig}`, `Original ${orig}`)}
                    className="flex h-7 w-7 items-center justify-center rounded-full text-subtle hover:bg-raised hover:text-ink"
                  >
                    <RotateCcw size={12} />
                  </button>
                )}
                {z.compare && <span className="num hidden text-caption text-subtle line-through sm:inline">{num(z.compare)}</span>}
                <PriceInput
                  value={z.price}
                  label={`${n(p.name)} ${n(z.label)}`}
                  onCommit={(v) => {
                    setPrice(p.id, z.id, v);
                    toast(t(`السعر اتحدث: ${money(v)}`, `Price updated: ${money(v)}`));
                  }}
                />
              </span>
            </li>
          );
        })}
      </ul>

      {/* stock */}
      <div className="mt-auto pt-4">
        <div className="flex items-center justify-between gap-2 rounded-2xl bg-inset p-2">
          <div className="flex items-center gap-1">
            <button type="button" onClick={() => setStock(p.id, q - 1)} disabled={q === 0} aria-label={t('قلّل', 'Decrease')} className="flex h-8 w-8 items-center justify-center rounded-full border border-line-strong text-ink hover:border-ink disabled:opacity-30">
              <Minus size={14} />
            </button>
            <motion.span key={q} initial={{ scale: 1.25, opacity: 0.4 }} animate={{ scale: 1, opacity: 1 }} className={cn('num w-11 text-center text-[1.15rem]', q === 0 ? 'text-red' : q < MIN_STOCK ? 'text-warn' : 'text-ink')}>
              {q}
            </motion.span>
            <button type="button" onClick={() => setStock(p.id, q + 1)} aria-label={t('زوّد', 'Increase')} className="flex h-8 w-8 items-center justify-center rounded-full border border-line-strong text-ink hover:border-ink">
              <Plus size={14} />
            </button>
          </div>
          <div className="flex min-w-0 items-center gap-2">
            {q === 0 ? <Pill tone="red">{t('خلصان', 'Out')}</Pill> : q < MIN_STOCK ? <Pill tone="warn">{t('قليل', 'Low')}</Pill> : <Pill tone="ok">{t('متوفر', 'In stock')}</Pill>}
            <button
              type="button"
              onClick={() => {
                setStock(p.id, q + 20);
                toast(t(`+٢٠ قطعة · ${n(p.name)}`, `+20 units · ${n(p.name)}`));
              }}
              className="btn-dark h-8 shrink-0 px-2.5 py-0 text-[0.74rem]"
            >
              <PackagePlus size={13} /> <Ltr>+20</Ltr>
            </button>
          </div>
        </div>
      </div>
    </motion.article>
  );
}

function Products() {
  const sp = useSearchParams();
  const { ready, s, products, stockOf } = useStore();
  const { t, n, num } = useLang();
  const init = sp.get('filter');
  const [f, setF] = useState<F>(init === 'low' || init === 'out' || init === 'hidden' ? init : 'all');
  const [cat, setCat] = useState<'all' | CatId>('all');
  const [q, setQ] = useState('');

  const sold = useMemo(() => {
    if (!ready) return new Map<string, { units: number; revenue: number }>();
    const today = todayISO();
    return unitsByProduct(ordersBetween(s.orders, lastDays(30, today)[0], today));
  }, [ready, s.orders]);

  if (!ready) return <PageSkeleton />;

  const isLow = (id: string) => stockOf(id) < MIN_STOCK && stockOf(id) > 0;
  const isOut = (id: string) => stockOf(id) === 0;
  const isHidden = (id: string) => s.hiddenProducts.includes(id);
  const k = q.trim().toLowerCase();
  const base = products.filter((p) => (cat === 'all' || p.cat === cat) && (!k || p.name.ar.includes(k) || p.name.en.toLowerCase().includes(k) || p.id.includes(k)));
  const list = base.filter((p) => (f === 'all' ? true : f === 'low' ? stockOf(p.id) < MIN_STOCK : f === 'out' ? isOut(p.id) : isHidden(p.id)));
  const units = products.reduce((a, p) => a + stockOf(p.id), 0);

  return (
    <>
      <PageHead
        eyebrow={
          <>
            <Package size={13} /> {t('المتجر', 'Store')}
          </>
        }
        title={t('المنتجات', 'Products')}
        sub={t('عدّل الأسعار والمخزون مباشرة. التغيير بيظهر في المتجر على طول.', 'Edit prices and stock inline. Changes show on the store instantly.')}
      />

      <motion.div {...fadeUp(1)} className="mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Stat label={t('منتج', 'Products')} value={num(products.length)} Icon={Package} />
        <Stat label={t('قطعة في المخزن', 'Units in stock')} value={num(units)} Icon={PackagePlus} tone="volt" />
        <Stat label={t('مخزون قليل', 'Low stock')} value={num(products.filter((p) => isLow(p.id)).length)} Icon={TriangleExclamationPoint} tone="warn" />
        <Stat label={t('خلصان', 'Out of stock')} value={num(products.filter((p) => isOut(p.id)).length)} Icon={PackageX} tone="red" />
      </motion.div>

      <motion.div {...fadeUp(2)} className="mb-3 flex flex-col gap-3 sm:flex-row">
        <SearchBox value={q} onChange={setQ} placeholder={t('دوّر على منتج', 'Search products')} className="flex-1" />
        <label className="relative sm:w-56">
          <select value={cat} onChange={(e) => setCat(e.target.value as 'all' | CatId)} className="field h-11 appearance-none py-0 pe-9 text-small">
            <option value="all">{t('كل الأقسام', 'All categories')}</option>
            {CATS.map((c) => (
              <option key={c.id} value={c.id}>
                {n(c.name)}
              </option>
            ))}
          </select>
          <ChevronDown size={15} className="pointer-events-none absolute end-3.5 top-1/2 -translate-y-1/2 text-subtle" />
        </label>
      </motion.div>
      <motion.div {...fadeUp(3)} className="mb-4">
        <CountTabs<F>
          id="prod"
          value={f}
          onChange={setF}
          items={[
            { k: 'all', label: t('الكل', 'All'), count: base.length },
            { k: 'low', label: t('قليل وخلصان', 'Low & out'), count: base.filter((p) => stockOf(p.id) < MIN_STOCK).length },
            { k: 'out', label: t('خلصان', 'Out'), count: base.filter((p) => isOut(p.id)).length },
            { k: 'hidden', label: t('مخفي', 'Hidden'), count: base.filter((p) => isHidden(p.id)).length },
          ]}
        />
      </motion.div>

      {list.length ? (
        <div className="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-2 2xl:grid-cols-3">
          {list.map((p, i) => (
            <ProductCard key={p.id} p={p} i={i} sold={sold.get(p.id)} />
          ))}
        </div>
      ) : (
        <Empty icon={<Package size={20} />} title={t('مفيش منتجات هنا', 'No products here')} sub={t('جرّب فلتر تاني.', 'Try another filter.')} />
      )}
    </>
  );
}
