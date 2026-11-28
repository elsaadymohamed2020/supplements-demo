'use client';

import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { Gift, Minus, Plus, ShoppingBag, Trash2, Truck } from 'lucide-react';
import { BRAND } from '@/config/brand';
import { productById } from '@/data/catalog';
import { useLang } from '@/context/LangContext';
import { useStore } from '@/store/store';
import { cn, EASE } from '@/lib/utils';
import { Empty, Sheet } from '@/components/ui';

/** two-stage progress: free delivery, then a free shaker */
export function ShipProgress({ subtotal, hasBox, className }: { subtotal: number; hasBox?: boolean; className?: string }) {
  const { t, money } = useLang();
  const shipLeft = BRAND.freeShippingOver - subtotal;
  const giftLeft = BRAND.giftOver - subtotal;
  const pct = Math.min(100, (subtotal / BRAND.giftOver) * 100);
  const shipMark = (BRAND.freeShippingOver / BRAND.giftOver) * 100;
  const msg =
    giftLeft <= 0
      ? t('🎁 مبروك! شحن مجاني + شيكر هدية', '🎁 Unlocked: free delivery + a free shaker')
      : shipLeft <= 0 || hasBox
        ? t(`الشحن مجاني ✅ زوّد ${money(giftLeft)} وخد شيكر هدية`, `Free delivery ✅ Add ${money(giftLeft)} for a free shaker`)
        : t(`زوّد ${money(shipLeft)} والشحن يبقى مجاني`, `Add ${money(shipLeft)} for free delivery`);
  return (
    <div className={cn('rounded-2xl border border-line bg-inset p-3.5', className)}>
      <p className="mb-2.5 text-small font-bold text-ink">{msg}</p>
      <div className="relative h-2.5 rounded-full bg-raised">
        <motion.div className="absolute inset-y-0 start-0 rounded-full bg-volt" initial={false} animate={{ width: `${pct}%` }} transition={{ duration: 0.7, ease: EASE }} />
        {[
          { at: shipMark, Icon: Truck, done: shipLeft <= 0 || hasBox },
          { at: 100, Icon: Gift, done: giftLeft <= 0 },
        ].map(({ at, Icon, done }, i) => (
          <span key={i} className={cn('absolute top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full ring-2 ring-inset transition-colors', done ? 'bg-volt text-on-volt ring-volt' : 'bg-surface text-muted ring-line-strong')} style={{ insetInlineStart: `calc(${at}% - 12px)` }}>
            <Icon size={12} strokeWidth={2.4} />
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

export function CartDrawer() {
  const { t, n, money, lang } = useLang();
  const { cart, cartOpen, setCartOpen, setQty, cartSubtotal, cartHasBox, priceOf, products, addToCart } = useStore();
  const ids = new Set(cart.map((l) => l.pid));
  const upsell = products.filter((p) => !ids.has(p.id) && ['creatine-mono', 'shaker', 'bcaa', 'preworkout-volt'].includes(p.id)).slice(0, 2);

  return (
    <Sheet
      open={cartOpen}
      onClose={() => setCartOpen(false)}
      title={
        <span className="flex items-center gap-2">
          <ShoppingBag size={18} className="text-volt" /> {t('سلتك', 'Your cart')}
        </span>
      }
      footer={
        cart.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-body">
              <span className="text-muted">{t('المجموع', 'Subtotal')}</span>
              <span className="text-[1.2rem] font-extrabold">{money(cartSubtotal)}</span>
            </div>
            <Link href="/checkout" onClick={() => setCartOpen(false)} className="btn-volt w-full py-3.5 text-[1rem]">
              {t('كمّل الطلب', 'Checkout')}
            </Link>
            <a
              href={waOrderLink(
                cart.map((l) => ({ name: n(productById(l.pid)!.name), qty: l.qty })),
                money(cartSubtotal),
                lang,
              )}
              target="_blank"
              rel="noreferrer"
              className="btn-ghost w-full"
            >
              {t('أو اطلب على واتساب', 'Or order on WhatsApp')}
            </a>
          </div>
        )
      }
    >
      {cart.length === 0 ? (
        <Empty
          icon={<ShoppingBag size={20} />}
          title={t('السلة فاضية', 'Your cart is empty')}
          sub={t('ابدأ بالكرياتين، أكتر حاجة بتتطلب عندنا.', 'Start with creatine, our best seller.')}
          action={
            <Link href="/shop" onClick={() => setCartOpen(false)} className="btn-volt">
              {t('تسوق دلوقتي', 'Shop now')}
            </Link>
          }
        />
      ) : (
        <div className="space-y-5">
          <ShipProgress subtotal={cartSubtotal} hasBox={cartHasBox} />
          <ul className="space-y-3">
            <AnimatePresence initial={false}>
              {cart.map((l) => {
                const p = productById(l.pid)!;
                const size = p.sizes.find((s) => s.id === l.size) ?? p.sizes[0];
                const fl = p.flavors?.find((f) => f.id === l.flavor);
                return (
                  <motion.li key={l.key} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.35, ease: EASE }} className="overflow-hidden">
                    <div className="flex gap-3 rounded-2xl border border-line bg-surface p-2.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.img} alt="" className="h-20 w-20 shrink-0 rounded-xl bg-raised object-cover" />
                      <div className="flex min-w-0 flex-1 flex-col">
                        <Link href={`/product/${p.id}`} onClick={() => setCartOpen(false)} className="line-clamp-1 text-small font-bold text-ink hover:text-volt">
                          {n(p.name)}
                        </Link>
                        <p className="text-caption text-muted">
                          {n(size.label)}
                          {fl && (
                            <>
                              {' · '}
                              <span className="me-1 inline-block h-2 w-2 rounded-full align-middle" style={{ background: fl.hex }} />
                              {n(fl.name)}
                            </>
                          )}
                        </p>
                        <div className="mt-auto flex items-center justify-between gap-2">
                          <div className="flex items-center rounded-full border border-line-strong">
                            <button type="button" onClick={() => setQty(l.key, l.qty - 1)} className="flex h-8 w-8 items-center justify-center text-muted hover:text-ink" aria-label={t('أقل', 'Less')}>
                              {l.qty === 1 ? <Trash2 size={13} /> : <Minus size={13} />}
                            </button>
                            <span className="num w-6 text-center text-small">{l.qty}</span>
                            <button type="button" onClick={() => setQty(l.key, l.qty + 1)} className="flex h-8 w-8 items-center justify-center text-muted hover:text-ink" aria-label={t('أكتر', 'More')}>
                              <Plus size={13} />
                            </button>
                          </div>
                          <span className="text-small font-extrabold">{money(priceOf(l.pid, l.size) * l.qty)}</span>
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
              <p className="mb-2.5 text-small font-bold text-muted">{t('ناس كتير بتضيف معاهم', 'Often added together')}</p>
              <div className="grid grid-cols-2 gap-2.5">
                {upsell.map((p) => (
                  <button key={p.id} type="button" onClick={() => addToCart(p.id, p.sizes[0].id, p.flavors?.[0]?.id, 1, false)} className="group flex items-center gap-2 rounded-2xl border border-line bg-surface p-2 text-start transition-colors hover:border-volt/60">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.img} alt="" className="h-12 w-12 shrink-0 rounded-lg bg-raised object-cover" />
                    <span className="min-w-0">
                      <span className="line-clamp-1 text-caption font-bold text-ink">{n(p.name)}</span>
                      <span className="flex items-center gap-1 text-caption text-volt">
                        <Plus size={11} /> {money(p.sizes[0].price)}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </Sheet>
  );
}
