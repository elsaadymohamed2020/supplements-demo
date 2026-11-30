'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { Banknote, Check, ChevronDown, Copy, CreditCard, Gift, Lock, ShieldCheck, Smartphone, Store, Tag, Truck, Zap } from 'lucide-react';
import { BRAND, GOVERNORATES, PAY_ACCOUNTS, type L } from '@/config/brand';
import { productById } from '@/data/catalog';
import { tierOf } from '@/data/content';
import { useLang } from '@/context/LangContext';
import { computeTotals, useStore, type PayMethod } from '@/store/store';
import { PAY_METHOD } from '@/lib/labels';
import { cn, EASE } from '@/lib/utils';
import { Empty, Mark, Modal } from '@/components/ui';
import { ProductStage } from '@/components/site/ProductCard';
import { BoxArt, boxNames } from '@/components/box/BoxArt';

const PHONE_RE = /^01[0125]\d{8}$/;

const METHOD_ICON: Record<PayMethod, typeof Banknote> = { cod: Banknote, card: CreditCard, instapay: Zap, vodafone: Smartphone, fawry: Store };
const l = (ar: string, en: string): L => ({ ar, en });
const METHOD_SUB: Record<PayMethod, L> = {
  cod: l('ادفع كاش للمندوب لما الأوردر يوصلك', 'Pay the courier when your order arrives'),
  card: l('فيزا · ماستركارد · ميزة', 'Visa · Mastercard · Meeza'),
  instapay: l('تحويل لحظي من أي بنك', 'Instant transfer from any bank'),
  vodafone: l('ادفع من محفظتك', 'Pay from your wallet'),
  fawry: l('ادفع في أي فرع فوري', 'Pay at any Fawry outlet'),
};

/** smooth-scroll that cooperates with Lenis when it's running */
function scrollToEl(el: Element | null) {
  if (!el) return;
  const lenis = (window as unknown as { __lenis?: { scrollTo: (t: HTMLElement, o?: { offset?: number }) => void } }).__lenis;
  if (lenis) lenis.scrollTo(el as HTMLElement, { offset: -140 });
  else el.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

export default function CheckoutPage() {
  const { t, n, money, lang } = useLang();
  const { cart, cartSubtotal, cartHasBox, linePrice, me, ready, findCoupon, placeOrder } = useStore();
  const router = useRouter();

  const [f, setF] = useState({ name: '', phone: '', gov: 0, city: '', address: '', note: '' });
  const [method, setMethod] = useState<PayMethod>('cod');
  const [card, setCard] = useState({ num: '', exp: '', cvc: '', holder: '' });
  const [ref, setRef] = useState('');
  const [code, setCode] = useState('');
  const [applied, setApplied] = useState<string | undefined>();
  const [couponMsg, setCouponMsg] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const [phase, setPhase] = useState<'idle' | 'otp' | 'processing'>('idle');
  const [otp, setOtp] = useState('');
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (ready && me) setF((x) => ({ ...x, name: x.name || me.name, phone: x.phone || me.phone, gov: x.gov || me.gov }));
  }, [ready, me]);

  const coupon = applied ? findCoupon(applied) : undefined;
  const tierShip = me ? tierOf(me.lifetime).id !== 'bronze' : false;
  const tot = useMemo(() => computeTotals(cartSubtotal, cartHasBox, coupon, tierShip), [cartSubtotal, cartHasBox, coupon, tierShip]);
  const gift = cartSubtotal >= BRAND.giftOver;

  const errs = {
    name: f.name.trim().length < 3,
    phone: !PHONE_RE.test(f.phone.replace(/\s+/g, '')),
    city: f.city.trim().length < 2,
    address: f.address.trim().length < 6,
    card: method === 'card' && (card.num.replace(/\s/g, '').length < 16 || !/^\d{2}\/\d{2}$/.test(card.exp) || card.cvc.length < 3),
  };
  const valid = !Object.values(errs).some(Boolean);
  const deliveryDone = !errs.name && !errs.phone && !errs.city && !errs.address;
  const payDone = deliveryDone && !errs.card;

  const applyCoupon = () => {
    const c = findCoupon(code);
    if (!c) return setCouponMsg(t('الكود ده مش موجود', 'That code doesn’t exist'));
    const check = computeTotals(cartSubtotal, cartHasBox, c, tierShip);
    if (check.couponError === 'used') return setCouponMsg(t('الكود ده اتستخدم قبل كده', 'This code was already used'));
    if (check.couponError === 'min') return setCouponMsg(t(`الكود ده لأوردر فوق ${money(c.min!)}`, `This code needs an order over ${money(c.min!)}`));
    setApplied(c.code);
    setCouponMsg(null);
  };

  const finish = () => {
    setPhase('processing');
    setTimeout(() => {
      const o = placeOrder({
        ...f,
        method,
        couponCode: applied,
        last4: method === 'card' ? card.num.replace(/\s/g, '').slice(-4) : undefined,
        ref: method === 'instapay' || method === 'vodafone' ? ref.trim() || undefined : undefined,
        gift,
      });
      router.push(`/order/${o.id}?new=1`);
    }, 1700);
  };

  const submit = () => {
    setTouched(true);
    if (!valid) {
      scrollToEl(document.querySelector('[data-invalid="true"]'));
      return;
    }
    if (method === 'card') setPhase('otp');
    else finish();
  };

  const copyAccount = (v: string) => {
    navigator.clipboard?.writeText(v).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  if (!ready) return <div className="wrap min-h-[60vh] py-20" />;
  if (cart.length === 0 && phase === 'idle')
    return (
      <div className="wrap py-20">
        <Empty
          title={t('السلة فاضية', 'Your cart is empty')}
          sub={t('ضيف منتجات الأول وبعدين كمّل الطلب.', 'Add some products first.')}
          action={
            <Link href="/shop" className="btn-volt">
              {t('روح المتجر', 'Go to shop')}
            </Link>
          }
        />
      </div>
    );

  const field = (k: keyof typeof f, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => {
    const bad = touched && (errs as Record<string, boolean>)[k];
    return (
      <label className="block min-w-0" data-invalid={bad ? 'true' : undefined}>
        <span className="label">{label}</span>
        <input value={f[k] as string} onChange={(e) => setF({ ...f, [k]: e.target.value })} className={cn('field', bad && 'border-red')} aria-invalid={bad || undefined} {...props} />
        {bad && <span className="mt-1 block text-caption text-red">{k === 'phone' ? t('رقم موبايل مصري من ١١ رقم يبدأ بـ 01', 'An 11-digit Egyptian mobile starting with 01') : t('الحقل ده مطلوب', 'This field is required')}</span>}
      </label>
    );
  };

  const steps = [
    { id: 'step-delivery', l: t('التوصيل', 'Delivery'), done: deliveryDone },
    { id: 'step-payment', l: t('الدفع', 'Payment'), done: payDone },
    { id: 'step-confirm', l: t('التأكيد', 'Confirm'), done: false },
  ];
  const current = steps.findIndex((s) => !s.done);

  const ctaLabel = method === 'card' ? t(`ادفع ${money(tot.total)}`, `Pay ${money(tot.total)}`) : t(`أكّد الطلب · ${money(tot.total)}`, `Place order · ${money(tot.total)}`);
  const trust = (
    <ul className="grid grid-cols-3 gap-2 text-center">
      {[
        { Icon: Lock, l: t('دفع آمن', 'Secure checkout') },
        { Icon: ShieldCheck, l: t('أصلي ١٠٠٪', '100% original') },
        { Icon: Banknote, l: t('كاش عند الاستلام', 'Cash on delivery') },
      ].map(({ Icon, l: label }) => (
        <li key={label} className="flex min-w-0 flex-col items-center gap-1.5 rounded-2xl border border-line bg-inset px-2 py-3">
          <Icon size={16} className="text-volt" />
          <span className="text-[0.7rem] font-bold leading-tight text-muted">{label}</span>
        </li>
      ))}
    </ul>
  );

  const Summary = (
    <div className="space-y-5">
      <ul className="space-y-3.5">
        {cart.map((ln) => {
          const p = productById(ln.pid)!;
          const fl = p.flavors?.find((x) => x.id === ln.flavor);
          return (
            <li key={ln.key} className="flex items-center gap-3">
              <span className="relative shrink-0">
                {ln.box ? (
                  <BoxArt picks={ln.box.picks} color={ln.box.color} name={ln.box.name} small className="h-[68px] w-[56px] rounded-xl" />
                ) : (
                  <ProductStage p={p} flavor={ln.flavor} className="h-[68px] w-[56px] rounded-xl" artClass="h-[94%] w-[94%]" />
                )}
                <span className="num absolute -end-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-volt px-1 text-[0.7rem] text-on-volt ring-2 ring-surface" dir="ltr">
                  {ln.qty}
                </span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="line-clamp-1 text-small font-bold text-ink">
                  {n(p.name)}
                  {ln.box?.name && <span className="text-volt"> · {ln.box.name}</span>}
                </span>
                {ln.box && <span className="line-clamp-1 text-caption text-muted">{boxNames(ln.box.picks, n).join(' · ')}</span>}
                <span className={cn('flex min-w-0 items-center gap-1.5 text-caption text-muted', ln.box && 'hidden')}>
                  <span className="truncate">{n(p.sizes.find((s) => s.id === ln.size)!.label)}</span>
                  {fl && (
                    <>
                      <span className="opacity-50">·</span>
                      <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: fl.hex }} />
                      <span className="truncate">{n(fl.name)}</span>
                    </>
                  )}
                </span>
              </span>
              <span className="shrink-0 text-small font-bold text-ink">{money(linePrice(ln) * ln.qty)}</span>
            </li>
          );
        })}
        {gift && (
          <li className="flex items-center gap-3 rounded-2xl bg-volt/10 p-2.5 text-small font-bold text-volt">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-volt text-on-volt">
              <Gift size={17} />
            </span>
            {t('شيكر فورمتك هدية مع الأوردر', 'Free Formetak shaker included')}
          </li>
        )}
      </ul>

      <div>
        <div className="flex gap-2">
          <label className="relative min-w-0 flex-1">
            <Tag size={15} className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-subtle" />
            <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} onKeyDown={(e) => e.key === 'Enter' && applyCoupon()} placeholder={t('كود خصم', 'Discount code')} className="field py-2.5 ps-9 text-small uppercase" dir="ltr" aria-label={t('كود خصم', 'Discount code')} />
          </label>
          <button type="button" onClick={applyCoupon} disabled={!code.trim()} className="btn-dark shrink-0 px-4 text-small">
            {t('تطبيق', 'Apply')}
          </button>
        </div>
        {couponMsg && <p className="mt-2 text-caption text-red">{couponMsg}</p>}
        {tot.coupon && (
          <p className="mt-2 flex items-center justify-between gap-2 rounded-xl bg-ok/10 px-3 py-2 text-caption font-bold text-ok">
            <span className="min-w-0 truncate">
              <Check size={13} className="-mt-0.5 me-1 inline" />
              <span dir="ltr">{tot.coupon.code}</span> · {n(tot.coupon.label)}
            </span>
            <button type="button" onClick={() => setApplied(undefined)} className="shrink-0 underline">
              {t('شيل', 'Remove')}
            </button>
          </p>
        )}
        {!applied && !couponMsg && (
          <p className="mt-2 text-caption text-subtle">
            {t('جرّب الكود', 'Try')} <span dir="ltr" className="font-bold text-muted">WELCOME10</span> {t('لخصم ١٠٪', 'for 10% off')}
          </p>
        )}
      </div>

      <dl className="space-y-2 border-t border-line pt-4 text-small">
        <div className="flex justify-between">
          <dt className="text-muted">{t('المنتجات', 'Subtotal')}</dt>
          <dd className="text-ink">{money(tot.subtotal)}</dd>
        </div>
        {tot.discount > 0 && (
          <div className="flex justify-between text-ok">
            <dt>{t('الخصم', 'Discount')}</dt>
            <dd>- {money(tot.discount)}</dd>
          </div>
        )}
        <div className="flex justify-between">
          <dt className="text-muted">{t('الشحن', 'Delivery')}</dt>
          <dd className={tot.shipping === 0 ? 'font-bold text-volt' : 'text-ink'}>{tot.shipping === 0 ? t('مجاني', 'Free') : money(tot.shipping)}</dd>
        </div>
        <div className="flex items-end justify-between border-t border-line pt-3">
          <dt className="font-bold text-ink">{t('الإجمالي', 'Total')}</dt>
          <dd>
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span key={tot.total} initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -12, opacity: 0 }} transition={{ duration: 0.3, ease: EASE }} className="block text-[1.6rem] font-extrabold leading-none text-ink">
                {money(tot.total)}
              </motion.span>
            </AnimatePresence>
          </dd>
        </div>
        <p className="pt-1 text-end text-caption font-bold text-volt">
          <Zap size={11} className="-mt-0.5 inline" /> {t(`هتكسب ${Math.floor(tot.total * BRAND.pointsPerEGP)} نقطة + فرصة في سحب الآيفون`, `+${Math.floor(tot.total * BRAND.pointsPerEGP)} points + an iPhone draw entry`)}
        </p>
      </dl>
    </div>
  );

  const brand = card.num.startsWith('4') ? 'VISA' : /^(5[1-5]|2[2-7])/.test(card.num) ? 'MASTERCARD' : card.num.startsWith('5078') ? 'MEEZA' : '';
  const account = method === 'instapay' ? PAY_ACCOUNTS.instapay : PAY_ACCOUNTS.vodafone;

  return (
    <div className="wrap pb-20 pt-8 lg:pt-12">
      {/* ---------- header + stepper ---------- */}
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-6">
        <div className="min-w-0">
          <p className="eyebrow mb-3">
            <Lock size={13} /> {t('دفع آمن · ديمو', 'Secure checkout · demo')}
          </p>
          <h1 className="h-display text-[clamp(2.6rem,8vw,5.2rem)] text-ink">{t('كمّل طلبك', 'Checkout')}</h1>
        </div>
        <ol className="flex w-full min-w-0 items-center gap-2 sm:w-auto sm:min-w-[420px]" aria-label={t('خطوات الطلب', 'Checkout steps')}>
          {steps.map((s, i) => (
            <li key={s.id} className={cn('flex min-w-0 items-center gap-2', i < steps.length - 1 && 'flex-1')}>
              <button type="button" onClick={() => scrollToEl(document.getElementById(s.id))} className="flex min-w-0 items-center gap-2" aria-current={current === i ? 'step' : undefined}>
                <span className={cn('num flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-[0.9rem] transition-colors duration-300', s.done ? 'border-volt bg-volt text-on-volt' : current === i ? 'border-volt text-volt' : 'border-line-strong text-subtle')}>
                  {s.done ? <Check size={15} strokeWidth={3} /> : i + 1}
                </span>
                <span className={cn('truncate text-small font-bold', s.done || current === i ? 'text-ink' : 'text-subtle')}>{s.l}</span>
              </button>
              {i < steps.length - 1 && (
                <span className="relative h-0.5 min-w-4 flex-1 overflow-hidden rounded-full bg-line">
                  <motion.span className="absolute inset-y-0 start-0 rounded-full bg-volt" initial={false} animate={{ width: s.done ? '100%' : '0%' }} transition={{ duration: 0.6, ease: EASE }} />
                </span>
              )}
            </li>
          ))}
        </ol>
      </div>

      {/* ---------- mobile summary toggle ---------- */}
      <div className="mt-8 overflow-hidden rounded-3xl border border-line bg-surface lg:hidden">
        <button type="button" onClick={() => setSummaryOpen((v) => !v)} aria-expanded={summaryOpen} className="flex w-full items-center justify-between gap-3 p-4 text-small font-bold">
          <span className="flex min-w-0 items-center gap-3">
            <span className="flex shrink-0">
              {cart.slice(0, 3).map((ln, i) => (
                <ProductStage key={ln.key} p={productById(ln.pid)!} flavor={ln.flavor} className={cn('h-10 w-9 rounded-lg ring-2 ring-surface', i > 0 && '-ms-3')} artClass="h-full w-full" />
              ))}
            </span>
            <span className="truncate">{t('ملخص الطلب', 'Order summary')}</span>
            <ChevronDown size={16} className={cn('shrink-0 transition-transform', summaryOpen && 'rotate-180')} />
          </span>
          <span className="shrink-0 text-[1.1rem] font-extrabold">{money(tot.total)}</span>
        </button>
        <AnimatePresence initial={false}>
          {summaryOpen && (
            <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} transition={{ duration: 0.35, ease: EASE }} className="overflow-hidden">
              <div className="border-t border-line p-4">{Summary}</div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:mt-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)] lg:gap-10">
        <div className="min-w-0 space-y-6">
          {/* ---------- 01 delivery ---------- */}
          <section id="step-delivery" className="card overflow-hidden">
            <header className="flex items-center gap-4 border-b border-line px-5 py-5 sm:px-7">
              <span className="num text-[2.4rem] leading-none text-volt" dir="ltr">
                01
              </span>
              <div className="min-w-0">
                <h2 className="text-[1.15rem] font-extrabold text-ink">{t('بيانات التوصيل', 'Delivery details')}</h2>
                <p className="text-caption text-muted">{t('هنكلمك على واتساب قبل ما المندوب يتحرك', 'We’ll WhatsApp you before dispatch')}</p>
              </div>
              <AnimatePresence>
                {deliveryDone && (
                  <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="ms-auto flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-volt text-on-volt">
                    <Check size={16} strokeWidth={3} />
                  </motion.span>
                )}
              </AnimatePresence>
            </header>
            <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 sm:p-7">
              {field('name', t('الاسم', 'Full name'), { autoComplete: 'name' })}
              {field('phone', t('رقم الموبايل (واتساب)', 'Mobile (WhatsApp)'), { inputMode: 'tel', dir: 'ltr', placeholder: '01xxxxxxxxx', autoComplete: 'tel' })}
              <label className="block min-w-0">
                <span className="label">{t('المحافظة', 'Governorate')}</span>
                <span className="relative block">
                  <select value={f.gov} onChange={(e) => setF({ ...f, gov: Number(e.target.value) })} className="field appearance-none pe-10">
                    {GOVERNORATES.map((g, i) => (
                      <option key={g.en} value={i}>
                        {n(g)}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={16} className="pointer-events-none absolute end-4 top-1/2 -translate-y-1/2 text-subtle" />
                </span>
              </label>
              {field('city', t('المدينة / المنطقة', 'City / area'))}
              <div className="sm:col-span-2">{field('address', t('العنوان بالتفصيل', 'Street address'), { placeholder: t('الشارع، رقم العمارة، الدور', 'Street, building, floor') })}</div>
              <div className="sm:col-span-2">{field('note', t('ملاحظة للمندوب (اختياري)', 'Note for the courier (optional)'))}</div>
            </div>
            <p className="flex items-center gap-2 border-t border-line bg-inset px-5 py-3.5 text-caption text-muted sm:px-7">
              <Truck size={15} className="shrink-0 text-volt" /> {t('التوصيل خلال ٢٤–٧٢ ساعة حسب المحافظة.', 'Delivery in 24–72 hours depending on governorate.')}
              <span className={cn('ms-auto shrink-0 font-bold', tot.shipping === 0 ? 'text-volt' : 'text-ink')}>{tot.shipping === 0 ? t('شحن مجاني', 'Free delivery') : money(tot.shipping)}</span>
            </p>
          </section>

          {/* ---------- 02 payment ---------- */}
          <section id="step-payment" className="card overflow-hidden">
            <header className="flex items-center gap-4 border-b border-line px-5 py-5 sm:px-7">
              <span className="num text-[2.4rem] leading-none text-volt" dir="ltr">
                02
              </span>
              <div className="min-w-0">
                <h2 className="text-[1.15rem] font-extrabold text-ink">{t('طريقة الدفع', 'Payment')}</h2>
                <p className="text-caption text-muted">{t('ديمو: مفيش أي فلوس هتتخصم', 'Demo: nothing is charged')}</p>
              </div>
              <AnimatePresence>
                {payDone && (
                  <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="ms-auto flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-volt text-on-volt">
                    <Check size={16} strokeWidth={3} />
                  </motion.span>
                )}
              </AnimatePresence>
            </header>
            <div className="p-5 sm:p-7">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2" role="radiogroup" aria-label={t('طريقة الدفع', 'Payment')}>
                {(Object.keys(PAY_METHOD) as PayMethod[]).map((k) => {
                  const Icon = METHOD_ICON[k];
                  const on = method === k;
                  return (
                    <button
                      key={k}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => setMethod(k)}
                      className={cn('relative flex min-w-0 items-center gap-3.5 rounded-[1.2rem] border p-3.5 text-start transition-colors sm:p-4', k === 'cod' && 'sm:col-span-2', on ? 'border-transparent' : 'border-line-strong hover:border-ink')}
                    >
                      {on && <motion.span layoutId="pay-ring" className="absolute inset-0 rounded-[1.2rem] bg-volt/[0.07] ring-2 ring-volt" transition={{ type: 'spring', stiffness: 420, damping: 36 }} />}
                      <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl" style={{ background: `${PAY_METHOD[k].color}26`, color: PAY_METHOD[k].color }}>
                        <Icon size={20} />
                      </span>
                      <span className="relative min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="text-small font-extrabold text-ink">{n(PAY_METHOD[k].label)}</span>
                          {k === 'cod' && <span className="rounded-full bg-volt px-2 py-0.5 text-[0.62rem] font-extrabold text-on-volt">{t('الأكثر استخدامًا', 'Most popular')}</span>}
                        </span>
                        <span className="block truncate text-caption text-muted">{n(METHOD_SUB[k])}</span>
                      </span>
                      <span className={cn('relative flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors', on ? 'border-volt' : 'border-line-strong')}>
                        {on && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="h-2.5 w-2.5 rounded-full bg-volt" />}
                      </span>
                    </button>
                  );
                })}
              </div>

              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={method} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25, ease: EASE }} className="mt-5 rounded-[1.3rem] border border-line bg-inset p-4 sm:p-5">
                  {method === 'cod' && (
                    <p className="flex items-start gap-3 text-small text-muted">
                      <Banknote size={18} className="mt-0.5 shrink-0 text-volt" />
                      {t('هتدفع كاش للمندوب لما الأوردر يوصلك. جهّز المبلغ لو أمكن.', 'Pay the courier in cash when your order arrives. Exact change appreciated.')}
                    </p>
                  )}
                  {method === 'card' && (
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,260px)] md:items-start">
                      <div className="grid min-w-0 grid-cols-2 gap-3">
                        <label className="col-span-2 min-w-0" data-invalid={touched && errs.card ? 'true' : undefined}>
                          <span className="label">{t('رقم الكارت', 'Card number')}</span>
                          <input
                            value={card.num}
                            onChange={(e) =>
                              setCard({
                                ...card,
                                num: e.target.value
                                  .replace(/\D/g, '')
                                  .slice(0, 16)
                                  .replace(/(\d{4})(?=\d)/g, '$1 '),
                              })
                            }
                            inputMode="numeric"
                            dir="ltr"
                            placeholder="4242 4242 4242 4242"
                            className={cn('field num tracking-wider', touched && errs.card && 'border-red')}
                            autoComplete="off"
                          />
                        </label>
                        <label className="col-span-2 min-w-0">
                          <span className="label">{t('الاسم على الكارت (اختياري)', 'Name on card (optional)')}</span>
                          <input value={card.holder} onChange={(e) => setCard({ ...card, holder: e.target.value.slice(0, 26) })} dir="ltr" placeholder="NAME SURNAME" className="field uppercase" autoComplete="off" />
                        </label>
                        <label className="min-w-0">
                          <span className="label">{t('تاريخ الانتهاء', 'Expiry')}</span>
                          <input value={card.exp} onChange={(e) => setCard({ ...card, exp: e.target.value.replace(/\D/g, '').slice(0, 4).replace(/(\d{2})(\d)/, '$1/$2') })} inputMode="numeric" dir="ltr" placeholder="MM/YY" className="field" autoComplete="off" />
                        </label>
                        <label className="min-w-0">
                          <span className="label">CVC</span>
                          <input value={card.cvc} onChange={(e) => setCard({ ...card, cvc: e.target.value.replace(/\D/g, '').slice(0, 3) })} inputMode="numeric" dir="ltr" placeholder="123" className="field" autoComplete="off" />
                        </label>
                        {touched && errs.card && <p className="col-span-2 text-caption text-red">{t('كمّل بيانات الكارت', 'Complete the card details')}</p>}
                      </div>
                      {/* live card preview */}
                      <div dir="ltr" className="relative order-first aspect-[1.586] w-full max-w-[320px] overflow-hidden rounded-[1.1rem] bg-gradient-to-br from-[#26262b] via-[#141416] to-[#0a0a0b] p-4 text-white shadow-float ring-1 ring-white/10 md:order-none">
                        <div aria-hidden className="slashes absolute inset-0 opacity-70" />
                        <div aria-hidden className="absolute -end-10 -top-12 h-36 w-36 rounded-full bg-volt/25 blur-2xl" />
                        <div className="relative flex h-full flex-col">
                          <div className="flex items-center justify-between">
                            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-volt text-on-volt">
                              <Mark className="h-4 w-4" />
                            </span>
                            <span className="num text-[0.95rem] tracking-[0.12em] text-white/90">{brand}</span>
                          </div>
                          <span className="mt-3 h-6 w-9 rounded-md bg-gradient-to-br from-[#e9d58a] to-[#a8893a]" aria-hidden />
                          <p className="num mt-auto truncate text-[1.05rem] tracking-[0.14em]">{card.num || '•••• •••• •••• ••••'}</p>
                          <div className="mt-2 flex items-end justify-between gap-3 text-[0.62rem] uppercase text-white/60">
                            <span className="min-w-0 truncate">{card.holder || 'NAME SURNAME'}</span>
                            <span className="num shrink-0 text-[0.8rem] text-white/90">{card.exp || 'MM/YY'}</span>
                          </div>
                        </div>
                      </div>
                      <p className="flex items-center gap-2 text-caption text-warn md:col-span-2">
                        <ShieldCheck size={14} className="shrink-0" /> {t('ديمو: استخدم كارت تجريبي زي 4242 4242 4242 4242. مفيش أي فلوس هتتخصم.', 'Demo: use a test card like 4242 4242 4242 4242. Nothing is charged.')}
                      </p>
                    </div>
                  )}
                  {(method === 'instapay' || method === 'vodafone') && (
                    <div className="space-y-3 text-small">
                      <p className="text-muted">{method === 'instapay' ? t('حوّل المبلغ على إنستاباي للحساب ده، وحط رقم العملية لو معاك:', 'Send the amount via InstaPay to this handle, then add the transaction ref:') : t('حوّل المبلغ على رقم فودافون كاش ده، وحط رقم العملية لو معاك:', 'Send the amount via Vodafone Cash to this number, then add the transaction ref:')}</p>
                      <div className="flex items-center justify-between gap-3 rounded-xl border border-line-strong bg-surface px-4 py-3">
                        <span className="num min-w-0 truncate text-[1.15rem] text-ink" dir="ltr">
                          {account}
                        </span>
                        <button type="button" onClick={() => copyAccount(account)} className="flex shrink-0 items-center gap-1.5 rounded-full bg-raised px-3 py-1.5 text-caption font-bold text-volt">
                          {copied ? <Check size={13} strokeWidth={3} /> : <Copy size={13} />} {copied ? t('اتنسخ', 'Copied') : t('نسخ', 'Copy')}
                        </button>
                      </div>
                      <p className="flex items-center justify-between gap-3 font-bold text-ink">
                        <span>{t('المبلغ:', 'Amount:')}</span>
                        <span className="text-[1.1rem]">{money(tot.total)}</span>
                      </p>
                      <input value={ref} onChange={(e) => setRef(e.target.value)} placeholder={t('رقم العملية (اختياري)', 'Transaction ref (optional)')} className="field" dir="ltr" />
                      <p className="text-caption text-subtle">{t('هنأكد التحويل ونبعتلك رسالة على واتساب. ديمو: مفيش تحويل حقيقي.', 'We’ll verify the transfer and confirm on WhatsApp. Demo: no real transfer.')}</p>
                    </div>
                  )}
                  {method === 'fawry' && (
                    <p className="flex items-start gap-3 text-small text-muted">
                      <Store size={18} className="mt-0.5 shrink-0 text-warn" />
                      {t('بعد ما تأكد الطلب هيظهرلك كود فوري. ادفعه في أي فرع فوري أو من تطبيق البنك خلال ٤٨ ساعة.', 'After placing the order you’ll get a Fawry reference. Pay it at any Fawry outlet or in your banking app within 48 hours.')}
                    </p>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </section>

          {/* ---------- 03 confirm (mobile) ---------- */}
          <section id="step-confirm" className="space-y-3 lg:hidden">
            <button type="button" onClick={submit} disabled={phase !== 'idle'} className="btn-volt w-full py-4 text-[1.02rem]">
              <Lock size={16} strokeWidth={2.6} /> {ctaLabel}
            </button>
            {touched && !valid && <p className="text-center text-caption text-red">{t('كمّل البيانات الناقصة', 'Please complete the missing fields')}</p>}
            {trust}
          </section>
        </div>

        <aside className="hidden min-w-0 lg:block">
          <div className="card sticky top-24 p-6">
            <h2 className="mb-5 flex items-center justify-between text-[1.1rem] font-extrabold text-ink">
              {t('ملخص الطلب', 'Order summary')}
              <span className="text-caption font-bold text-muted">{t(`${cart.reduce((s, x) => s + x.qty, 0)} قطعة`, `${cart.reduce((s, x) => s + x.qty, 0)} items`)}</span>
            </h2>
            {Summary}
            <button type="button" onClick={submit} disabled={phase !== 'idle'} className="btn-volt mt-6 w-full py-4 text-[1.02rem]">
              <Lock size={16} strokeWidth={2.6} /> {ctaLabel}
            </button>
            {touched && !valid && <p className="mt-3 text-center text-caption text-red">{t('كمّل البيانات الناقصة', 'Please complete the missing fields')}</p>}
            <div className="mt-4">{trust}</div>
          </div>
        </aside>
      </div>

      {/* ---------- mock 3-D Secure ---------- */}
      <Modal open={phase === 'otp'} onClose={() => setPhase('idle')} title={t('تأكيد البنك (3-D Secure)', 'Bank verification (3-D Secure)')} size="sm">
        <div className="space-y-4 text-center">
          <div className="flex items-center justify-between rounded-2xl border border-line bg-inset px-4 py-3 text-start" dir="ltr">
            <span className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-info/15 text-info">
                <Lock size={15} />
              </span>
              <span>
                <span className="block text-caption font-bold text-ink">Formetak Secure Pay</span>
                <span className="num block text-caption text-muted">
                  {brand || 'CARD'} •••• {card.num.replace(/\s/g, '').slice(-4)}
                </span>
              </span>
            </span>
            <span className="text-small font-extrabold text-ink">{money(tot.total)}</span>
          </div>
          <p className="text-small text-muted">
            {t('بعتنالك كود على الموبايل المسجل في البنك لتأكيد دفع', 'We sent a code to your bank-registered phone to confirm')} <b className="text-ink">{money(tot.total)}</b>
          </p>
          <input value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))} onKeyDown={(e) => e.key === 'Enter' && otp.length === 6 && finish()} inputMode="numeric" dir="ltr" placeholder="••••••" className="field num text-center text-[1.6rem] tracking-[0.5em]" data-autofocus autoComplete="one-time-code" aria-label={t('كود التأكيد', 'Verification code')} />
          <p className="text-caption text-warn">{t('ديمو: اكتب أي ٦ أرقام', 'Demo: type any 6 digits')}</p>
          <button type="button" disabled={otp.length < 6} onClick={finish} className="btn-volt w-full">
            {t('تأكيد الدفع', 'Confirm payment')}
          </button>
        </div>
      </Modal>

      {/* ---------- processing overlay ---------- */}
      <AnimatePresence>
        {phase === 'processing' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[130] flex flex-col items-center justify-center gap-7 bg-canvas/95 px-6 backdrop-blur-md">
            <div className="relative h-24 w-24">
              <motion.svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full text-volt" animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1.1, ease: 'linear' }} aria-hidden>
                <circle cx="50" cy="50" r="44" fill="none" stroke="rgb(var(--line-strong))" strokeWidth="5" />
                <circle cx="50" cy="50" r="44" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeDasharray="70 220" />
              </motion.svg>
              <span className="absolute inset-0 m-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-volt text-on-volt">
                <Mark className="h-6 w-6" />
              </span>
            </div>
            <ProcessingSteps method={method} lang={lang} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ProcessingSteps({ method, lang }: { method: PayMethod; lang: 'ar' | 'en' }) {
  const steps =
    lang === 'ar'
      ? [method === 'card' ? 'بنأكد الدفع مع البنك…' : 'بنسجل طلبك…', 'بنحجز المنتجات من المخزن…', 'بنجهز رقم التتبع…']
      : [method === 'card' ? 'Confirming payment with your bank…' : 'Recording your order…', 'Reserving stock…', 'Generating your tracking number…'];
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((x) => Math.min(x + 1, steps.length - 1)), 560);
    return () => clearInterval(id);
  }, [steps.length]);
  return (
    <ul className="w-full max-w-[320px] space-y-2.5" aria-live="polite">
      {steps.map((s, k) => (
        <motion.li key={s} initial={{ opacity: 0, y: 8 }} animate={{ opacity: k <= i ? 1 : 0.35, y: 0 }} transition={{ delay: k * 0.08, duration: 0.4, ease: EASE }} className="flex items-center gap-3 text-small font-bold text-ink">
          <span className={cn('flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors duration-300', k < i ? 'border-volt bg-volt text-on-volt' : k === i ? 'border-volt text-volt' : 'border-line-strong text-subtle')}>
            {k < i ? <Check size={13} strokeWidth={3} /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}
          </span>
          {s}
        </motion.li>
      ))}
    </ul>
  );
}
