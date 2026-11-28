'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, ChevronLeft, ChevronRight, Minus, Package, Plus, ShieldCheck, ShoppingBag, Truck, Wallet, Zap } from 'lucide-react';
import { BRAND } from '@/config/brand';
import { CATS, isKit, productById, type Product, type Size } from '@/data/catalog';
import { askCoach } from '@/components/assistant/ask';
import { accentOf, isLight } from '@/data/art';
import { useLang } from '@/context/LangContext';
import { useStore } from '@/store/store';
import { cn, EASE } from '@/lib/utils';
import { Stars } from '@/components/ui';
import { PdpStage } from '@/components/pdp/Stage';
import { BenefitStrip, Details } from '@/components/pdp/Details';
import { Bundle } from '@/components/pdp/Bundle';
import { Reviews } from '@/components/pdp/Reviews';
import { Badge, ProductCard, ProductStage } from './ProductCard';
import { ShipProgress } from './CartDrawer';
import { flyToCart } from './FlyToCart';

type Line = { p: Product; size: Size; flavor?: string; qty?: number };

export function ProductView({ id }: { id: string }) {
  const base = productById(id);
  if (!base) notFound();
  const { t, n, money, lang, num } = useLang();
  const { products, addToCart, stockOf, ready, cartSubtotal, cartHasBox, setCartOpen } = useStore();
  const reduce = useReducedMotion();
  const p = products.find((x) => x.id === id) ?? base;
  const [sizeId, setSizeId] = useState(p.sizes[0].id);
  const [flavor, setFlavor] = useState(p.flavors?.[0]?.id);
  const [qty, setQty] = useState(1);
  const [showBar, setShowBar] = useState(false);
  const [added, setAdded] = useState(false);
  const buyRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);

  const size = p.sizes.find((s) => s.id === sizeId) ?? p.sizes[0];
  const stock = ready ? stockOf(p.id) : 99;
  const out = stock <= 0;
  const accent = accentOf(p, flavor);
  const fl = p.flavors?.find((f) => f.id === flavor);
  const cat = CATS.find((c) => c.id === p.cat)!;
  const Back = lang === 'ar' ? ChevronLeft : ChevronRight;
  const Arrow = lang === 'ar' ? ArrowLeft : ArrowRight;
  const per = size.servings ? Math.round(size.price / size.servings) : null;
  const points = Math.floor(size.price * qty * BRAND.pointsPerEGP);
  const off = size.compare ? Math.round((1 - size.price / size.compare) * 100) : 0;
  const flavorLabel = isKit(p) ? t('اللون', 'Colour') : t('الطعم', 'Flavour');
  const wear = p.cat === 'apparel';
  const pills = p.sizes.length > 1 && p.sizes.every((z) => !z.servings && z.label.en.length <= 3);
  const bestValue = p.sizes.length > 1 && p.sizes.every((s) => s.servings) ? p.sizes.reduce((a, b) => (b.price / b.servings! < a.price / a.servings! ? b : a)).id : null;

  useEffect(() => {
    const el = buyRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setShowBar(!e.isIntersecting && e.boundingClientRect.top < 0), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    const list = timers.current;
    return () => list.forEach((x) => window.clearTimeout(x));
  }, []);

  const pair = useMemo(() => {
    const pid =
      p.cat === 'apparel'
        ? ['hoodie', 'joggers'].includes(p.id)
          ? 'gym-bag'
          : 'bottle'
        : p.cat === 'creatine'
          ? 'shaker'
          : p.id === 'shaker'
            ? 'creatine-mono'
            : p.cat === 'boxes'
              ? 'preworkout-volt'
              : 'creatine-mono';
    return products.find((x) => x.id === pid && x.id !== p.id);
  }, [p, products]);
  const related = products.filter((x) => x.id !== p.id && (x.cat === p.cat || x.goals.some((g) => p.goals.includes(g)))).slice(0, 4);

  /** add → coloured dot flies into the header cart → drawer slides in once it lands */
  const add = (el: HTMLElement | null, lines: Line[], color = accent) => {
    lines.forEach((l) => addToCart(l.p.id, l.size.id, l.flavor, l.qty ?? 1, false));
    if (el) flyToCart(el, color);
    setAdded(true);
    timers.current.push(window.setTimeout(() => setAdded(false), 1800));
    timers.current.push(window.setTimeout(() => setCartOpen(true), reduce ? 0 : 780));
  };

  const perks = [
    { Icon: Truck, h: t('توصيل لكل المحافظات', 'Nationwide delivery'), s: t(`٢٤–٧٢ ساعة · مجاني فوق ${money(BRAND.freeShippingOver)}`, `24–72 h · free over ${money(BRAND.freeShippingOver)}`) },
    { Icon: Wallet, h: t('ادفع عند الاستلام', 'Pay on delivery'), s: t('أو كارت، إنستاباي، فودافون كاش', 'or card, InstaPay, Vodafone Cash') },
    wear
      ? { Icon: ShieldCheck, h: t('استبدال المقاس مجانًا', 'Free size exchange'), s: t('خلال ١٤ يوم من الاستلام', 'Within 14 days of delivery') }
      : { Icon: ShieldCheck, h: t('أصلي ١٠٠٪', '100% original'), s: t('كود تحقق على كل علبة', 'Verification code on every tub') },
    { Icon: Zap, h: t('نقاط مع كل أوردر', 'Points on every order'), s: t(`+${points} نقطة على الطلب ده`, `+${points} points on this order`) },
  ];

  return (
    <div className="pb-28">
      {/* ---------- hero ---------- */}
      <div className="wrap pt-4 lg:pt-6">
        <nav className="mb-4 flex min-w-0 items-center gap-1.5 text-caption text-muted lg:mb-6" aria-label={t('مسار الصفحة', 'Breadcrumb')}>
          <Link href="/" className="shrink-0 hover:text-volt">
            {t('الرئيسية', 'Home')}
          </Link>
          <Back size={12} className="shrink-0" />
          <Link href={`/shop?cat=${p.cat}`} className="shrink-0 hover:text-volt">
            {n(cat.name)}
          </Link>
          <Back size={12} className="shrink-0" />
          <span className="truncate text-ink">{n(p.name)}</span>
        </nav>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)] lg:gap-12 xl:gap-16">
          {/* stage: full-bleed on mobile, sticky column on desktop */}
          <div className="-mx-4 sm:-mx-6 lg:sticky lg:top-[88px] lg:mx-0 lg:self-start">
            <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8, ease: EASE }}>
              <PdpStage
                p={p}
                flavor={flavor}
                onFlavor={setFlavor}
                className="h-[clamp(400px,116vw,600px)] lg:h-[calc(100svh-112px)] lg:max-h-[860px] lg:min-h-[580px] lg:rounded-[2.2rem]"
                top={
                  <>
                    {p.badge && <Badge kind={p.badge} />}
                    {off > 0 && (
                      <span className="num rounded-full bg-black/85 px-2.5 py-1 text-[0.75rem] text-white" dir="ltr">
                        -{off}%
                      </span>
                    )}
                  </>
                }
              />
            </motion.div>
          </div>

          {/* buy box */}
          <div className="min-w-0 lg:py-2">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <Link href={`/shop?cat=${p.cat}`} className="eyebrow hover:opacity-80">
                {n(cat.name)}
              </Link>
              <span className="h-1 w-1 rounded-full bg-line-strong" aria-hidden />
              <a href="#reviews" className="flex items-center gap-1.5 text-small text-muted hover:text-ink">
                <Stars value={p.rating} size={13} />
                <span className="num text-ink" dir="ltr">
                  {p.rating.toFixed(1)}
                </span>
                <span className="underline-offset-4 hover:underline">{t(`(${num(p.reviews)} تقييم)`, `(${num(p.reviews)} reviews)`)}</span>
              </a>
            </div>

            <motion.h1 initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: EASE, delay: 0.05 }} className="h-display mt-4 text-[clamp(2.3rem,4.6vw,4.2rem)] text-ink">
              {n(p.name)}
            </motion.h1>
            <p className="mt-4 max-w-[34rem] text-[1.08rem] leading-relaxed text-muted">{n(p.short)}</p>

            {/* price */}
            <div className="mt-7 flex flex-wrap items-end gap-x-3 gap-y-2">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span key={size.price} initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -14, opacity: 0 }} transition={{ duration: 0.35, ease: EASE }} className="text-[2.6rem] font-extrabold leading-none text-ink">
                  {money(size.price)}
                </motion.span>
              </AnimatePresence>
              {size.compare && (
                <>
                  <span className="pb-1 text-body text-subtle line-through">{money(size.compare)}</span>
                  <span className="mb-1 rounded-full bg-red/15 px-2.5 py-1 text-caption font-bold text-red">{t(`وفّر ${money(size.compare - size.price)}`, `Save ${money(size.compare - size.price)}`)}</span>
                </>
              )}
            </div>
            <p className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-small text-muted">
              {per && <span>{t(`${size.servings} حصة · ${money(per)} للحصة`, `${size.servings} servings · ${money(per)} per serving`)}</span>}
              <span className="inline-flex items-center gap-1 font-bold text-volt">
                <Zap size={13} /> {t(`هتكسب ${points} نقطة`, `Earn ${points} points`)}
              </span>
            </p>

            {/* flavours */}
            {p.flavors && fl && (
              <div className="mt-8">
                <div className="mb-3 flex items-baseline justify-between gap-3">
                  <p className="text-small font-bold text-muted">
                    {flavorLabel}: <span className="text-ink">{n(fl.name)}</span>
                  </p>
                  <span className="text-caption text-subtle">{t(`${p.flavors.length} اختيارات`, `${p.flavors.length} options`)}</span>
                </div>
                <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={flavorLabel}>
                  {p.flavors.map((f) => {
                    const on = flavor === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        onClick={() => setFlavor(f.id)}
                        className={cn('relative flex items-center gap-2.5 rounded-full border py-1.5 pe-4 ps-1.5 text-small font-bold transition-colors', on ? 'border-transparent text-ink' : 'border-line-strong text-muted hover:border-ink hover:text-ink')}
                      >
                        {on && <motion.span layoutId="pdp-flavor" className="absolute inset-0 rounded-full ring-2 ring-volt" style={{ background: `${f.hex}29` }} transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                        <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full ring-1 ring-white/15" style={{ background: `radial-gradient(circle at 32% 28%, rgb(255 255 255 / 0.5), transparent 48%), ${f.hex}` }}>
                          {on && <Check size={14} strokeWidth={3} className={isLight(f.hex) ? 'text-black' : 'text-white'} />}
                        </span>
                        <span className="relative">{n(f.name)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* sizes */}
            {pills && (
              <div className="mt-7">
                <div className="mb-3 flex items-baseline justify-between gap-3">
                  <p className="text-small font-bold text-muted">
                    {t('المقاس', 'Size')}: <span className="text-ink">{n(size.label)}</span>
                  </p>
                  {wear && <span className="text-caption text-subtle">{t('استبدال مجاني', 'Free exchange')}</span>}
                </div>
                <div className={cn('grid gap-2', p.sizes.length >= 5 ? 'grid-cols-5' : 'grid-cols-4')} role="radiogroup" aria-label={t('المقاس', 'Size')}>
                  {p.sizes.map((z) => {
                    const on = z.id === size.id;
                    return (
                      <button
                        key={z.id}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        onClick={() => setSizeId(z.id)}
                        className={cn('relative flex h-12 items-center justify-center rounded-full border text-small font-extrabold transition-colors', on ? 'border-transparent text-on-volt' : 'border-line-strong text-ink hover:border-ink')}
                      >
                        {on && <motion.span layoutId="pdp-size" className="absolute inset-0 rounded-full bg-volt" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                        <span className="num relative" dir="ltr">
                          {z.label.en}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {wear && (
                  <div className="mt-3 flex flex-wrap items-center gap-1.5 text-caption text-muted">
                    <span>{t('على حسب وزنك (كجم):', 'By weight (kg):')}</span>
                    {[
                      ['S', '≤65'],
                      ['M', '65–75'],
                      ['L', '75–85'],
                      ['XL', '85–95'],
                      ['XXL', '95+'],
                    ].map(([z, w]) => (
                      <span key={z} dir="ltr" className="rounded-full bg-inset px-2 py-0.5">
                        <b className="text-ink">{z}</b> {w}
                      </span>
                    ))}
                    <button type="button" onClick={() => askCoach(t('مقاسي إيه في ' + n(p.name) + '؟', 'What size should I get in the ' + n(p.name) + '?'))} className="ms-1 font-bold text-volt underline-offset-4 hover:underline">
                      {t('اسأل الكوتش عن مقاسك', 'Ask the coach your size')}
                    </button>
                  </div>
                )}
              </div>
            )}
            {p.sizes.length > 1 && !pills && (
              <div className="mt-7">
                <p className="mb-3 text-small font-bold text-muted">
                  {t('الحجم', 'Size')}: <span className="text-ink">{n(size.label)}</span>
                </p>
                <div className={cn('grid gap-2.5 pt-2', p.sizes.length >= 3 ? 'grid-cols-3' : 'grid-cols-2')}>
                  {p.sizes.map((z) => {
                    const on = z.id === size.id;
                    const zp = z.servings ? Math.round(z.price / z.servings) : null;
                    return (
                      <button key={z.id} type="button" aria-pressed={on} onClick={() => setSizeId(z.id)} className={cn('relative min-w-0 rounded-[1.2rem] border p-3.5 text-start transition-colors sm:p-4', on ? 'border-volt bg-volt/[0.08]' : 'border-line-strong hover:border-ink')}>
                        {bestValue === z.id && <span className="absolute -top-2.5 start-3 whitespace-nowrap rounded-full bg-volt px-2 py-0.5 text-[0.65rem] font-extrabold text-on-volt">{t('أوفر اختيار', 'Best value')}</span>}
                        <span className={cn('absolute end-3 top-3 flex h-5 w-5 items-center justify-center rounded-full border transition-colors', on ? 'border-volt bg-volt text-on-volt' : 'border-line-strong')}>{on && <Check size={12} strokeWidth={3} />}</span>
                        <span className="block pe-6 text-[1.15rem] font-extrabold leading-tight text-ink">{n(z.label)}</span>
                        {z.servings && <span className="block text-caption text-muted">{t(`${z.servings} حصة`, `${z.servings} servings`)}</span>}
                        <span className="mt-2 block truncate text-small font-bold text-ink">{money(z.price)}</span>
                        {zp && <span className="block truncate text-[0.7rem] text-subtle">{t(`${money(zp)} للحصة`, `${money(zp)} / serving`)}</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* box contents */}
            {p.contents && (
              <div className="mt-7 rounded-[1.4rem] border border-volt/30 bg-volt/[0.06] p-4">
                <p className="mb-3 flex items-center gap-2 text-small font-extrabold text-volt">
                  <Package size={16} /> {t('جوا البوكس', 'Inside the box')}
                </p>
                <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {p.contents.map((c) => (
                    <li key={c.en} className="flex items-center gap-2 text-small font-semibold text-ink">
                      <Check size={14} className="shrink-0 text-volt" /> {n(c)}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* qty + add */}
            <div ref={buyRef} className="mt-8 flex items-stretch gap-2.5 sm:gap-3">
              <div className="flex shrink-0 items-center rounded-full border border-line-strong bg-inset">
                <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} className="flex h-14 w-11 items-center justify-center text-muted transition-colors hover:text-ink disabled:opacity-30 sm:w-12" aria-label={t('أقل', 'Less')}>
                  <Minus size={16} />
                </button>
                <span className="relative flex h-14 w-7 items-center justify-center overflow-hidden" aria-live="polite">
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.span key={qty} initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -16, opacity: 0 }} transition={{ duration: 0.25, ease: EASE }} className="num text-[1.15rem] text-ink">
                      {qty}
                    </motion.span>
                  </AnimatePresence>
                </span>
                <button type="button" onClick={() => setQty((q) => Math.min(10, q + 1))} disabled={qty >= 10} className="flex h-14 w-11 items-center justify-center text-muted transition-colors hover:text-ink disabled:opacity-30 sm:w-12" aria-label={t('أكتر', 'More')}>
                  <Plus size={16} />
                </button>
              </div>
              <button type="button" disabled={out} onClick={(e) => add(e.currentTarget, [{ p, size, flavor, qty }])} className="btn-volt h-14 min-w-0 flex-1 px-4 text-[0.98rem]">
                <AnimatePresence mode="wait" initial={false}>
                  {added ? (
                    <motion.span key="ok" initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -14, opacity: 0 }} transition={{ duration: 0.25 }} className="flex items-center gap-2">
                      <Check size={18} strokeWidth={3} /> {t('اتضاف للسلة', 'Added to cart')}
                    </motion.span>
                  ) : (
                    <motion.span key="add" initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -14, opacity: 0 }} transition={{ duration: 0.25 }} className="flex min-w-0 items-center gap-2">
                      <ShoppingBag size={17} strokeWidth={2.4} className="shrink-0" />
                      <span className="truncate">{out ? t('خلص من المخزن', 'Sold out') : t('ضيف للسلة', 'Add to cart')}</span>
                      {!out && (
                        <>
                          <span className="opacity-40">·</span>
                          <span className="shrink-0">{money(size.price * qty)}</span>
                        </>
                      )}
                    </motion.span>
                  )}
                </AnimatePresence>
              </button>
            </div>
            <p className={cn('mt-4 flex items-center gap-2 text-small font-semibold', out ? 'text-red' : stock < 10 ? 'text-warn' : 'text-ok')}>
              <span className="relative flex h-2.5 w-2.5 shrink-0">
                <span className="absolute inset-0 animate-ping rounded-full bg-current opacity-50 [animation-duration:2s]" />
                <span className="relative h-2.5 w-2.5 rounded-full bg-current" />
              </span>
              {out ? t('هيرجع قريب. كلمنا على واتساب نبلغك.', 'Back soon. Message us on WhatsApp to get notified.') : stock < 10 ? t(`فاضل ${stock} بس في المخزن`, `Only ${stock} left`) : t('متاح، يتشحن النهارده', 'In stock, ships today')}
            </p>

            <ul className="mt-6 grid grid-cols-1 gap-px overflow-hidden rounded-[1.4rem] border border-line bg-line sm:grid-cols-2">
              {perks.map(({ Icon, h, s }) => (
                <li key={h} className="flex min-w-0 items-center gap-3 bg-surface p-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-raised text-volt">
                    <Icon size={18} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-small font-bold text-ink">{h}</span>
                    <span className="block text-caption text-muted">{s}</span>
                  </span>
                </li>
              ))}
            </ul>
            <ShipProgress subtotal={cartSubtotal} hasBox={cartHasBox} className="mt-3" />
          </div>
        </div>
      </div>

      {/* ---------- benefits ---------- */}
      <section className="wrap pt-16 lg:pt-24">
        <BenefitStrip p={p} />
      </section>

      {/* ---------- details + label ---------- */}
      <section className="wrap pt-16 lg:pt-24">
        <div className="mb-8 lg:mb-12">
          <p className="eyebrow">{t('التفاصيل', 'The details')}</p>
          <h2 className="h-display mt-3 max-w-[20ch] text-[clamp(2.1rem,5.6vw,4.4rem)] text-ink">{n(p.short)}</h2>
        </div>
        <Details p={p} size={size} />
      </section>

      {/* ---------- frequently bought together ---------- */}
      {pair && (
        <section className="wrap pt-16 lg:pt-24">
          <Bundle a={{ p, size, flavor }} b={{ p: pair, size: pair.sizes[0], flavor: pair.flavors?.[0]?.id }} onAdd={(el, items) => add(el, items, accentOf(items[0].p, items[0].flavor))} />
        </section>
      )}

      {/* ---------- reviews ---------- */}
      <section id="reviews" className="wrap pt-16 lg:pt-24">
        <div className="mb-8 lg:mb-12">
          <p className="eyebrow">{t('التقييمات', 'Reviews')}</p>
          <h2 className="h-display mt-3 text-[clamp(2.1rem,5.6vw,4.4rem)] text-ink">{t('الناس بتقول إيه', 'What lifters say')}</h2>
        </div>
        <Reviews p={p} />
      </section>

      {/* ---------- related ---------- */}
      {related.length > 0 && (
        <section className="wrap pt-16 lg:pt-24">
          <div className="mb-6 flex items-end justify-between gap-4 lg:mb-8">
            <h2 className="h-display min-w-0 text-[clamp(2rem,5vw,3.6rem)] text-ink">{t('ممكن يعجبك كمان', 'You may also like')}</h2>
            <Link href={`/shop?cat=${p.cat}`} className="btn-ghost shrink-0 px-4 py-2.5 text-small">
              {t('شوف الكل', 'View all')} <Arrow size={15} />
            </Link>
          </div>
          <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:gap-4 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-4 lg:gap-5 lg:overflow-visible lg:px-0 lg:pb-0">
            {related.map((x, i) => (
              <div key={x.id} className="w-[68%] shrink-0 snap-start sm:w-[42%] lg:w-auto">
                <ProductCard p={x} i={i} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ---------- sticky add bar ---------- */}
      <AnimatePresence>
        {showBar && !out && (
          <motion.div
            initial={{ y: 120, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 120, opacity: 0 }}
            transition={{ duration: 0.45, ease: EASE }}
            className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pe-[84px] sm:pe-[92px] lg:px-6"
          >
            <div className="pointer-events-auto flex w-full min-w-0 max-w-[640px] items-center gap-3 rounded-full border border-line-strong bg-canvas/85 p-1.5 shadow-float backdrop-blur-xl">
              <ProductStage p={p} flavor={flavor} className="h-11 w-11 shrink-0 rounded-full" artClass="h-full w-full" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-small font-bold text-ink">{n(p.name)}</p>
                <p className="truncate text-caption text-muted">
                  {fl ? `${n(fl.name)} · ` : ''}
                  {n(size.label)}
                  {qty > 1 ? ` · ×${qty}` : ''}
                </p>
              </div>
              <button type="button" onClick={(e) => add(e.currentTarget, [{ p, size, flavor, qty }])} className="btn-volt h-11 shrink-0 px-4 text-small" aria-label={t('ضيف للسلة', 'Add to cart')}>
                {added ? <Check size={16} strokeWidth={3} /> : <Plus size={16} strokeWidth={2.6} />}
                {money(size.price * qty)}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
