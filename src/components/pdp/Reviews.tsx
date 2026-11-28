'use client';

import { motion } from 'framer-motion';
import { BadgeCheck, Quote } from 'lucide-react';
import type { Product } from '@/data/catalog';
import { useLang } from '@/context/LangContext';
import { Avatar, Stars } from '@/components/ui';
import { EASE } from '@/lib/utils';

const REVIEWS = [
  { name: 'محمد عادل', en: 'Mohamed Adel', hue: 80, r: 5, ago: { ar: 'من ٣ أيام', en: '3 days ago' }, ar: 'أصلي ١٠٠٪ وجربت الكود على العلبة. التوصيل وصل القنطرة في يوم.', enT: 'Genuine, checked the code on the tub. Delivered to El Qantara in a day.' },
  { name: 'يوسف حسن', en: 'Youssef Hassan', hue: 200, r: 5, ago: { ar: 'من أسبوع', en: '1 week ago' }, ar: 'الطعم حلو جدًا وبيدوب بسرعة. تاني مرة أطلب.', enT: 'Tastes great and mixes fast. Second order.' },
  { name: 'كريم مصطفى', en: 'Karim Mostafa', hue: 20, r: 4, ago: { ar: 'من أسبوعين', en: '2 weeks ago' }, ar: 'المنتج ممتاز، بس كنت عايز التغليف يبقى أتقل شوية. الخدمة على الواتساب محترمة.', enT: 'Great product; packaging could be sturdier. WhatsApp service is excellent.' },
];
const SPLIT = [78, 15, 5, 1, 1];

export function Reviews({ p }: { p: Product }) {
  const { t, n, lang, num } = useLang();
  const tags = [t('أصلي', 'Genuine'), t('بيدوب بسرعة', 'Mixes fast'), t('طعم حلو', 'Great taste'), t('توصيل سريع', 'Fast delivery'), t('سعر كويس', 'Good value')];
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)] lg:gap-10">
      <div className="lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-[1.8rem] border border-line bg-surface p-6 sm:p-7">
          <div className="flex items-end gap-4">
            <p className="num text-[5rem] leading-[0.8] text-ink" dir="ltr">
              {p.rating.toFixed(1)}
            </p>
            <div className="pb-1">
              <Stars value={p.rating} size={18} />
              <p className="mt-1.5 text-small text-muted">{t(`من ${num(p.reviews)} تقييم`, `from ${num(p.reviews)} reviews`)}</p>
            </div>
          </div>
          <div className="mt-6 space-y-2.5">
            {[5, 4, 3, 2, 1].map((s, i) => (
              <div key={s} className="flex items-center gap-3 text-caption text-muted">
                <span className="num w-3 text-ink" dir="ltr">
                  {s}
                </span>
                <div className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-raised">
                  <motion.div className="h-full rounded-full bg-volt" initial={{ width: 0 }} whileInView={{ width: `${SPLIT[i]}%` }} viewport={{ once: true }} transition={{ duration: 0.9, ease: EASE, delay: i * 0.05 }} />
                </div>
                <span className="num w-9 text-end" dir="ltr">
                  {SPLIT[i]}%
                </span>
              </div>
            ))}
          </div>
          <div className="mt-6 border-t border-line pt-5">
            <p className="mb-2.5 text-caption font-bold text-subtle">{t('أكتر حاجات اتقالت', 'Most mentioned')}</p>
            <div className="flex flex-wrap gap-1.5">
              {tags.map((x) => (
                <span key={x} className="rounded-full bg-raised px-3 py-1.5 text-caption font-bold text-ink">
                  {x}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <ul className="grid min-w-0 grid-cols-1 gap-3">
        {REVIEWS.map((r, i) => {
          const fl = p.flavors?.[i % p.flavors.length];
          return (
            <motion.li
              key={r.en}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ delay: i * 0.07, ease: EASE, duration: 0.6 }}
              className="relative rounded-[1.8rem] border border-line bg-surface p-5 sm:p-7"
            >
              <Quote size={44} className="pointer-events-none absolute end-5 top-5 text-line-strong/60 sm:end-7 sm:top-7" aria-hidden />
              <Stars value={r.r} size={15} />
              <p className="mt-3 max-w-[40rem] text-[1.08rem] font-semibold leading-[1.8] text-ink sm:text-[1.18rem]">{lang === 'ar' ? r.ar : r.enT}</p>
              <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2">
                <Avatar m={{ name: r.name, hue: r.hue }} size={36} />
                <div className="min-w-0">
                  <p className="text-small font-bold text-ink">{lang === 'ar' ? r.name : r.en}</p>
                  <p className="text-caption text-subtle">{n(r.ago)}</p>
                </div>
                <span className="ms-auto flex flex-wrap items-center gap-1.5">
                  {fl && (
                    <span className="flex items-center gap-1.5 rounded-full bg-raised px-2.5 py-1 text-caption font-semibold text-muted">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: fl.hex }} />
                      {n(fl.name)}
                    </span>
                  )}
                  <span className="flex items-center gap-1 rounded-full bg-ok/10 px-2.5 py-1 text-caption font-bold text-ok">
                    <BadgeCheck size={13} /> {t('مشتري مؤكد', 'Verified buyer')}
                  </span>
                </span>
              </div>
            </motion.li>
          );
        })}
      </ul>
    </div>
  );
}
