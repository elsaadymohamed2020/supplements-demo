'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { BadgeCheck, Check, ChevronLeft, ChevronRight, Minus, Package, Plus, ShieldCheck, Truck, Wallet, Zap } from 'lucide-react';
import { BRAND } from '@/config/brand';
import { CATS, productById } from '@/data/catalog';
import { useLang } from '@/context/LangContext';
import { useStore } from '@/store/store';
import { cn, EASE } from '@/lib/utils';
import { Avatar, Stars, useToast } from '@/components/ui';
import { Badge, ProductCard } from './ProductCard';
import { ShipProgress } from './CartDrawer';

const REVIEWS = [
  { name: 'محمد عادل', en: 'Mohamed Adel', hue: 80, r: 5, ar: 'أصلي ١٠٠٪ وجربت الكود على العلبة. التوصيل وصل القنطرة في يوم.', enT: 'Genuine, checked the code on the tub. Delivered to El Qantara in a day.' },
  { name: 'يوسف حسن', en: 'Youssef Hassan', hue: 200, r: 5, ar: 'الطعم حلو جدًا وبيدوب بسرعة. تاني مرة أطلب.', enT: 'Tastes great and mixes fast. Second order.' },
  { name: 'كريم مصطفى', en: 'Karim Mostafa', hue: 20, r: 4, ar: 'المنتج ممتاز، بس كنت عايز التغليف يبقى أتقل شوية. الخدمة على الواتساب محترمة.', enT: 'Great product; packaging could be sturdier. WhatsApp service is excellent.' },
];

export function ProductView({ id }: { id: string }) {
  const base = productById(id);
  if (!base) notFound();
  const { t, n, money, lang, num } = useLang();
  const { products, addToCart, stockOf, ready, cartSubtotal, cartHasBox, priceOf } = useStore();
  const toast = useToast();
  const p = products.find((x) => x.id === id) ?? base;
  const [sizeId, setSizeId] = useState(p.sizes[0].id);
  const [flavor, setFlavor] = useState(p.flavors?.[0]?.id);
  const [qty, setQty] = useState(1);
  const [tab, setTab] = useState<'desc' | 'use' | 'facts'>('desc');
  const [showBar, setShowBar] = useState(false);
  const buyRef = useRef<HTMLDivElement>(null);
  const size = p.sizes.find((s) => s.id === sizeId) ?? p.sizes[0];
  const stock = ready ? stockOf(p.id) : 99;
  const Back = lang === 'ar' ? ChevronLeft : ChevronRight;
  const cat = CATS.find((c) => c.id === p.cat)!;

  useEffect(() => {
    const el = buyRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setShowBar(!e.isIntersecting && e.boundingClientRect.top < 0), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const pair = useMemo(() => {
    const pid = p.cat === 'creatine' ? 'shaker' : p.id === 'shaker' ? 'creatine-mono' : p.cat === 'boxes' ? 'preworkout-volt' : 'creatine-mono';
    return products.find((x) => x.id === pid && x.id !== p.id);
  }, [p, products]);
  const related = products.filter((x) => x.id !== p.id && (x.cat === p.cat || x.goals.some((g) => p.goals.includes(g)))).slice(0, 4);

  const add = (open = true) => {
    addToCart(p.id, size.id, flavor, qty, open);
    if (!open) toast(t('اتضاف للسلة 💪', 'Added to cart 💪'));
  };
  const out = stock <= 0;
  const points = Math.floor(size.price * qty * BRAND.pointsPerEGP);

  return (
    <div className="pb-24">
      <div className="wrap pt-6">
        <nav className="mb-6 flex items-center gap-1.5 text-caption text-muted" aria-label="breadcrumb">
          <Link href="/" className="hover:text-volt">
            {t('الرئيسية', 'Home')}
          </Link>
          <Back size={12} />
          <Link href={`/shop?cat=${p.cat}`} className="hover:text-volt">
            {n(cat.name)}
          </Link>
          <Back size={12} />
          <span className="truncate text-ink">{n(p.name)}</span>
        </nav>

        <div className="grid gap-8 lg:grid-cols-[1.05fr_1fr] lg:gap-14">
          {/* gallery */}
          <div className="lg:sticky lg:top-24 lg:self-start">
            <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.7, ease: EASE }} className="group relative aspect-square overflow-hidden rounded-[2rem] border border-line bg-raised">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.img} alt={n(p.name)} className="h-full w-full object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-110" />
              <div className="absolute inset-x-4 top-4 flex justify-between">{p.badge ? <Badge kind={p.badge} /> : <span />}</div>
              <div className="absolute inset-x-4 bottom-4 flex flex-wrap gap-2">
                {p.benefits.slice(0, 3).map((b) => (
                  <span key={b.en} className="rounded-full bg-canvas/80 px-3 py-1.5 text-caption font-bold text-ink backdrop-blur">
                    <Zap size={11} className="-mt-0.5 me-1 inline text-volt" />
                    {n(b)}
                  </span>
                ))}
              </div>
            </motion.div>
            <div className="mt-3 grid grid-cols-3 gap-3">
              {[
                { Icon: ShieldCheck, l: t('أصلي ١٠٠٪', '100% original') },
                { Icon: Truck, l: t('لكل المحافظات', 'Nationwide') },
                { Icon: Wallet, l: t('كاش عند الاستلام', 'Cash on delivery') },
              ].map(({ Icon, l }) => (
                <div key={l} className="flex flex-col items-center gap-1.5 rounded-2xl border border-line bg-surface p-3 text-center text-caption font-semibold text-muted">
                  <Icon size={17} className="text-volt" />
                  {l}
                </div>
              ))}
            </div>
          </div>

          {/* info */}
          <div>
            <div className="flex flex-wrap items-center gap-2 text-small text-muted">
              <Stars value={p.rating} />
              <span className="num" dir="ltr">
                {p.rating.toFixed(1)}
              </span>
              <a href="#reviews" className="underline-offset-4 hover:text-volt hover:underline">
                {t(`${num(p.reviews)} تقييم`, `${num(p.reviews)} reviews`)}
              </a>
            </div>
            <h1 className="h-display mt-3 text-[clamp(2.2rem,5.5vw,3.6rem)] text-ink">{n(p.name)}</h1>
            <p className="mt-3 text-[1.05rem] text-muted">{n(p.short)}</p>

            <div className="mt-6 flex flex-wrap items-end gap-3">
              <AnimatePresence mode="popLayout">
                <motion.span key={size.price} initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -12, opacity: 0 }} className="text-[2.2rem] font-extrabold leading-none text-ink">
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
            <p className="mt-2 text-small text-muted">
              {size.servings && <>{t(`${size.servings} حصة · ${Math.round(size.price / size.servings)} ج.م للحصة`, `${size.servings} servings · EGP ${Math.round(size.price / size.servings)} per serving`)} · </>}
              <span className="font-bold text-volt">{t(`هتكسب ${points} نقطة`, `Earn ${points} points`)}</span>
            </p>

            {p.flavors && (
              <div className="mt-7">
                <p className="label">
                  {p.cat === 'accessories' ? t('اللون', 'Colour') : t('الطعم', 'Flavour')}: <span className="text-ink">{n(p.flavors.find((f) => f.id === flavor)!.name)}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {p.flavors.map((f) => (
                    <button key={f.id} type="button" onClick={() => setFlavor(f.id)} className={cn('flex items-center gap-2 rounded-full border px-3.5 py-2 text-small font-semibold transition-colors', flavor === f.id ? 'border-volt bg-volt/10 text-ink' : 'border-line-strong text-muted hover:border-ink')}>
                      <span className="h-4 w-4 rounded-full ring-1 ring-white/20" style={{ background: f.hex }} />
                      {n(f.name)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {p.sizes.length > 1 && (
              <div className="mt-6">
                <p className="label">{t('الحجم', 'Size')}</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {p.sizes.map((z) => (
                    <button key={z.id} type="button" onClick={() => setSizeId(z.id)} className={cn('relative rounded-2xl border p-3 text-start transition-colors', sizeId === z.id ? 'border-volt bg-volt/10' : 'border-line-strong hover:border-ink')}>
                      {sizeId === z.id && (
                        <motion.span layoutId="size-check" className="absolute end-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-volt text-on-volt">
                          <Check size={12} strokeWidth={3} />
                        </motion.span>
                      )}
                      <span className="block font-bold text-ink">{n(z.label)}</span>
                      <span className="block text-caption text-muted">{money(z.price)}</span>
                      {z.servings && <span className="block text-[0.68rem] text-subtle">{t(`${Math.round(z.price / z.servings)} ج.م/حصة`, `EGP ${Math.round(z.price / z.servings)}/serv`)}</span>}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {p.contents && (
              <div className="mt-6 rounded-2xl border border-volt/30 bg-volt/5 p-4">
                <p className="mb-3 flex items-center gap-2 text-small font-bold text-volt">
                  <Package size={16} /> {t('جوا البوكس', 'Inside the box')}
                </p>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {p.contents.map((c) => (
                    <li key={c.en} className="flex items-center gap-2 text-small text-ink">
                      <Check size={14} className="text-volt" /> {n(c)}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div ref={buyRef} className="mt-7 flex flex-wrap items-center gap-3">
              <div className="flex items-center rounded-full border border-line-strong">
                <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} className="flex h-12 w-12 items-center justify-center text-muted hover:text-ink" aria-label={t('أقل', 'Less')}>
                  <Minus size={16} />
                </button>
                <span className="num w-8 text-center text-[1.1rem]">{qty}</span>
                <button type="button" onClick={() => setQty((q) => Math.min(10, q + 1))} className="flex h-12 w-12 items-center justify-center text-muted hover:text-ink" aria-label={t('أكتر', 'More')}>
                  <Plus size={16} />
                </button>
              </div>
              <button type="button" disabled={out} onClick={() => add(true)} className="btn-volt flex-1 py-3.5 text-[1rem]">
                {out ? t('خلص من المخزن', 'Sold out') : t('ضيف للسلة', 'Add to cart')} {!out && <span className="opacity-60">·</span>} {!out && money(size.price * qty)}
              </button>
            </div>
            <p className={cn('mt-3 text-small font-semibold', stock < 10 ? 'text-warn' : 'text-ok')}>
              {out ? t('هيرجع قريب. كلمنا على واتساب نبلغك.', 'Back soon. Message us on WhatsApp to get notified.') : stock < 10 ? t(`فاضل ${stock} بس في المخزن`, `Only ${stock} left`) : t('متاح، يتشحن النهارده', 'In stock, ships today')}
            </p>
            <ShipProgress subtotal={cartSubtotal + (out ? 0 : 0)} hasBox={cartHasBox} className="mt-4" />

            {/* tabs */}
            <div className="mt-8">
              <div className="flex gap-1 border-b border-line">
                {[
                  { k: 'desc' as const, l: t('الوصف', 'Details') },
                  { k: 'use' as const, l: t('طريقة الاستخدام', 'How to use') },
                  ...(p.facts ? [{ k: 'facts' as const, l: t('القيمة الغذائية', 'Nutrition') }] : []),
                ].map((x) => (
                  <button key={x.k} type="button" onClick={() => setTab(x.k)} className={cn('relative px-4 py-3 text-small font-bold', tab === x.k ? 'text-ink' : 'text-muted hover:text-ink')}>
                    {x.l}
                    {tab === x.k && <motion.span layoutId="pdp-tab" className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-volt" />}
                  </button>
                ))}
              </div>
              <AnimatePresence mode="wait">
                <motion.div key={tab} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="pt-5 text-body text-muted">
                  {tab === 'desc' && (
                    <div className="space-y-4">
                      <p>{n(p.desc)}</p>
                      <ul className="grid grid-cols-2 gap-2">
                        {p.benefits.map((b) => (
                          <li key={b.en} className="flex items-center gap-2 rounded-xl bg-surface px-3 py-2.5 text-small font-semibold text-ink">
                            <BadgeCheck size={15} className="text-volt" /> {n(b)}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {tab === 'use' && <p>{n(p.use)}</p>}
                  {tab === 'facts' && p.facts && (
                    <div className="rounded-2xl border-2 border-ink/80 p-4 text-ink">
                      <p className="h-display text-[1.6rem]">{t('القيمة الغذائية', 'Supplement facts')}</p>
                      <p className="border-b-8 border-ink/80 pb-2 text-small">{n(p.facts.serving)}</p>
                      {p.facts.rows.map((r) => (
                        <div key={r.k.en} className="flex justify-between border-b border-ink/30 py-2 text-small">
                          <span className="font-semibold">{n(r.k)}</span>
                          <span className="num" dir="ltr">
                            {r.v}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* frequently bought together */}
            {pair && (
              <div className="mt-8 rounded-3xl border border-line bg-surface p-4">
                <p className="mb-3 text-small font-bold text-ink">{t('بيتطلبوا مع بعض', 'Frequently bought together')}</p>
                <div className="flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.img} alt="" className="h-16 w-16 rounded-xl bg-raised object-cover" />
                  <Plus size={16} className="shrink-0 text-subtle" />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={pair.img} alt="" className="h-16 w-16 rounded-xl bg-raised object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 text-small text-muted">{n(pair.name)}</p>
                    <p className="font-extrabold text-ink">{money(size.price + priceOf(pair.id, pair.sizes[0].id))}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    addToCart(p.id, size.id, flavor, 1, false);
                    addToCart(pair.id, pair.sizes[0].id, pair.flavors?.[0]?.id, 1, true);
                  }}
                  className="btn-dark mt-3 w-full"
                >
                  {t('ضيف الاتنين', 'Add both')}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* reviews */}
      <section id="reviews" className="wrap pt-20">
        <div className="grid gap-8 lg:grid-cols-[320px_1fr]">
          <div className="rounded-3xl border border-line bg-surface p-6">
            <p className="num text-[4rem] leading-none text-ink">{p.rating.toFixed(1)}</p>
            <Stars value={p.rating} size={18} className="mt-2" />
            <p className="mt-2 text-small text-muted">{t(`من ${num(p.reviews)} تقييم`, `from ${num(p.reviews)} reviews`)}</p>
            <div className="mt-5 space-y-2">
              {[5, 4, 3, 2, 1].map((s, i) => {
                const pct = [78, 15, 5, 1, 1][i];
                return (
                  <div key={s} className="flex items-center gap-2 text-caption text-muted">
                    <span className="num w-3">{s}</span>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-raised">
                      <motion.div className="h-full bg-volt" initial={{ width: 0 }} whileInView={{ width: `${pct}%` }} viewport={{ once: true }} transition={{ duration: 0.8, ease: EASE }} />
                    </div>
                    <span className="num w-8 text-end" dir="ltr">
                      {pct}%
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
          <ul className="space-y-3">
            {REVIEWS.map((r, i) => (
              <motion.li key={i} initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.06, ease: EASE, duration: 0.5 }} className="rounded-3xl border border-line bg-surface p-5">
                <div className="flex items-center gap-3">
                  <Avatar m={{ name: r.name, hue: r.hue }} size={38} />
                  <div className="min-w-0 flex-1">
                    <p className="text-small font-bold text-ink">{lang === 'ar' ? r.name : r.en}</p>
                    <Stars value={r.r} size={12} />
                  </div>
                  <span className="flex items-center gap-1 text-caption font-bold text-ok">
                    <BadgeCheck size={14} /> {t('مشتري مؤكد', 'Verified buyer')}
                  </span>
                </div>
                <p className="mt-3 text-small leading-relaxed text-muted">{lang === 'ar' ? r.ar : r.enT}</p>
              </motion.li>
            ))}
          </ul>
        </div>
      </section>

      {related.length > 0 && (
        <section className="wrap pt-20">
          <h2 className="h-display mb-6 text-[clamp(1.8rem,4vw,2.6rem)] text-ink">{t('ممكن يعجبك كمان', 'You may also like')}</h2>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {related.map((x, i) => (
              <ProductCard key={x.id} p={x} i={i} />
            ))}
          </div>
        </section>
      )}

      {/* sticky mobile add-to-cart */}
      <AnimatePresence>
        {showBar && !out && (
          <motion.div initial={{ y: 100 }} animate={{ y: 0 }} exit={{ y: 100 }} transition={{ duration: 0.35, ease: EASE }} className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-canvas/90 p-3 backdrop-blur-xl">
            <div className="wrap flex items-center gap-3 !px-0 sm:!px-6">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.img} alt="" className="hidden h-11 w-11 rounded-xl object-cover sm:block" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-small font-bold text-ink">{n(p.name)}</p>
                <p className="text-caption text-muted">
                  {n(size.label)} · {money(size.price)}
                </p>
              </div>
              <button type="button" onClick={() => add(true)} className="btn-volt me-16 sm:me-20">
                {t('ضيف للسلة', 'Add to cart')}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
