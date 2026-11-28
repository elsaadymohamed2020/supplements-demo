'use client';

import type { Product, Size } from '@/data/catalog';
import { CATS, isKit } from '@/data/catalog';
import { artOf } from '@/data/art';
import { useLang } from '@/context/LangContext';
import { cn } from '@/lib/utils';

/** Printed-label style "Supplement Facts" panel (off-white card, heavy black rules). */
export function SupplementFacts({ p, size, className }: { p: Product; size: Size; className?: string }) {
  const { t, n } = useLang();
  if (!p.facts) return null;
  return (
    <div className={cn('rounded-[1.6rem] bg-[#f3f2ec] p-3 text-[#0b0b0b] shadow-float sm:p-4', className)}>
      <div className="border-[2.5px] border-[#0b0b0b] px-3 pb-3 pt-2.5 sm:px-4">
        <p className="h-display text-[2.1rem] leading-none sm:text-[2.5rem]">{t('القيمة الغذائية', 'Supplement Facts')}</p>
        <div className="mt-2 space-y-0.5 text-small">
          <p className="flex justify-between gap-3">
            <span className="font-semibold">{t('حجم الحصة', 'Serving size')}</span>
            <span className="font-bold">{n(p.facts.serving)}</span>
          </p>
          {size.servings && (
            <p className="flex justify-between gap-3">
              <span className="font-semibold">{t('عدد الحصص في العبوة', 'Servings per container')}</span>
              <span className="font-extrabold tabular-nums" dir="ltr">
                {size.servings}
              </span>
            </p>
          )}
        </div>
        <div className="mt-2 h-[10px] bg-[#0b0b0b]" />
        <div className="flex justify-between gap-3 border-b border-[#0b0b0b] py-1.5 text-caption font-extrabold">
          <span>{t('الكمية في الحصة', 'Amount per serving')}</span>
          <span>{t('٪ القيمة اليومية', '% Daily Value')}</span>
        </div>
        {p.facts.rows.map((r) => {
          const cal = r.k.en === 'Calories';
          return (
            <div key={r.k.en} className={cn('flex items-baseline justify-between gap-3 border-b border-[#0b0b0b]/50 py-2 text-small', cal && 'border-b-[5px] border-[#0b0b0b] text-body font-extrabold')}>
              <span className="min-w-0 font-bold">{n(r.k)}</span>
              <span className="flex shrink-0 items-baseline gap-5">
                <span className="font-extrabold tabular-nums" dir="ltr">
                  {r.v}
                </span>
                <span className="w-6 text-end font-bold">{cal ? '' : '†'}</span>
              </span>
            </div>
          );
        })}
        <div className="mt-1 h-[5px] bg-[#0b0b0b]" />
        <p className="mt-2 text-[0.72rem] leading-snug">† {t('القيمة اليومية غير محددة.', 'Daily Value not established.')}</p>
      </div>
      <p className="px-1 pt-3 text-[0.72rem] leading-snug text-black/60">{t('مكمل غذائي، مش بديل عن أكل متوازن. لو عندك أي مشكلة صحية استشير دكتور قبل الاستخدام.', 'A food supplement, not a substitute for a balanced diet. Consult a doctor first if you have a medical condition.')}</p>
    </div>
  );
}

/** Spec sheet for products without a nutrition label (gear, boxes). */
export function SpecSheet({ p, size, className }: { p: Product; size: Size; className?: string }) {
  const { t, n } = useLang();
  const art = artOf(p);
  const cat = CATS.find((c) => c.id === p.cat);
  const rows = [
    { k: p.cat === 'apparel' ? t('المقاس', 'Size') : t('الحجم', 'Size'), v: n(size.label) },
    ...(art.spec ? [{ k: t('العبوة', 'Pack'), v: art.spec, ltr: true }] : []),
    ...(cat ? [{ k: t('القسم', 'Category'), v: n(cat.name) }] : []),
    ...(p.flavors ? [{ k: isKit(p) ? t('الألوان', 'Colours') : t('الطعوم', 'Flavours'), v: p.flavors.map((f) => n(f.name)).join(' · ') }] : []),
    ...(p.cat === 'apparel'
      ? [
          { k: t('الغسيل', 'Care'), v: t('بارد ومقلوب، من غير مجفف', 'Cold, inside out, no dryer') },
          { k: t('الاستبدال', 'Exchange'), v: t('مقاس تاني مجانًا خلال ١٤ يوم', 'Free size swap within 14 days') },
        ]
      : [{ k: t('الأصالة', 'Authenticity'), v: t('أصلي ١٠٠٪', '100% original') }]),
  ];
  return (
    <div className={cn('rounded-[1.6rem] border border-line bg-surface p-5 sm:p-6', className)}>
      <p className="h-display text-[1.9rem] leading-none text-ink">{t('المواصفات', 'Specs')}</p>
      <dl className="mt-4 divide-y divide-line">
        {rows.map((r) => (
          <div key={r.k} className="flex items-baseline justify-between gap-4 py-3 text-small">
            <dt className="shrink-0 text-muted">{r.k}</dt>
            <dd className={cn('min-w-0 text-end font-bold text-ink', r.ltr && 'caps text-[0.72rem]')} dir={r.ltr ? 'ltr' : undefined}>
              {r.v}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
