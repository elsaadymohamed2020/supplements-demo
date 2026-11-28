'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  BadgeCheck,
  BadgePercent,
  BatteryFull,
  Beef,
  BicepsFlexed,
  Brain,
  CandyOff,
  Droplets,
  Dumbbell,
  Flame,
  Gift,
  HeartPulse,
  Leaf,
  Milk,
  Package,
  Plane,
  Plus,
  Shield,
  ShieldPlus,
  Sparkles,
  Timer,
  Truck,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { BRAND, type L } from '@/config/brand';
import type { Product, Size } from '@/data/catalog';
import { useLang } from '@/context/LangContext';
import { cn, EASE } from '@/lib/utils';
import { SpecSheet, SupplementFacts } from './Facts';

/* pick an icon from the benefit's English wording */
const ICONS: [RegExp, LucideIcon][] = [
  [/sugar|zero/i, CandyOff],
  [/protein/i, Beef],
  [/mix|creamy/i, Droplets],
  [/hydrat|water/i, Droplets],
  [/strength|reps|set|grip|support|stability/i, Dumbbell],
  [/energy|kcal|bulk/i, Flame],
  [/focus/i, Brain],
  [/pump|muscle/i, BicepsFlexed],
  [/recover/i, Activity],
  [/heart/i, HeartPulse],
  [/battery/i, BatteryFull],
  [/travel/i, Plane],
  [/bloat|digest|lactose|stomach/i, Leaf],
  [/save|value|price/i, BadgePercent],
  [/gift/i, Gift],
  [/shipping|delivery/i, Truck],
  [/immun/i, ShieldPlus],
  [/leather|padding|leak|bpa/i, Shield],
  [/milk/i, Milk],
  [/dose|absorb|crash|pre-cardio/i, Timer],
  [/joint|taste|clean/i, Sparkles],
];
export const benefitIcon = (b: L): LucideIcon => ICONS.find(([re]) => re.test(b.en))?.[1] ?? Zap;

/** Icon strip of the product's key benefits */
export function BenefitStrip({ p }: { p: Product }) {
  const { n } = useLang();
  const list = p.benefits.slice(0, 4);
  return (
    <div className={cn('grid grid-cols-2 gap-px overflow-hidden rounded-[1.6rem] border border-line bg-line', list.length >= 4 ? 'lg:grid-cols-4' : list.length === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-2')}>
      {list.map((b, i) => {
        const Icon = benefitIcon(b);
        return (
          <motion.div
            key={b.en}
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.6, ease: EASE, delay: i * 0.06 }}
            className={cn('flex min-w-0 items-center gap-3 bg-surface p-4 sm:gap-4 sm:p-6', list.length === 3 && i === 2 && 'col-span-2 lg:col-span-1')}
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-volt text-on-volt sm:h-12 sm:w-12">
              <Icon size={20} strokeWidth={2.2} />
            </span>
            <span className="min-w-0 text-small font-extrabold leading-snug text-ink sm:text-body">{n(b)}</span>
          </motion.div>
        );
      })}
    </div>
  );
}

type Tab = 'about' | 'use' | 'faq';

/** Tabbed product details next to the label / spec sheet */
export function Details({ p, size }: { p: Product; size: Size }) {
  const { t, n, money } = useLang();
  const [tab, setTab] = useState<Tab>('about');
  const supplement = !['accessories', 'apparel', 'boxes'].includes(p.cat);
  const tabs: { k: Tab; l: string }[] = [
    { k: 'about', l: t('عن المنتج', 'Overview') },
    { k: 'use', l: t('طريقة الاستخدام', 'How to use') },
    { k: 'faq', l: t('أسئلة شائعة', 'FAQ') },
  ];
  const faq: { q: string; a: React.ReactNode }[] = [
    {
      q: t('المنتج أصلي؟', 'Is it original?'),
      a: (
        <>
          {t('أيوه، ١٠٠٪. كل علبة عليها كود تحقق تقدر تتأكد منه، وكمان بيكسبك نقاط.', 'Yes, 100%. Every tub carries a verification code you can check, and it earns you points.')}{' '}
          <Link href="/verify" className="font-bold text-volt underline-offset-4 hover:underline">
            {t('اتحقق من علبتك', 'Verify your tub')}
          </Link>
        </>
      ),
    },
    {
      q: t('التوصيل بياخد قد إيه؟', 'How long is delivery?'),
      a: t(
        `من ٢٤ لـ ٧٢ ساعة حسب المحافظة. الشحن مجاني فوق ${money(BRAND.freeShippingOver)}، وغير كده ${money(BRAND.shippingFee)}.`,
        `24 to 72 hours depending on your governorate. Free over ${money(BRAND.freeShippingOver)}, otherwise ${money(BRAND.shippingFee)}.`,
      ),
    },
    {
      q: t('أقدر أدفع إزاي؟', 'How can I pay?'),
      a: t('كاش عند الاستلام، كارت بنكي، إنستاباي، فودافون كاش أو فوري.', 'Cash on delivery, bank card, InstaPay, Vodafone Cash or Fawry.'),
    },
    {
      q: t('أقدر أتابع طلبي؟', 'Can I track my order?'),
      a: (
        <>
          {t('أكيد، برقم الأوردر من صفحة التتبع، وهنبعتلك تحديثات على واتساب.', 'Sure, with your order number on the tracking page, plus WhatsApp updates.')}{' '}
          <Link href="/track" className="font-bold text-volt underline-offset-4 hover:underline">
            {t('تتبع طلبك', 'Track an order')}
          </Link>
        </>
      ),
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,430px)] lg:gap-14">
      <div className="min-w-0">
        <div role="tablist" aria-label={t('تفاصيل المنتج', 'Product details')} className="no-scrollbar flex max-w-full gap-1 overflow-x-auto rounded-full border border-line bg-inset p-1 sm:inline-flex">
          {tabs.map((x) => (
            <button
              key={x.k}
              type="button"
              role="tab"
              aria-selected={tab === x.k}
              onClick={() => setTab(x.k)}
              className={cn('relative flex-1 whitespace-nowrap rounded-full px-4 py-2.5 text-small font-bold transition-colors sm:flex-none sm:px-5', tab === x.k ? 'text-on-volt' : 'text-muted hover:text-ink')}
            >
              {tab === x.k && <motion.span layoutId="pdp-tab" className="absolute inset-0 rounded-full bg-volt" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
              <span className="relative z-10">{x.l}</span>
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={tab} role="tabpanel" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.3, ease: EASE }} className="pt-7">
            {tab === 'about' && (
              <div className="space-y-6">
                <p className="max-w-[40rem] text-[1.15rem] leading-[1.9] text-ink/90 sm:text-[1.3rem]">{n(p.desc)}</p>
                {p.contents && (
                  <div className="rounded-[1.4rem] border border-volt/30 bg-volt/[0.06] p-5">
                    <p className="mb-3 flex items-center gap-2 text-small font-extrabold text-volt">
                      <Package size={16} /> {t('جوا البوكس', 'Inside the box')}
                    </p>
                    <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {p.contents.map((c) => (
                        <li key={c.en} className="flex items-center gap-2.5 text-small font-semibold text-ink">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-volt text-on-volt">
                            <Plus size={13} strokeWidth={3} />
                          </span>
                          {n(c)}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {p.benefits.map((b) => (
                    <li key={b.en} className="flex items-center gap-2.5 rounded-2xl border border-line bg-surface px-4 py-3 text-small font-bold text-ink">
                      <BadgeCheck size={16} className="shrink-0 text-volt" /> {n(b)}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {tab === 'use' && (
              <div className="space-y-4">
                <div className="flex gap-4 rounded-[1.4rem] border border-line bg-surface p-5 sm:p-6">
                  <span className="num flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-volt text-[1.4rem] text-on-volt">01</span>
                  <p className="min-w-0 text-[1.05rem] leading-[1.85] text-ink sm:text-[1.15rem]">{n(p.use)}</p>
                </div>
                {supplement && (
                  <div className="flex gap-4 rounded-[1.4rem] border border-line bg-inset p-5 sm:p-6">
                    <span className="num flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-raised text-[1.4rem] text-ink">02</span>
                    <p className="min-w-0 text-body leading-[1.85] text-muted">
                      {t('اشرب مية كفاية طول اليوم، والتزم بالجرعة المكتوبة. النتيجة بتيجي مع الاستمرار والأكل الكويس والنوم.', 'Stay hydrated and stick to the stated dose. Results come from consistency, good food and sleep.')}
                    </p>
                  </div>
                )}
              </div>
            )}

            {tab === 'faq' && <Faq items={faq} />}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="min-w-0 lg:sticky lg:top-24 lg:self-start">{p.facts ? <SupplementFacts p={p} size={size} /> : <SpecSheet p={p} size={size} />}</div>
    </div>
  );
}

function Faq({ items }: { items: { q: string; a: React.ReactNode }[] }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <ul className="divide-y divide-line border-y border-line">
      {items.map((it, i) => {
        const on = open === i;
        return (
          <li key={it.q}>
            <button type="button" aria-expanded={on} onClick={() => setOpen(on ? null : i)} className="flex w-full items-center justify-between gap-4 py-5 text-start text-[1.02rem] font-extrabold text-ink">
              {it.q}
              <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-[transform,background-color,border-color,color] duration-300', on ? 'rotate-45 border-volt bg-volt text-on-volt' : 'border-line-strong text-muted')}>
                <Plus size={15} strokeWidth={2.6} />
              </span>
            </button>
            <AnimatePresence initial={false}>
              {on && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: EASE }} className="overflow-hidden">
                  <p className="max-w-[38rem] pb-5 text-body leading-[1.85] text-muted">{it.a}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </li>
        );
      })}
    </ul>
  );
}
