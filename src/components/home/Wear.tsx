'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { Repeat, Ruler, Wind } from 'lucide-react';
import { productById } from '@/data/catalog';
import { useLang } from '@/context/LangContext';
import { cn, EASE } from '@/lib/utils';
import { ProductCard, ProductStage } from '@/components/site/ProductCard';
import { Reveal } from '@/components/site/Section';

const RAIL = ['tee-pump', 'joggers', 'shorts-train', 'leggings'];

/** FORMETAK Wear drop: hero hoodie with a live colour switch + the core apparel line */
export function WearDrop() {
  const { t, n, money } = useLang();
  const hoodie = productById('hoodie')!;
  const [color, setColor] = useState(hoodie.flavors?.[2]?.id ?? 'black');
  const perks = [
    { Icon: Wind, l: t('خامات بتتنفس', 'Breathable fabrics') },
    { Icon: Ruler, l: t('مقاسات S لـ XXL', 'Sizes S to XXL') },
    { Icon: Repeat, l: t('استبدال المقاس مجانًا', 'Free size exchange') },
  ];
  return (
    <section className="wrap pt-24" aria-labelledby="wear-title">
      <div className="relative overflow-hidden rounded-[2rem] border border-line bg-surface">
        <span
          aria-hidden
          className="caps pointer-events-none absolute -bottom-[0.18em] end-[-0.04em] select-none font-display text-[clamp(7rem,24vw,20rem)] leading-none text-transparent"
          style={{ WebkitTextStroke: '1px rgb(var(--ink) / 0.09)' }}
          dir="ltr"
        >
          WEAR
        </span>
        <div className="relative grid items-center gap-8 p-6 sm:p-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:p-14">
          <Reveal className="min-w-0">
            <p className="eyebrow mb-4">{t('جديد · FORMETAK Wear', 'New · FORMETAK Wear')}</p>
            <h2 id="wear-title" className="h-display text-[clamp(2.6rem,7vw,5.2rem)] text-ink">
              {t('اتمرن بيه. واخرج بيه.', 'Train in it. Live in it.')}
            </h2>
            <p className="mt-4 max-w-md text-body text-muted">
              {t(
                'تيشيرتات وهوديز وشورتات وليجن بطبعة فورمتك، معمولة للجيم وللشارع. ومعاها كل عدة التمرين: جوانتي، ركبة، أستك، حبل وشنطة.',
                'Tees, hoodies, shorts and leggings with the FORMETAK print, made for the gym and the street. Plus all your training kit: gloves, sleeves, bands, ropes and bags.',
              )}
            </p>
            <ul className="mt-6 flex flex-wrap gap-2">
              {perks.map(({ Icon, l }) => (
                <li key={l} className="flex items-center gap-2 rounded-full border border-line bg-inset px-3.5 py-2 text-small font-bold text-ink">
                  <Icon size={15} className="text-volt" /> {l}
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/shop?cat=apparel" className="btn-volt px-7 py-3.5 text-[1rem]">
                {t('تسوق الملابس', 'Shop activewear')}
              </Link>
              <Link href="/shop?cat=accessories" className="btn-ghost px-6 py-3.5 text-[1rem]">
                {t('عدة الجيم', 'Gym gear')}
              </Link>
            </div>
          </Reveal>

          <Reveal delay={0.1} className="relative min-w-0">
            <div className="relative mx-auto aspect-[4/5] w-full max-w-[460px]">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.div key={color} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.02 }} transition={{ duration: 0.45, ease: EASE }} className="absolute inset-0">
                  <Link href={`/product/${hoodie.id}`} aria-label={n(hoodie.name)} className="block h-full">
                    <ProductStage p={hoodie} flavor={color} className="h-full rounded-[2rem]" artClass="!h-[90%] !w-[90%] animate-float" />
                  </Link>
                </motion.div>
              </AnimatePresence>
              <div className="absolute inset-x-4 bottom-4 flex items-center justify-between gap-3 rounded-full bg-black/75 p-1.5 ps-4 backdrop-blur-md">
                <div className="min-w-0 text-white">
                  <p className="truncate text-small font-extrabold">{n(hoodie.name)}</p>
                  <p className="text-caption text-white/70">{money(hoodie.sizes[0].price)}</p>
                </div>
                <div className="flex shrink-0 gap-1.5" role="radiogroup" aria-label={t('اختار اللون', 'Choose colour')}>
                  {hoodie.flavors!.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      role="radio"
                      aria-checked={color === f.id}
                      aria-label={n(f.name)}
                      title={n(f.name)}
                      onClick={() => setColor(f.id)}
                      className={cn('h-9 w-9 rounded-full ring-2 ring-offset-2 ring-offset-black transition-transform hover:scale-110', color === f.id ? 'ring-volt' : 'ring-transparent')}
                      style={{ background: f.hex }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4">
        {RAIL.map((id, i) => (
          <ProductCard key={id} p={productById(id)!} i={i} />
        ))}
      </div>
    </section>
  );
}
