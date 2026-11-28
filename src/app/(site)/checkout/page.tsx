'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { Banknote, Check, ChevronDown, Copy, CreditCard, Gift, Loader2, Lock, ShieldCheck, Smartphone, Store, Tag, Zap } from 'lucide-react';
import { BRAND, GOVERNORATES, PAY_ACCOUNTS } from '@/config/brand';
import { productById } from '@/data/catalog';
import { tierOf } from '@/data/content';
import { useLang } from '@/context/LangContext';
import { computeTotals, useStore, type PayMethod } from '@/store/store';
import { PAY_METHOD } from '@/lib/labels';
import { cn, EASE } from '@/lib/utils';
import { Empty, Modal } from '@/components/ui';

const PHONE_RE = /^01[0125]\d{8}$/;

const METHOD_ICON: Record<PayMethod, typeof Banknote> = { cod: Banknote, card: CreditCard, instapay: Zap, vodafone: Smartphone, fawry: Store };

export default function CheckoutPage() {
  const { t, n, money, lang } = useLang();
  const { cart, cartSubtotal, cartHasBox, priceOf, me, ready, findCoupon, placeOrder } = useStore();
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
      document.querySelector('[data-invalid="true"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    if (method === 'card') setPhase('otp');
    else finish();
  };

  if (!ready) return <div className="wrap min-h-[60vh] py-20" />;
  if (cart.length === 0 && phase === 'idle')
    return (
      <div className="wrap py-20">
        <Empty title={t('السلة فاضية', 'Your cart is empty')} sub={t('ضيف منتجات الأول وبعدين كمّل الطلب.', 'Add some products first.')} action={<Link href="/shop" className="btn-volt">{t('روح المتجر', 'Go to shop')}</Link>} />
      </div>
    );

  const field = (k: keyof typeof f, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => {
    const bad = touched && (errs as Record<string, boolean>)[k];
    return (
      <label className="block" data-invalid={bad ? 'true' : undefined}>
        <span className="label">{label}</span>
        <input value={f[k] as string} onChange={(e) => setF({ ...f, [k]: e.target.value })} className={cn('field', bad && 'border-red')} {...props} />
        {bad && <span className="mt-1 block text-caption text-red">{k === 'phone' ? t('رقم موبايل مصري من ١١ رقم يبدأ بـ 01', 'An 11-digit Egyptian mobile starting with 01') : t('الحقل ده مطلوب', 'This field is required')}</span>}
      </label>
    );
  };

  const Summary = (
    <div className="space-y-4">
      <ul className="space-y-3">
        {cart.map((l) => {
          const p = productById(l.pid)!;
          const fl = p.flavors?.find((x) => x.id === l.flavor);
          return (
            <li key={l.key} className="flex items-center gap-3">
              <span className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.img} alt="" className="h-14 w-14 rounded-xl bg-raised object-cover" />
                <span className="num absolute -end-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-volt px-1 text-[0.7rem] text-on-volt">{l.qty}</span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="line-clamp-1 text-small font-bold text-ink">{n(p.name)}</span>
                <span className="text-caption text-muted">
                  {n(p.sizes.find((s) => s.id === l.size)!.label)}
                  {fl && ` · ${n(fl.name)}`}
                </span>
              </span>
              <span className="text-small font-bold">{money(priceOf(l.pid, l.size) * l.qty)}</span>
            </li>
          );
        })}
        {gift && (
          <li className="flex items-center gap-3 rounded-2xl bg-volt/10 p-2.5 text-small font-bold text-volt">
            <Gift size={18} /> {t('شيكر فورمتك هدية مع الأوردر', 'Free Formetak shaker included')}
          </li>
        )}
      </ul>

      <div className="flex gap-2">
        <label className="relative flex-1">
          <Tag size={15} className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-subtle" />
          <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder={t('كود خصم', 'Discount code')} className="field py-2.5 ps-9 text-small uppercase" dir="ltr" />
        </label>
        <button type="button" onClick={applyCoupon} className="btn-dark px-4 text-small">
          {t('تطبيق', 'Apply')}
        </button>
      </div>
      {couponMsg && <p className="text-caption text-red">{couponMsg}</p>}
      {tot.coupon && (
        <p className="flex items-center justify-between rounded-xl bg-ok/10 px-3 py-2 text-caption font-bold text-ok">
          <span>
            <Check size={13} className="-mt-0.5 me-1 inline" />
            <span dir="ltr">{tot.coupon.code}</span> · {n(tot.coupon.label)}
          </span>
          <button type="button" onClick={() => setApplied(undefined)} className="underline">
            {t('شيل', 'Remove')}
          </button>
        </p>
      )}
      {!applied && <p className="text-caption text-subtle">{t('جرّب الكود WELCOME10 لخصم ١٠٪', 'Try WELCOME10 for 10% off')}</p>}

      <dl className="space-y-2 border-t border-line pt-4 text-small">
        <div className="flex justify-between">
          <dt className="text-muted">{t('المنتجات', 'Subtotal')}</dt>
          <dd>{money(tot.subtotal)}</dd>
        </div>
        {tot.discount > 0 && (
          <div className="flex justify-between text-ok">
            <dt>{t('الخصم', 'Discount')}</dt>
            <dd>- {money(tot.discount)}</dd>
          </div>
        )}
        <div className="flex justify-between">
          <dt className="text-muted">{t('الشحن', 'Delivery')}</dt>
          <dd className={tot.shipping === 0 ? 'font-bold text-volt' : ''}>{tot.shipping === 0 ? t('مجاني', 'Free') : money(tot.shipping)}</dd>
        </div>
        <div className="flex items-end justify-between border-t border-line pt-3">
          <dt className="font-bold text-ink">{t('الإجمالي', 'Total')}</dt>
          <dd className="text-[1.5rem] font-extrabold text-ink">{money(tot.total)}</dd>
        </div>
        <p className="text-end text-caption font-bold text-volt">
          <Zap size={11} className="-mt-0.5 inline" /> {t(`هتكسب ${Math.floor(tot.total * BRAND.pointsPerEGP)} نقطة + فرصة في سحب الآيفون`, `+${Math.floor(tot.total * BRAND.pointsPerEGP)} points + an iPhone draw entry`)}
        </p>
      </dl>
    </div>
  );

  return (
    <div className="wrap pb-16 pt-8 lg:pt-12">
      <p className="eyebrow mb-3">
        <Lock size={13} /> {t('دفع آمن · ديمو', 'Secure checkout · demo')}
      </p>
      <h1 className="h-display mb-8 text-[clamp(2.2rem,6vw,4rem)] text-ink">{t('كمّل طلبك', 'Checkout')}</h1>

      {/* mobile summary toggle */}
      <div className="mb-6 rounded-3xl border border-line bg-surface lg:hidden">
        <button type="button" onClick={() => setSummaryOpen((v) => !v)} className="flex w-full items-center justify-between p-4 text-small font-bold">
          <span className="flex items-center gap-2">
            {t('ملخص الطلب', 'Order summary')} <ChevronDown size={16} className={cn('transition-transform', summaryOpen && 'rotate-180')} />
          </span>
          <span className="text-[1.1rem] font-extrabold">{money(tot.total)}</span>
        </button>
        <AnimatePresence initial={false}>
          {summaryOpen && (
            <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">
              <div className="border-t border-line p-4">{Summary}</div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_400px]">
        <div className="space-y-6">
          {/* delivery */}
          <section className="card p-5 sm:p-7">
            <h2 className="mb-5 flex items-center gap-3 text-[1.15rem] font-extrabold">
              <span className="num flex h-8 w-8 items-center justify-center rounded-full bg-volt text-on-volt">1</span>
              {t('بيانات التوصيل', 'Delivery details')}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {field('name', t('الاسم', 'Full name'), { autoComplete: 'name' })}
              {field('phone', t('رقم الموبايل (واتساب)', 'Mobile (WhatsApp)'), { inputMode: 'tel', dir: 'ltr', placeholder: '01xxxxxxxxx', autoComplete: 'tel' })}
              <label className="block">
                <span className="label">{t('المحافظة', 'Governorate')}</span>
                <select value={f.gov} onChange={(e) => setF({ ...f, gov: Number(e.target.value) })} className="field">
                  {GOVERNORATES.map((g, i) => (
                    <option key={g.en} value={i}>
                      {n(g)}
                    </option>
                  ))}
                </select>
              </label>
              {field('city', t('المدينة / المنطقة', 'City / area'))}
              <div className="sm:col-span-2">{field('address', t('العنوان بالتفصيل', 'Street address'), { placeholder: t('الشارع، رقم العمارة، الدور', 'Street, building, floor') })}</div>
              <div className="sm:col-span-2">{field('note', t('ملاحظة للمندوب (اختياري)', 'Note for the courier (optional)'))}</div>
            </div>
            <p className="mt-4 flex items-center gap-2 text-caption text-muted">
              <ShieldCheck size={14} className="text-volt" /> {t('التوصيل خلال ٢٤–٧٢ ساعة حسب المحافظة. هنكلمك على واتساب قبل ما المندوب يتحرك.', 'Delivery in 24–72 hours depending on governorate. We’ll WhatsApp you before dispatch.')}
            </p>
          </section>

          {/* payment */}
          <section className="card p-5 sm:p-7">
            <h2 className="mb-5 flex items-center gap-3 text-[1.15rem] font-extrabold">
              <span className="num flex h-8 w-8 items-center justify-center rounded-full bg-volt text-on-volt">2</span>
              {t('طريقة الدفع', 'Payment')}
            </h2>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-5">
              {(Object.keys(PAY_METHOD) as PayMethod[]).map((k) => {
                const Icon = METHOD_ICON[k];
                const on = method === k;
                return (
                  <button key={k} type="button" onClick={() => setMethod(k)} className={cn('relative flex flex-col items-start gap-2 rounded-2xl border p-3.5 text-start transition-colors', on ? 'border-volt bg-volt/10' : 'border-line-strong hover:border-ink')}>
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl" style={{ background: `${PAY_METHOD[k].color}22`, color: PAY_METHOD[k].color }}>
                      <Icon size={18} />
                    </span>
                    <span className="text-small font-bold leading-tight text-ink">{n(PAY_METHOD[k].label)}</span>
                    {on && (
                      <motion.span layoutId="pay-check" className="absolute end-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-volt text-on-volt">
                        <Check size={12} strokeWidth={3} />
                      </motion.span>
                    )}
                  </button>
                );
              })}
            </div>

            <AnimatePresence mode="wait">
              <motion.div key={method} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25, ease: EASE }} className="mt-5 rounded-2xl border border-line bg-inset p-4 sm:p-5">
                {method === 'cod' && <p className="text-small text-muted">{t('هتدفع كاش للمندوب لما الأوردر يوصلك. جهّز المبلغ لو أمكن.', 'Pay the courier in cash when your order arrives. Exact change appreciated.')}</p>}
                {method === 'card' && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="sm:col-span-2" data-invalid={touched && errs.card ? 'true' : undefined}>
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
                    <label>
                      <span className="label">{t('تاريخ الانتهاء', 'Expiry')}</span>
                      <input value={card.exp} onChange={(e) => setCard({ ...card, exp: e.target.value.replace(/\D/g, '').slice(0, 4).replace(/(\d{2})(\d)/, '$1/$2') })} inputMode="numeric" dir="ltr" placeholder="MM/YY" className="field" autoComplete="off" />
                    </label>
                    <label>
                      <span className="label">CVC</span>
                      <input value={card.cvc} onChange={(e) => setCard({ ...card, cvc: e.target.value.replace(/\D/g, '').slice(0, 3) })} inputMode="numeric" dir="ltr" placeholder="123" className="field" autoComplete="off" />
                    </label>
                    <p className="flex items-center gap-2 text-caption text-warn sm:col-span-2">
                      <ShieldCheck size={14} /> {t('ديمو: استخدم كارت تجريبي زي 4242 4242 4242 4242. مفيش أي فلوس هتتخصم.', 'Demo: use a test card like 4242 4242 4242 4242. Nothing is charged.')}
                    </p>
                  </div>
                )}
                {(method === 'instapay' || method === 'vodafone') && (
                  <div className="space-y-3 text-small">
                    <p className="text-muted">{method === 'instapay' ? t('حوّل المبلغ على إنستاباي للحساب ده، وحط رقم العملية لو معاك:', 'Send the amount via InstaPay to this handle, then add the transaction ref:') : t('حوّل المبلغ على رقم فودافون كاش ده، وحط رقم العملية لو معاك:', 'Send the amount via Vodafone Cash to this number, then add the transaction ref:')}</p>
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-line-strong bg-surface px-4 py-3">
                      <span className="num text-[1.1rem] text-ink" dir="ltr">
                        {method === 'instapay' ? PAY_ACCOUNTS.instapay : PAY_ACCOUNTS.vodafone}
                      </span>
                      <button type="button" onClick={() => navigator.clipboard?.writeText(method === 'instapay' ? PAY_ACCOUNTS.instapay : PAY_ACCOUNTS.vodafone)} className="flex items-center gap-1.5 text-caption font-bold text-volt">
                        <Copy size={13} /> {t('نسخ', 'Copy')}
                      </button>
                    </div>
                    <p className="font-bold text-ink">
                      {t('المبلغ:', 'Amount:')} {money(tot.total)}
                    </p>
                    <input value={ref} onChange={(e) => setRef(e.target.value)} placeholder={t('رقم العملية (اختياري)', 'Transaction ref (optional)')} className="field" dir="ltr" />
                    <p className="text-caption text-subtle">{t('هنأكد التحويل ونبعتلك رسالة على واتساب. ديمو: مفيش تحويل حقيقي.', 'We’ll verify the transfer and confirm on WhatsApp. Demo: no real transfer.')}</p>
                  </div>
                )}
                {method === 'fawry' && <p className="text-small text-muted">{t('بعد ما تأكد الطلب هيظهرلك كود فوري. ادفعه في أي فرع فوري أو من تطبيق البنك خلال ٤٨ ساعة.', 'After placing the order you’ll get a Fawry reference. Pay it at any Fawry outlet or in your banking app within 48 hours.')}</p>}
              </motion.div>
            </AnimatePresence>
          </section>

          <button type="button" onClick={submit} disabled={phase !== 'idle'} className="btn-volt w-full py-4 text-[1.05rem] lg:hidden">
            {method === 'card' ? t(`ادفع ${money(tot.total)}`, `Pay ${money(tot.total)}`) : t('أكّد الطلب', 'Place order')}
          </button>
        </div>

        <aside className="hidden lg:block">
          <div className="card sticky top-24 p-6">
            <h2 className="mb-5 text-[1.1rem] font-extrabold">{t('ملخص الطلب', 'Order summary')}</h2>
            {Summary}
            <button type="button" onClick={submit} disabled={phase !== 'idle'} className="btn-volt mt-6 w-full py-4 text-[1.05rem]">
              {method === 'card' ? t(`ادفع ${money(tot.total)}`, `Pay ${money(tot.total)}`) : t('أكّد الطلب', 'Place order')}
            </button>
            {touched && !valid && <p className="mt-3 text-center text-caption text-red">{t('كمّل البيانات الناقصة', 'Please complete the missing fields')}</p>}
          </div>
        </aside>
      </div>

      {/* mock 3-D Secure */}
      <Modal open={phase === 'otp'} onClose={() => setPhase('idle')} title={t('تأكيد البنك (3-D Secure)', 'Bank verification (3-D Secure)')} size="sm">
        <div className="space-y-4 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-info/15 text-info">
            <Lock size={24} />
          </div>
          <p className="text-small text-muted">
            {t('بعتنالك كود على الموبايل المسجل في البنك لتأكيد دفع', 'We sent a code to your bank-registered phone to confirm')} <b className="text-ink">{money(tot.total)}</b>
          </p>
          <input value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" dir="ltr" placeholder="••••••" className="field num text-center text-[1.6rem] tracking-[0.5em]" data-autofocus autoComplete="one-time-code" />
          <p className="text-caption text-warn">{t('ديمو: اكتب أي ٦ أرقام', 'Demo: type any 6 digits')}</p>
          <button type="button" disabled={otp.length < 6} onClick={finish} className="btn-volt w-full">
            {t('تأكيد الدفع', 'Confirm payment')}
          </button>
        </div>
      </Modal>

      {/* processing overlay */}
      <AnimatePresence>
        {phase === 'processing' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[130] flex flex-col items-center justify-center gap-5 bg-canvas/95 backdrop-blur-md">
            <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1.1, ease: 'linear' }} className="text-volt">
              <Loader2 size={46} />
            </motion.div>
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
    <AnimatePresence mode="wait">
      <motion.p key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="text-body font-bold text-ink">
        {steps[i]}
      </motion.p>
    </AnimatePresence>
  );
}
