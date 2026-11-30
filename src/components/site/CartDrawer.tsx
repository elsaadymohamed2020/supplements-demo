'use client';

import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Gift, Lock, MessageCircle, Minus, Plus, ShieldCheck, ShoppingBag, Trash2, Truck, Wallet, Zap } from 'lucide-react';
import { BRAND } from '@/config/brand';
import { productById } from '@/data/catalog';
import { tierOf } from '@/data/content';
import { useLang } from '@/context/LangContext';
import { computeTotals, useStore } from '@/store/store';
import { cn, EASE } from '@/lib/utils';
import { Sheet } from '@/components/ui';
import { ProductStage } from './ProductCard';
import { BoxArt, boxNames } from '@/components/box/BoxArt';

/** two-stage progress: free delivery, then a free shaker */
export function ShipProgress({ subtotal, hasBox, className }: { subtotal: number; hasBox?: boolean; className?: string }) {
  const { t, money } = useLang();
  const shipLeft = BRAND.freeShippingOver - subtotal;
  const giftLeft = BRAND.giftOver - subtotal;
  const pct = Math.min(100, (subtotal / BRAND.giftOver) * 100);
  const shipMark = (BRAND.freeShippingOver / BRAND.giftOver) * 100;
  const shipDone = shipLeft <= 0 || !!hasBox;
  const giftDone = giftLeft <= 0;
  const msg = giftDone
    ? t('مبروك! شحن مجاني + شيكر هدية مع طلبك', 'Unlocked: free delivery + a free shaker')
    : shipDone
      ? t(`الشحن مجاني. زوّد ${money(giftLeft)} وخد شيكر هدية`, `Free delivery unlocked. Add ${money(giftLeft)} for a free shaker`)
      : t(`زوّد ${money(shipLeft)} والشحن يبقى مجاني`, `Add ${money(shipLeft)} for free delivery`);
  const marks = [
    { at: shipMark, Icon: Truck, done: shipDone, label: t('شحن مجاني', 'Free delivery') },
    { at: 100, Icon: Gift, done: giftDone, label: t('شيكر هدية', 'Free shaker') },
  ];
  return (
    <div className={cn('rounded-[1.3rem] border border-line bg-inset p-4', className)}>
      <div className="flex items-center gap-3">
        <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors', giftDone || shipDone ? 'bg-volt text-on-volt' : 'bg-raised text-volt')}>{giftDone ? <Gift size={17} /> : <Truck size={17} />}</span>
        <AnimatePresence mode="wait" initial={false}>
          <motion.p key={msg} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }} className="min-w-0 text-small font-bold leading-snug text-ink">
            {msg}
          </motion.p>
        </AnimatePresence>
      </div>
      <div className="relative mx-3 mt-4 h-2 rounded-full bg-raised">
        <motion.div className="absolute inset-y-0 start-0 rounded-full bg-volt shadow-[0_0_16px_rgb(var(--volt)/0.5)]" initial={false} animate={{ width: `${pct}%` }} transition={{ duration: 0.8, ease: EASE }} />
        {marks.map(({ at, Icon, done }, i) => (
          <span key={i} className={cn('absolute top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full ring-2 ring-inset transition-colors duration-500', done ? 'bg-volt text-on-volt ring-volt' : 'bg-surface text-muted ring-line-strong')} style={{ insetInlineStart: `calc(${at}% - 12px)` }}>
            <Icon size={12} strokeWidth={2.4} />
          </span>
        ))}
      </div>
      <div className="relative mt-3 h-4 text-[0.68rem] font-bold">
        {marks.map(({ at, done, label }, i) => (
          <span key={i} className={cn('absolute top-0 whitespace-nowrap transition-colors', done ? 'text-volt' : 'text-subtle')} style={at >= 100 ? { insetInlineEnd: 0 } : { insetInlineStart: `calc(${at}% - 2.5rem)`, width: '5rem', textAlign: 'center' }}>
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}

export function waOrderLink(lines: { name: string; qty: number }[], total: string, lang: 'ar' | 'en') {
  const head = lang === 'ar' ? 'السلام عليكم، عايز أطلب من فورمتك:' : 'Hi Formetak, I’d like to order:';
  const body = lines.map((l) => `• ${l.name} × ${l.qty}`).join('\n');
  const tail = lang === 'ar' ? `الإجمالي: ${total}` : `Total: ${total}`;
  return `https://wa.me/${BRAND.whatsapp}?text=${encodeURIComponent(`${head}\n${body}\n${tail}`)}`;
}

const UPSELL = ['creatine-mono', 'shaker', 'bcaa', 'preworkout-volt', 'whey-isolate', 'omega3'];

export function CartDrawer() {
  const { t, n, money, lang } = useLang();
  const { cart, cartOpen, setCartOpen, setQty, cartSubtotal, cartHasBox, cartCount, priceOf, linePrice, visibleProducts, addToCart, stockOf, me } = useStore();
  const Arrow = lang === 'ar' ? ArrowLeft : ArrowRight;
  const close = () => setCartOpen(false);
  const ids = new Set(cart.map((l) => l.pid));
  const upsell = UPSELL.map((id) => visibleProducts.find((p) => p.id === id)).filter((p): p is NonNullable<typeof p> => !!p && !ids.has(p.id) && stockOf(p.id) > 0).slice(0, 4);
  const tierShip = me ? tierOf(me.lifetime).id !== 'bronze' : false;
  const tot = computeTotals(cartSubtotal, cartHasBox, undefined, tierShip);
  const points = Math.floor(tot.total * BRAND.pointsPerEGP);
  const starter = visibleProducts.find((p) => p.id === 'creatine-mono');

  return (
    <Sheet
      open={cartOpen}
      onClose={close}
      title={
        <span className="flex items-center gap-2.5">
          <ShoppingBag size={18} className="text-volt" /> {t('سلتك', 'Your cart')}
          {cartCount > 0 && (
            <span className="num flex h-6 min-w-6 items-center justify-center rounded-full bg-volt px-1.5 text-[0.8rem] text-on-volt" dir="ltr">
              {cartCount}
            </span>
          )}
        </span>
      }
      footer={
        cart.length > 0 && (
          <div className="space-y-3">
            <dl className="space-y-1.5 text-small">
              <div className="flex items-center justify-between">
                <dt className="text-muted">{t('المنتجات', 'Subtotal')}</dt>
                <dd className="font-bold text-ink">{money(tot.subtotal)}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-muted">{t('الشحن', 'Delivery')}</dt>
                <dd className={tot.shipping === 0 ? 'font-bold text-volt' : 'font-bold text-ink'}>{tot.shipping === 0 ? t('مجاني', 'Free') : money(tot.shipping)}</dd>
              </div>
              <div className="flex items-end justify-between border-t border-line pt-2.5">
                <dt className="font-bold text-ink">
                  {t('الإجمالي', 'Total')}
                  <span className="ms-2 inline-flex items-center gap-0.5 text-caption font-bold text-volt">
                    <Zap size={11} /> +{points}
                  </span>
                </dt>
                <dd>
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.span key={tot.total} initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -10, opacity: 0 }} transition={{ duration: 0.3, ease: EASE }} className="block text-[1.4rem] font-extrabold leading-none text-ink">
                      {money(tot.total)}
                    </motion.span>
                  </AnimatePresence>
                </dd>
              </div>
            </dl>
            <Link href="/checkout" onClick={close} className="btn-volt group w-full py-4 text-[1rem]">
              <Lock size={15} strokeWidth={2.6} />
              {t('كمّل الطلب', 'Checkout')}
              <Arrow size={17} strokeWidth={2.6} className="transition-transform duration-300 ltr:group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
            </Link>
            <a
              href={waOrderLink(
                cart.map((l) => ({ name: n(productById(l.pid)!.name) + (l.box ? `: ${boxNames(l.box.picks, n).join(' + ')}` : ''), qty: l.qty })),
                money(cartSubtotal),
                lang,
              )}
              target="_blank"
              rel="noreferrer"
              className="btn-ghost w-full py-2.5 text-small"
            >
              <MessageCircle size={15} className="text-wa" /> {t('أو اطلب على واتساب', 'Or order on WhatsApp')}
            </a>
            <p className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[0.7rem] font-semibold text-subtle">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck size={12} /> {t('أصلي ١٠٠٪', '100% original')}
              </span>
              <span className="inline-flex items-center gap-1">
                <Wallet size={12} /> {t('كاش عند الاستلام', 'Cash on delivery')}
              </span>
              <span className="inline-flex items-center gap-1">
                <Lock size={12} /> {t('دفع آمن', 'Secure payment')}
              </span>
            </p>
          </div>
        )
      }
    >
      {cart.length === 0 ? (
        <div className="flex flex-col items-center pt-4 text-center">
          {starter && (
            <motion.div initial={{ opacity: 0, y: 16, rotate: -4 }} animate={{ opacity: 1, y: 0, rotate: -4 }} transition={{ duration: 0.6, ease: EASE }}>
              <ProductStage p={starter} className="h-44 w-36 rounded-[1.6rem]" artClass="animate-float" />
            </motion.div>
          )}
          <p className="h-display mt-7 text-[2rem] text-ink">{t('السلة فاضية', 'Your cart is empty')}</p>
          <p className="mt-2 max-w-[18rem] text-small text-muted">{t('ابدأ بالكرياتين، أكتر حاجة بتتطلب عندنا.', 'Start with creatine, our best seller.')}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Link href="/shop" onClick={close} className="btn-volt">
              {t('تسوق دلوقتي', 'Shop now')} <Arrow size={16} />
            </Link>
            <Link href="/shop?cat=boxes" onClick={close} className="btn-ghost">
              {t('البوكسات', 'Boxes')}
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <ShipProgress subtotal={cartSubtotal} hasBox={cartHasBox} />

          <ul>
            <AnimatePresence initial={false}>
              {cart.map((l) => {
                const p = productById(l.pid)!;
                const size = p.sizes.find((s) => s.id === l.size) ?? p.sizes[0];
                const fl = p.flavors?.find((f) => f.id === l.flavor);
                const unit = linePrice(l);
                const href = l.box ? '/box-builder' : `/product/${p.id}`;
                return (
                  <motion.li
                    key={l.key}
                    layout
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0, x: lang === 'ar' ? -60 : 60 }}
                    transition={{ duration: 0.4, ease: EASE }}
                    className="overflow-hidden"
                  >
                    <div className="pb-3">
                      <div className="flex gap-3.5 rounded-[1.4rem] border border-line bg-surface p-2.5">
                        <Link href={href} onClick={close} className="shrink-0" aria-label={n(p.name)}>
                          {l.box ? (
                            <BoxArt picks={l.box.picks} color={l.box.color} name={l.box.name} small className="h-[108px] w-[88px] rounded-2xl" />
                          ) : (
                            <ProductStage p={p} flavor={l.flavor} className="h-[108px] w-[88px] rounded-2xl" artClass="h-[94%] w-[94%]" />
                          )}
                        </Link>
                        <div className="flex min-w-0 flex-1 flex-col py-1">
                          <div className="flex items-start justify-between gap-2">
                            <Link href={href} onClick={close} className="line-clamp-2 text-small font-bold leading-snug text-ink hover:text-volt">
                              {n(p.name)}
                              {l.box?.name && <span className="text-volt"> · {l.box.name}</span>}
                            </Link>
                            <button type="button" onClick={() => setQty(l.key, 0)} className="-me-1 -mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-subtle transition-colors hover:bg-red/10 hover:text-red" aria-label={t('شيل من السلة', 'Remove')}>
                              <Trash2 size={15} />
                            </button>
                          </div>
                          {l.box && <p className="mt-0.5 line-clamp-2 text-caption text-muted">{boxNames(l.box.picks, n).join(' · ')}</p>}
                          <p className={cn('mt-0.5 flex min-w-0 items-center gap-1.5 text-caption text-muted', l.box && 'hidden')}>
                            <span className="truncate">{n(size.label)}</span>
                            {fl && (
                              <>
                                <span className="opacity-50">·</span>
                                <span className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-white/20" style={{ background: fl.hex }} />
                                <span className="truncate">{n(fl.name)}</span>
                              </>
                            )}
                          </p>
                          <div className="mt-auto flex items-end justify-between gap-2 pt-2">
                            <div className="flex items-center rounded-full border border-line-strong bg-inset">
                              <button type="button" onClick={() => setQty(l.key, l.qty - 1)} className="flex h-8 w-8 items-center justify-center text-muted hover:text-ink" aria-label={l.qty === 1 ? t('شيل من السلة', 'Remove') : t('أقل', 'Less')}>
                                {l.qty === 1 ? <Trash2 size={13} /> : <Minus size={13} />}
                              </button>
                              <span className="relative flex h-8 w-6 items-center justify-center overflow-hidden">
                                <AnimatePresence mode="popLayout" initial={false}>
                                  <motion.span key={l.qty} initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -12, opacity: 0 }} transition={{ duration: 0.22, ease: EASE }} className="num text-small text-ink">
                                    {l.qty}
                                  </motion.span>
                                </AnimatePresence>
                              </span>
                              <button type="button" disabled={l.qty >= 10} onClick={() => setQty(l.key, l.qty + 1)} className="flex h-8 w-8 items-center justify-center text-muted hover:text-ink disabled:opacity-30" aria-label={t('أكتر', 'More')}>
                                <Plus size={13} />
                              </button>
                            </div>
                            <div className="min-w-0 text-end">
                              {l.qty > 1 && (
                                <span className="block text-[0.68rem] text-subtle" dir="ltr">
                                  {money(unit)} × {l.qty}
                                </span>
                              )}
                              <AnimatePresence mode="popLayout" initial={false}>
                                <motion.span key={unit * l.qty} initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -8, opacity: 0 }} transition={{ duration: 0.25, ease: EASE }} className="block text-small font-extrabold text-ink">
                                  {money(unit * l.qty)}
                                </motion.span>
                              </AnimatePresence>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>

          {upsell.length > 0 && (
            <div>
              <div className="mb-3 flex items-baseline justify-between gap-3">
                <p className="text-small font-extrabold text-ink">{t('كمّل الستاك', 'Complete your stack')}</p>
                <p className="text-caption text-subtle">{t('ناس كتير بتضيفهم', 'Often added together')}</p>
              </div>
              <div className="no-scrollbar -mx-5 flex snap-x gap-2.5 overflow-x-auto px-5 pb-1">
                {upsell.map((p) => (
                  <div key={p.id} className="w-[148px] shrink-0 snap-start overflow-hidden rounded-[1.3rem] border border-line bg-surface">
                    <Link href={`/product/${p.id}`} onClick={close} aria-label={n(p.name)}>
                      <ProductStage p={p} flavor={p.flavors?.[0]?.id} className="aspect-square" artClass="h-[84%] w-[84%]" />
                    </Link>
                    <div className="p-2.5">
                      <p className="line-clamp-1 text-caption font-bold text-ink">{n(p.name)}</p>
                      <div className="mt-1.5 flex items-center justify-between gap-1">
                        <span className="truncate text-caption font-extrabold text-ink">{money(p.sizes[0].price)}</span>
                        <button
                          type="button"
                          onClick={() => addToCart(p.id, p.sizes[0].id, p.flavors?.[0]?.id, 1, false)}
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-volt text-on-volt transition-transform duration-300 hover:rotate-90 hover:scale-110"
                          aria-label={t(`ضيف ${n(p.name)}`, `Add ${n(p.name)}`)}
                        >
                          <Plus size={15} strokeWidth={2.8} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </Sheet>
  );
}
