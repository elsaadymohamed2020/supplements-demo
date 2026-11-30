'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Copy, Gift, MapPin, MessageCircle, Package, PartyPopper, Smartphone, Ticket, Truck, Zap } from 'lucide-react';
import { BRAND, GOVERNORATES, PAY_ACCOUNTS } from '@/config/brand';
import { productById } from '@/data/catalog';
import { BoxArt, boxNames } from '@/components/box/BoxArt';
import { useLang } from '@/context/LangContext';
import { drawEntries, useStore } from '@/store/store';
import { ORDER_FLOW, ORDER_STATUS, ORDER_STEP_COPY, PAY_METHOD, PAY_STATUS } from '@/lib/labels';
import { cn, EASE } from '@/lib/utils';
import { Empty, Pill, Skeleton } from '@/components/ui';

const STEP_ICON = [Check, Check, Package, Truck, PartyPopper];

function Burst() {
  const bits = Array.from({ length: 26 });
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {bits.map((_, i) => {
        const a = (i / bits.length) * Math.PI * 2;
        const d = 120 + (i % 5) * 40;
        return (
          <motion.span
            key={i}
            className="absolute left-1/2 top-1/3 h-2.5 w-2.5 rounded-sm"
            style={{ background: i % 3 === 0 ? '#fff' : i % 3 === 1 ? 'rgb(var(--volt))' : 'rgb(var(--volt-deep))' }}
            initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 1 }}
            animate={{ x: Math.cos(a) * d, y: Math.sin(a) * d + 80, opacity: 0, rotate: 260, scale: 0.6 }}
            transition={{ duration: 1.4, ease: 'easeOut', delay: 0.15 }}
          />
        );
      })}
    </div>
  );
}

function OrderInner() {
  const { id } = useParams<{ id: string }>();
  const sp = useSearchParams();
  const isNew = sp.get('new') === '1';
  const { t, n, money, date, lang } = useLang();
  const { ready, orderById, s } = useStore();
  const [copied, setCopied] = useState(false);
  const o = ready ? orderById(decodeURIComponent(id)) : undefined;

  useEffect(() => {
    if (isNew) window.scrollTo({ top: 0 });
  }, [isNew]);

  if (!ready) return <div className="wrap py-16"><Skeleton className="h-96" /></div>;
  if (!o)
    return (
      <div className="wrap py-20">
        <Empty icon={<Package size={20} />} title={t('مش لاقيين الطلب ده', 'We couldn’t find that order')} sub={t('اتأكد من رقم الطلب.', 'Double-check the order number.')} action={<Link href="/track" className="btn-volt">{t('تتبع طلب تاني', 'Track another order')}</Link>} />
      </div>
    );

  const cancelled = o.status === 'cancelled';
  const stepIdx = ORDER_FLOW.indexOf(o.status);
  const draw = s.challenges.find((c) => c.kind === 'draw');
  const waMsg = encodeURIComponent(lang === 'ar' ? `السلام عليكم، بخصوص طلبي رقم ${o.id}` : `Hi, about my order ${o.id}`);
  const when = (st: string) => o.timeline.find((x) => x.s === st)?.at;

  return (
    <div className="wrap pb-16 pt-8 lg:pt-12">
      {isNew && (
        <motion.section initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.7, ease: EASE }} className="relative mb-8 overflow-hidden rounded-[2rem] bg-volt p-7 text-on-volt sm:p-10">
          <Burst />
          <div className="relative">
            <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 14, delay: 0.1 }} className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-on-volt text-volt">
              <Check size={28} strokeWidth={3} />
            </motion.span>
            <h1 className="h-display text-[clamp(2.2rem,6vw,4rem)]">{t('طلبك وصلنا! 💪', 'Order placed! 💪')}</h1>
            <p className="mt-2 max-w-xl text-body font-semibold opacity-80">{t(`شكرًا يا ${o.name.split(' ')[0]}. هنكلمك على واتساب على ${o.phone} قبل ما المندوب يتحرك.`, `Thanks ${o.name.split(' ')[0]}! We’ll WhatsApp ${o.phone} before dispatch.`)}</p>
            <div className="mt-5 flex flex-wrap gap-2 text-small font-bold">
              <span className="rounded-full bg-on-volt/10 px-3 py-1.5">
                <Zap size={13} className="-mt-0.5 me-1 inline" /> +{o.points} {t('نقطة', 'points')}
              </span>
              {draw && (
                <span className="rounded-full bg-on-volt/10 px-3 py-1.5">
                  <Ticket size={13} className="-mt-0.5 me-1 inline" /> {t(`${drawEntries(o.total) === 2 ? 'فرصتين' : 'فرصة'} في ${n(draw.title)}`, `${drawEntries(o.total)} ${drawEntries(o.total) === 2 ? 'entries' : 'entry'} in ${n(draw.title)}`)}
                </span>
              )}
              {o.gift && (
                <span className="rounded-full bg-on-volt/10 px-3 py-1.5">
                  <Gift size={13} className="-mt-0.5 me-1 inline" /> {t('شيكر هدية', 'Free shaker')}
                </span>
              )}
            </div>
          </div>
        </motion.section>
      )}

      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-2">{t('تتبع الطلب', 'Order tracking')}</p>
          <h2 className="h-display text-[clamp(2rem,5vw,3.2rem)] text-ink">
            <span dir="ltr">{o.id}</span>
          </h2>
          <p className="mt-1 text-small text-muted">{date(o.createdAt, { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' })}</p>
        </div>
        <Pill tone={ORDER_STATUS[o.status].tone} className="px-3 py-1 text-small">
          {n(ORDER_STATUS[o.status].label)}
        </Pill>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <div className="space-y-6">
          {/* tracker */}
          <section className="card p-5 sm:p-7">
            {cancelled ? (
              <p className="text-body font-bold text-red">{n(ORDER_STEP_COPY.cancelled)}</p>
            ) : (
              <ol className="relative space-y-0">
                {ORDER_FLOW.map((st, i) => {
                  const done = i <= stepIdx;
                  const current = i === stepIdx;
                  const Icon = STEP_ICON[i];
                  const at = when(st);
                  return (
                    <li key={st} className="relative flex gap-4 pb-7 last:pb-0">
                      {i < ORDER_FLOW.length - 1 && (
                        <span className="absolute start-[19px] top-10 h-[calc(100%-2.5rem)] w-0.5 bg-line">
                          <motion.span className="block w-full bg-volt" initial={{ height: 0 }} animate={{ height: i < stepIdx ? '100%' : '0%' }} transition={{ duration: 0.6, delay: i * 0.15, ease: EASE }} />
                        </span>
                      )}
                      <motion.span
                        initial={{ scale: 0.6, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ delay: i * 0.12, type: 'spring', stiffness: 300, damping: 20 }}
                        className={cn('relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full', done ? 'bg-volt text-on-volt' : 'border border-line-strong bg-surface text-subtle')}
                      >
                        {current && <span className="absolute inset-0 animate-ping rounded-full bg-volt/40" />}
                        <Icon size={17} strokeWidth={2.5} className="relative" />
                      </motion.span>
                      <div className="pt-1.5">
                        <p className={cn('font-bold', done ? 'text-ink' : 'text-subtle')}>{n(ORDER_STEP_COPY[st])}</p>
                        {at && <p className="text-caption text-muted">{date(at, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</p>}
                        {current && st === 'shipped' && <p className="mt-1 text-caption font-bold text-volt">{t('المندوب هيكلمك قبل ما يوصل', 'The courier will call before arriving')}</p>}
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
            <p className="mt-6 flex items-center gap-2 rounded-2xl bg-inset p-3 text-caption text-muted">
              <span className="h-2 w-2 animate-pulse rounded-full bg-ok" /> {t('الصفحة دي بتتحدث لوحدها أول ما حالة طلبك تتغير.', 'This page updates live as your order moves.')}
            </p>
          </section>

          {/* payment */}
          <section className="card p-5 sm:p-7">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h3 className="font-extrabold">{t('الدفع', 'Payment')}</h3>
              <Pill tone={PAY_STATUS[o.pay.status].tone}>{n(PAY_STATUS[o.pay.status].label)}</Pill>
            </div>
            <p className="text-small text-muted">
              {n(PAY_METHOD[o.pay.method].label)}
              {o.pay.last4 && (
                <span dir="ltr">
                  {' '}
                  •••• {o.pay.last4}
                </span>
              )}
            </p>
            <AnimatePresence>
              {o.pay.method === 'fawry' && o.pay.status === 'unpaid' && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-4 rounded-2xl border border-warn/40 bg-warn/10 p-4">
                  <p className="text-small font-bold text-warn">{t('كود الدفع في فوري', 'Your Fawry reference')}</p>
                  <div className="mt-2 flex items-center justify-between gap-3">
                    <span className="num text-[1.8rem] tracking-wider text-ink" dir="ltr">
                      {o.pay.ref}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(o.pay.ref ?? '');
                        setCopied(true);
                      }}
                      className="btn-dark px-3 py-2 text-caption"
                    >
                      <Copy size={13} /> {copied ? t('اتنسخ', 'Copied') : t('نسخ', 'Copy')}
                    </button>
                  </div>
                  <p className="mt-2 text-caption text-muted">{t(`ادفع ${money(o.total)} في أي فرع فوري خلال ٤٨ ساعة.`, `Pay ${money(o.total)} at any Fawry outlet within 48 hours.`)}</p>
                </motion.div>
              )}
              {o.pay.status === 'awaiting' && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-4 rounded-2xl border border-line bg-inset p-4 text-small text-muted">
                  <Smartphone size={15} className="-mt-0.5 me-1.5 inline text-volt" />
                  {t(`بنراجع تحويلك على ${o.pay.method === 'instapay' ? PAY_ACCOUNTS.instapay : PAY_ACCOUNTS.vodafone}. هيتأكد خلال دقايق.`, `We’re checking your transfer to ${o.pay.method === 'instapay' ? PAY_ACCOUNTS.instapay : PAY_ACCOUNTS.vodafone}. Usually confirmed within minutes.`)}
                </motion.div>
              )}
            </AnimatePresence>
          </section>
        </div>

        {/* items + address */}
        <div className="space-y-6">
          <section className="card p-5 sm:p-6">
            <h3 className="mb-4 font-extrabold">{t('المنتجات', 'Items')}</h3>
            <ul className="space-y-3">
              {o.items.map((it, i) => {
                const p = productById(it.pid);
                if (!p) return null;
                return (
                  <li key={i} className="flex items-center gap-3">
                    {it.box ? (
                      <BoxArt picks={it.box.picks} color={it.box.color} name={it.box.name} small className="h-14 w-14 shrink-0 rounded-xl" />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.img} alt="" className="h-14 w-14 rounded-xl bg-raised object-cover" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-1 text-small font-bold">
                        {n(p.name)}
                        {it.box?.name && <span className="text-volt"> · {it.box.name}</span>}
                      </p>
                      {it.box && <p className="line-clamp-2 text-caption text-muted">{boxNames(it.box.picks, n).join(' · ')}</p>}
                      <p className="text-caption text-muted">
                        {n(p.sizes.find((z) => z.id === it.size)?.label ?? p.sizes[0].label)}
                        {it.flavor && ` · ${n(p.flavors?.find((f) => f.id === it.flavor)?.name ?? { ar: '', en: '' })}`} × {it.qty}
                      </p>
                    </div>
                    <span className="text-small font-bold">{money(it.price * it.qty)}</span>
                  </li>
                );
              })}
            </ul>
            <dl className="mt-5 space-y-1.5 border-t border-line pt-4 text-small">
              <div className="flex justify-between text-muted">
                <dt>{t('المنتجات', 'Subtotal')}</dt>
                <dd>{money(o.subtotal)}</dd>
              </div>
              {o.discount > 0 && (
                <div className="flex justify-between text-ok">
                  <dt>
                    {t('خصم', 'Discount')} {o.coupon && <span dir="ltr">({o.coupon})</span>}
                  </dt>
                  <dd>- {money(o.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between text-muted">
                <dt>{t('الشحن', 'Delivery')}</dt>
                <dd>{o.shipping ? money(o.shipping) : t('مجاني', 'Free')}</dd>
              </div>
              <div className="flex justify-between pt-1 text-[1.1rem] font-extrabold">
                <dt>{t('الإجمالي', 'Total')}</dt>
                <dd>{money(o.total)}</dd>
              </div>
            </dl>
          </section>
          <section className="card p-5 sm:p-6">
            <h3 className="mb-3 flex items-center gap-2 font-extrabold">
              <MapPin size={16} className="text-volt" /> {t('العنوان', 'Address')}
            </h3>
            <p className="text-small text-muted">
              {o.name} · <span dir="ltr">{o.phone}</span>
            </p>
            <p className="text-small text-muted">
              {o.address}، {o.city}، {n(GOVERNORATES[o.gov] ?? GOVERNORATES[0])}
            </p>
          </section>
          <div className="flex flex-col gap-2 sm:flex-row">
            <a href={`https://wa.me/${BRAND.whatsapp}?text=${waMsg}`} target="_blank" rel="noreferrer" className="btn flex-1 bg-wa text-white">
              <MessageCircle size={17} /> {t('كلمنا عن الطلب', 'Ask about this order')}
            </a>
            <Link href="/challenges" className="btn-ghost flex-1">
              {t('اشترك في تحدي', 'Join a challenge')}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function OrderPage() {
  return (
    <Suspense fallback={<div className="wrap py-20" />}>
      <OrderInner />
    </Suspense>
  );
}
