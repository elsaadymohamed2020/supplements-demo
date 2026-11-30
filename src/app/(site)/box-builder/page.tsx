'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Gift, PackagePlus, Plus, ShoppingBag, Sparkles, Trash2, Truck, Type } from 'lucide-react';
import { isKit, type Product } from '@/data/catalog';
import { isLight } from '@/data/art';
import { useLang } from '@/context/LangContext';
import { useStore } from '@/store/store';
import { BOX_COLORS, BOX_MAX, BOX_MIN, BOX_NAME_MAX, BOX_TIERS, boxHex, boxPct, boxQuote, cleanBoxName, type BoxPick } from '@/lib/box';
import { cn, EASE, uid } from '@/lib/utils';
import { Modal, useToast } from '@/components/ui';
import { BoxArt } from '@/components/box/BoxArt';
import { ProductStage } from '@/components/site/ProductCard';
import { flyToCart } from '@/components/site/FlyToCart';

type Pick = BoxPick & { id: string };
type Tab = 'all' | 'supps' | 'wear' | 'gear';
const DRAFT_KEY = 'formetak_box_draft';
const groupOf = (p: Product): Tab => (p.cat === 'apparel' ? 'wear' : p.cat === 'accessories' ? 'gear' : 'supps');

export default function BoxBuilderPage() {
  const { t, n, money, num } = useLang();
  const { visibleProducts, priceOf, stockOf, ready, addBoxToCart } = useStore();
  const toast = useToast();
  const [picks, setPicks] = useState<Pick[]>([]);
  const [color, setColor] = useState('volt');
  const [name, setName] = useState('');
  const [tab, setTab] = useState<Tab>('all');
  const [choose, setChoose] = useState<Product | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const cta = useRef<HTMLButtonElement>(null);

  /* keep the draft while the customer browses around */
  useEffect(() => {
    try {
      const d = JSON.parse(sessionStorage.getItem(DRAFT_KEY) || 'null') as { picks: Pick[]; color: string; name: string } | null;
      if (d) {
        setPicks(d.picks ?? []);
        setColor(d.color ?? 'volt');
        setName(d.name ?? '');
      }
    } catch {
      /* ignore a broken draft */
    }
    setHydrated(true);
  }, []);
  useEffect(() => {
    if (hydrated) sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ picks, color, name }));
  }, [hydrated, picks, color, name]);

  const pool = useMemo(() => visibleProducts.filter((p) => p.cat !== 'boxes'), [visibleProducts]);
  const shown = tab === 'all' ? pool : pool.filter((p) => groupOf(p) === tab);
  const quote = boxQuote(picks, priceOf);
  const count = picks.length;
  const ready3 = count >= BOX_MIN;
  const hex = boxHex(color);
  const inBox = (pid: string) => picks.filter((x) => x.pid === pid).length;

  const add = (p: Product, size: string, flavor?: string) => {
    if (count >= BOX_MAX) return toast(t(`البوكس اتملى (${BOX_MAX} منتجات)`, `The box is full (${BOX_MAX} items)`));
    if (ready && inBox(p.id) >= stockOf(p.id)) return toast(t('مفيش كمية كفاية من المنتج ده', 'Not enough stock for this one'));
    setPicks((c) => [...c, { id: uid('k'), pid: p.id, size, flavor }]);
    setChoose(null);
  };
  const tap = (p: Product) => ((p.flavors?.length ?? 0) > 1 || p.sizes.length > 1 ? setChoose(p) : add(p, p.sizes[0].id, p.flavors?.[0]?.id));
  const remove = (id: string) => setPicks((c) => c.filter((x) => x.id !== id));

  const submit = () => {
    if (!ready3) return;
    addBoxToCart({ name: name.trim(), color, picks: picks.map(({ pid, size, flavor }) => ({ pid, size, flavor })) });
    if (cta.current) flyToCart(cta.current, hex);
    toast(t('البوكس بتاعك اتضاف للسلة 🎁', 'Your box is in the cart 🎁'));
    setPicks([]);
    setName('');
  };

  const tabs: { id: Tab; l: string }[] = [
    { id: 'all', l: t('الكل', 'All') },
    { id: 'supps', l: t('مكملات', 'Supplements') },
    { id: 'wear', l: t('ملابس', 'Wear') },
    { id: 'gear', l: t('عدة جيم', 'Gear') },
  ];
  const next = BOX_TIERS.find((x) => x.n > count);
  const tierMsg =
    count < BOX_MIN
      ? t(`ضيف ${num(BOX_MIN - count)} كمان وافتح خصم ${num(BOX_TIERS[0].pct)}٪`, `Add ${BOX_MIN - count} more to unlock ${BOX_TIERS[0].pct}% off`)
      : next
        ? t(`خصمك ${num(quote.pct)}٪ · ضيف ${num(next.n - count)} وخصمك يبقى ${num(next.pct)}٪`, `${quote.pct}% off · add ${next.n - count} more for ${next.pct}%`)
        : t(`أعلى خصم اتفتح: ${num(quote.pct)}٪ 🔥`, `Top discount unlocked: ${quote.pct}% 🔥`);

  /* ---------- pieces ---------- */
  const Progress = (
    <div>
      <div className="flex items-center gap-1.5" aria-hidden>
        {Array.from({ length: BOX_MAX }, (_, i) => {
          const tier = BOX_TIERS.find((x) => x.n === i + 1);
          return (
            <div key={i} className="relative flex-1">
              <div className={cn('h-2 rounded-full transition-colors duration-500', i < count ? 'bg-volt' : 'bg-raised')} />
              {tier && <span className={cn('num absolute -top-5 start-0 text-[0.68rem] transition-colors', count >= tier.n ? 'text-volt' : 'text-subtle')} dir="ltr">-{tier.pct}%</span>}
            </div>
          );
        })}
      </div>
      <p className="mt-2.5 text-small font-bold text-ink" aria-live="polite">
        <span className="num me-1.5 text-volt" dir="ltr">
          {count}/{BOX_MAX}
        </span>
        {tierMsg}
      </p>
    </div>
  );

  const Customize = (
    <div className="space-y-6">
      {/* what's in the box */}
      <div>
        <p className="mb-2.5 text-small font-extrabold text-ink">{t('جوه البوكس', 'In your box')}</p>
        {count === 0 ? (
          <p className="rounded-2xl border border-dashed border-line-strong p-4 text-small text-muted">{t('لسه فاضي. اختار من المنتجات وهتنزل في البوكس على طول.', 'Still empty. Pick products and they drop straight into the box.')}</p>
        ) : (
          <ul className="space-y-2">
            <AnimatePresence initial={false}>
              {picks.map((pk) => {
                const p = pool.find((x) => x.id === pk.pid);
                if (!p) return null;
                const fl = p.flavors?.find((f) => f.id === pk.flavor);
                const size = p.sizes.find((z) => z.id === pk.size) ?? p.sizes[0];
                return (
                  <motion.li key={pk.id} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.3, ease: EASE }} className="overflow-hidden">
                    <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-2">
                      <ProductStage p={p} flavor={pk.flavor} className="h-12 w-12 shrink-0 rounded-xl" artClass="h-[96%] w-[96%]" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-small font-bold text-ink">{n(p.name)}</p>
                        <p className="flex min-w-0 items-center gap-1.5 text-caption text-muted">
                          {fl && <span className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-white/20" style={{ background: fl.hex }} />}
                          <span className="truncate">{[fl && n(fl.name), p.sizes.length > 1 && n(size.label)].filter(Boolean).join(' · ') || n(size.label)}</span>
                        </p>
                      </div>
                      <span className="shrink-0 text-small font-bold text-ink">{money(priceOf(p.id, pk.size))}</span>
                      <button type="button" onClick={() => remove(pk.id)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-subtle transition-colors hover:bg-red/10 hover:text-red" aria-label={t('شيل من البوكس', 'Remove from box')}>
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        )}
      </div>

      {/* colour */}
      <div>
        <p className="mb-2.5 text-small font-extrabold text-ink">
          {t('لون البوكس', 'Box colour')}: <span className="font-bold text-muted">{n(BOX_COLORS.find((c) => c.id === color)!.name)}</span>
        </p>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t('لون البوكس', 'Box colour')}>
          {BOX_COLORS.map((c) => (
            <button
              key={c.id}
              type="button"
              role="radio"
              aria-checked={color === c.id}
              aria-label={n(c.name)}
              title={n(c.name)}
              onClick={() => setColor(c.id)}
              className={cn('flex h-11 w-11 items-center justify-center rounded-full ring-2 ring-offset-2 ring-offset-canvas transition-transform hover:scale-110', color === c.id ? 'ring-volt' : 'ring-line-strong')}
              style={{ background: c.hex }}
            >
              {color === c.id && <Check size={16} strokeWidth={3} className={isLight(c.hex) ? 'text-black' : 'text-white'} />}
            </button>
          ))}
        </div>
      </div>

      {/* name */}
      <label className="block">
        <span className="mb-2.5 flex items-center justify-between gap-3 text-small font-extrabold text-ink">
          <span className="inline-flex items-center gap-1.5">
            <Type size={15} className="text-volt" /> {t('اسمك على البوكس', 'Your name on the box')}
          </span>
          <span className="num text-caption text-subtle" dir="ltr">
            {name.length}/{BOX_NAME_MAX}
          </span>
        </span>
        <input
          value={name}
          maxLength={BOX_NAME_MAX}
          onChange={(e) => setName(cleanBoxName(e.target.value))}
          placeholder={t('مثلًا: BEAST أو اسمك', 'e.g. BEAST or your name')}
          className="h-12 w-full rounded-2xl border border-line-strong bg-inset px-4 text-[1rem] font-bold text-ink outline-none transition-colors placeholder:font-normal placeholder:text-subtle focus:border-volt"
          dir="auto"
        />
        <span className="mt-1.5 block text-caption text-muted">{t('الطباعة مجانية، ولو سبته فاضي هنكتب FORMETAK.', 'Printing is free; leave it empty and we print FORMETAK.')}</span>
      </label>

      {/* summary */}
      <div className="rounded-[1.4rem] border border-line bg-surface p-4">
        <dl className="space-y-2 text-small">
          <div className="flex justify-between gap-3 text-muted">
            <dt>{t('سعر المنتجات', 'Items total')}</dt>
            <dd className={cn(quote.pct > 0 && 'line-through')}>{money(quote.full)}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-muted">{t('خصم البوكس', 'Box discount')}</dt>
            <dd className={cn('font-bold', quote.pct ? 'text-volt' : 'text-subtle')}>{quote.pct ? `-${money(quote.saved)} (${num(quote.pct)}٪)` : t('من 3 منتجات', 'From 3 items')}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="inline-flex items-center gap-1.5 text-muted">
              <Truck size={14} /> {t('الشحن', 'Delivery')}
            </dt>
            <dd className="font-bold text-volt">{t('مجاني', 'Free')}</dd>
          </div>
        </dl>
        <div className="mt-3 flex items-end justify-between gap-3 border-t border-line pt-3">
          <span className="text-small font-bold text-muted">{t('سعر البوكس', 'Box price')}</span>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span key={quote.price} initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -12, opacity: 0 }} transition={{ duration: 0.3, ease: EASE }} className="text-[1.9rem] font-extrabold leading-none text-ink">
              {money(quote.price)}
            </motion.span>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );

  const AddButton = (
    <button ref={cta} type="button" onClick={submit} disabled={!ready3} className="btn-volt w-full py-4 text-[1rem] disabled:cursor-not-allowed disabled:opacity-50">
      <ShoppingBag size={17} />
      {ready3 ? t('ضيف البوكس للسلة', 'Add box to cart') : t(`ضيف ${num(BOX_MIN - count)} منتج كمان`, `Add ${BOX_MIN - count} more item${BOX_MIN - count > 1 ? 's' : ''}`)}
    </button>
  );

  return (
    <div className="pb-32">
      <div className="wrap pt-6 lg:pt-10">
        {/* intro */}
        <div className="max-w-3xl">
          <p className="eyebrow mb-3">
            <Sparkles size={14} /> {t('بوكس على مزاجك', 'Build your own box')}
          </p>
          <h1 className="h-display text-[clamp(2.5rem,7vw,5rem)] text-ink">{t('اعمل البوكس بتاعك', 'Build your box')}</h1>
          <p className="mt-3 max-w-xl text-body text-muted">
            {t(
              `اختار من ${num(BOX_MIN)} لـ ${num(BOX_MAX)} منتجات: مكملات ولبس وعدة. كل ما تزوّد الخصم يزيد لحد ${num(20)}٪، والشحن مجاني، واسمك مطبوع على البوكس.`,
              `Pick ${BOX_MIN} to ${BOX_MAX} products: supplements, wear and gear. The more you add, the bigger the discount, up to 20%. Free delivery, and your name printed on the box.`,
            )}
          </p>
          <ol className="mt-5 flex flex-wrap gap-2 text-small font-bold">
            {[
              { Icon: PackagePlus, l: t('اختار المنتجات', 'Pick products') },
              { Icon: Type, l: t('اللون واسمك', 'Colour & name') },
              { Icon: Gift, l: t('اطلبه', 'Order it') },
            ].map(({ Icon, l }, i) => (
              <li key={l} className="flex items-center gap-2 rounded-full border border-line bg-surface py-1.5 pe-3.5 ps-1.5 text-ink">
                <span className="num flex h-7 w-7 items-center justify-center rounded-full bg-volt text-[0.8rem] text-on-volt">{i + 1}</span>
                <Icon size={15} className="text-muted" /> {l}
              </li>
            ))}
          </ol>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:mt-10 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:gap-12">
          {/* box: sticky on desktop */}
          <div className="min-w-0 lg:sticky lg:top-[88px] lg:self-start">
            <BoxArt picks={picks} color={color} name={name} className="aspect-square w-full rounded-[2rem]" hint={t('ضيف منتجات وهتنزل هنا', 'Add products and they land here')} />
            <div className="mt-8">{Progress}</div>
            <div className="mt-6 hidden lg:block">
              {Customize}
              <div className="mt-5">
                {AddButton}
              </div>
            </div>
          </div>

          {/* picker */}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="h-display text-[2rem] text-ink">{t('اختار منتجاتك', 'Pick your products')}</h2>
              <div role="tablist" aria-label={t('الأقسام', 'Categories')} className="no-scrollbar flex max-w-full gap-1 overflow-x-auto rounded-full border border-line bg-inset p-1">
                {tabs.map((x) => (
                  <button key={x.id} type="button" role="tab" aria-selected={tab === x.id} onClick={() => setTab(x.id)} className={cn('relative whitespace-nowrap rounded-full px-3.5 py-2 text-small font-bold transition-colors', tab === x.id ? 'text-on-volt' : 'text-muted hover:text-ink')}>
                    {tab === x.id && <motion.span layoutId="box-tab" className="absolute inset-0 rounded-full bg-volt" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                    <span className="relative">{x.l}</span>
                  </button>
                ))}
              </div>
            </div>

            <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {shown.map((p) => {
                const k = inBox(p.id);
                const out = ready && stockOf(p.id) <= k;
                const full = count >= BOX_MAX;
                return (
                  <li key={p.id} className="min-w-0">
                    <button
                      type="button"
                      onClick={() => tap(p)}
                      disabled={out || full}
                      className={cn('group relative flex h-full w-full flex-col overflow-hidden rounded-[1.4rem] border bg-surface text-start transition-colors disabled:cursor-not-allowed', k ? 'border-volt/70' : 'border-line hover:border-line-strong', (out || full) && !k && 'opacity-50')}
                    >
                      <ProductStage p={p} flavor={p.flavors?.[0]?.id} className="aspect-square w-full" artClass="h-[86%] w-[86%] transition-transform duration-500 group-hover:-translate-y-1 group-hover:scale-105">
                        {k > 0 && (
                          <span className="num absolute start-2.5 top-2.5 flex h-7 min-w-7 items-center justify-center rounded-full bg-volt px-1.5 text-[0.8rem] text-on-volt" dir="ltr">
                            ×{k}
                          </span>
                        )}
                        <span className="absolute bottom-2.5 end-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-black/80 text-volt backdrop-blur transition-transform duration-300 group-hover:rotate-90">
                          <Plus size={17} strokeWidth={2.6} />
                        </span>
                      </ProductStage>
                      <span className="flex flex-1 flex-col p-3">
                        <span className="line-clamp-1 text-small font-bold text-ink">{n(p.name)}</span>
                        <span className="mt-auto pt-1 text-caption font-bold text-muted">
                          {out ? <span className="text-red">{t('خلص', 'Sold out')}</span> : money(p.sizes[0].price)}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>

            <div className="mt-10 lg:hidden">{Customize}</div>
            <p className="mt-6 text-caption text-subtle">
              {t('عايز بوكس جاهز؟', 'Prefer a ready-made box?')}{' '}
              <Link href="/shop?cat=boxes" className="font-bold text-volt underline-offset-4 hover:underline">
                {t('شوف بوكسات فورمتك', 'See the FORMETAK boxes')}
              </Link>
            </p>
          </div>
        </div>
      </div>

      {/* mobile bar */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pe-[84px] lg:hidden">
        <div className="pointer-events-auto flex w-full min-w-0 max-w-[640px] items-center gap-3 rounded-full border border-line-strong bg-canvas/85 p-1.5 shadow-float backdrop-blur-xl">
          <span className="num flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-[0.95rem]" style={{ background: hex, color: isLight(hex) ? '#0b0b0b' : '#fff' }} dir="ltr">
            {count}/{BOX_MAX}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-small font-extrabold text-ink">{money(quote.price)}</p>
            <p className="truncate text-[0.7rem] text-muted">{quote.pct ? t(`خصم ${num(quote.pct)}٪ · شحن مجاني`, `${quote.pct}% off · free delivery`) : t('من 3 منتجات', 'From 3 items')}</p>
          </div>
          <button type="button" onClick={submit} disabled={!ready3} className="btn-volt h-12 shrink-0 px-4 text-small disabled:opacity-50">
            <ShoppingBag size={16} /> {ready3 ? t('ضيفه', 'Add') : `+${BOX_MIN - count}`}
          </button>
        </div>
      </div>

      <OptionPicker product={choose} onClose={() => setChoose(null)} onAdd={add} />
    </div>
  );
}

/* flavour / colour and size for one product before it goes into the box */
function OptionPicker({ product, onClose, onAdd }: { product: Product | null; onClose: () => void; onAdd: (p: Product, size: string, flavor?: string) => void }) {
  const { t, n, money } = useLang();
  const { priceOf } = useStore();
  const [flavor, setFlavor] = useState<string | undefined>();
  const [size, setSize] = useState<string>('');
  useEffect(() => {
    if (!product) return;
    setFlavor(product.flavors?.[0]?.id);
    setSize(product.sizes[0].id);
  }, [product]);
  const p = product;
  return (
    <Modal open={!!p} onClose={onClose} title={p ? n(p.name) : ''} size="sm">
      {p && (
        <div className="space-y-5">
          <ProductStage p={p} flavor={flavor} className="aspect-[4/3] w-full rounded-[1.4rem]" artClass="h-[92%] w-[92%]" />
          {p.flavors && p.flavors.length > 1 && (
            <div>
              <p className="mb-2.5 text-small font-bold text-muted">{isKit(p) ? t('اللون', 'Colour') : t('الطعم', 'Flavour')}</p>
              <div className="flex flex-wrap gap-2" role="radiogroup">
                {p.flavors.map((f) => (
                  <button key={f.id} type="button" role="radio" aria-checked={flavor === f.id} onClick={() => setFlavor(f.id)} className={cn('flex items-center gap-2 rounded-full border py-1.5 pe-3.5 ps-1.5 text-small font-bold transition-colors', flavor === f.id ? 'border-volt bg-volt/10 text-ink' : 'border-line-strong text-muted hover:text-ink')}>
                    <span className="h-6 w-6 rounded-full ring-1 ring-white/15" style={{ background: f.hex }} />
                    {n(f.name)}
                  </button>
                ))}
              </div>
            </div>
          )}
          {p.sizes.length > 1 && (
            <div>
              <p className="mb-2.5 text-small font-bold text-muted">{p.cat === 'apparel' || isKit(p) ? t('المقاس', 'Size') : t('الحجم', 'Size')}</p>
              <div className="flex flex-wrap gap-2" role="radiogroup">
                {p.sizes.map((z) => (
                  <button key={z.id} type="button" role="radio" aria-checked={size === z.id} onClick={() => setSize(z.id)} className={cn('min-w-12 rounded-full border px-3.5 py-2 text-small font-extrabold transition-colors', size === z.id ? 'border-transparent bg-volt text-on-volt' : 'border-line-strong text-ink hover:border-ink')}>
                    {n(z.label)}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="flex items-center gap-3">
            <span className="text-[1.4rem] font-extrabold text-ink">{money(priceOf(p.id, size || p.sizes[0].id))}</span>
            <button type="button" onClick={() => onAdd(p, size || p.sizes[0].id, flavor)} className="btn-volt flex-1 py-3.5">
              <PackagePlus size={17} /> {t('ضيف للبوكس', 'Add to box')}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
