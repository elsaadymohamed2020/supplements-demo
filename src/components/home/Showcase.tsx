'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useSpring, useTransform } from 'framer-motion';
import { ArrowUpLeft, ArrowUpRight } from 'lucide-react';
import { productById } from '@/data/catalog';
import { useLang } from '@/context/LangContext';
import { useStore } from '@/store/store';
import { cn, EASE } from '@/lib/utils';
import { Skeleton } from '@/components/ui';
import { ProductCard } from '@/components/site/ProductCard';
import { ProductArt } from '@/components/art/ProductArt';

function useIsDesktop() {
  const [d, setD] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const on = () => setD(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return d;
}

/* ---------- best sellers: pinned horizontal rail on desktop, swipe rail on phones ---------- */
export function ProductRail() {
  const { t, dir, lang } = useLang();
  const { visibleProducts, ready } = useStore();
  const desktop = useIsDesktop();
  const wrap = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [dist, setDist] = useState(0);
  const list = useMemo(() => [...visibleProducts].sort((a, b) => b.reviews - a.reviews).slice(0, 10), [visibleProducts]);
  const Arrow = lang === 'ar' ? ArrowUpLeft : ArrowUpRight;

  useLayoutEffect(() => {
    const measure = () => {
      if (!track.current) return;
      setDist(Math.max(0, track.current.scrollWidth - window.innerWidth + 48));
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [ready, list.length, desktop]);

  const { scrollYProgress } = useScroll({ target: wrap, offset: ['start start', 'end end'] });
  const raw = useTransform(scrollYProgress, [0, 1], [0, dir === 'rtl' ? dist : -dist]);
  const x = useSpring(raw, { stiffness: 140, damping: 30, mass: 0.4 });
  const bar = useTransform(scrollYProgress, [0, 1], ['0%', '100%']);

  const head = (
    <div className="wrap mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="eyebrow mb-3">{t('الأكثر مبيعًا', 'Best sellers')}</p>
        <h2 className="h-display text-[clamp(2.4rem,6vw,5rem)] text-ink">{t('اللي الكل بيطلبه', 'Everyone’s go-to')}</h2>
      </div>
      <div className="flex items-center gap-4">
        {desktop && (
          <div className="hidden h-[3px] w-40 overflow-hidden rounded-full bg-white/10 lg:block">
            <motion.div className="h-full bg-volt" style={{ width: bar }} />
          </div>
        )}
        <Link href="/shop" className="btn-ghost">
          {t('كل المنتجات', 'All products')} <Arrow size={16} />
        </Link>
      </div>
    </div>
  );

  if (!desktop)
    return (
      <section ref={wrap} className="relative pt-20">
        {head}
        <div className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:px-6">
          {ready ? list.map((p, i) => <ProductCard key={p.id} p={p} i={i} className="w-[68vw] max-w-[300px] shrink-0 snap-start" />) : [0, 1].map((k) => <Skeleton key={k} className="aspect-[4/6] w-[68vw] shrink-0" />)}
        </div>
      </section>
    );

  return (
    <section ref={wrap} className="relative mt-24" style={{ height: `calc(100vh + ${dist}px)` }}>
      <div className="sticky top-0 flex h-screen flex-col justify-center overflow-hidden">
        {head}
        <motion.div ref={track} style={{ x }} className="flex w-max gap-5 ps-10 will-change-transform">
          {ready ? list.map((p, i) => <ProductCard key={p.id} p={p} i={i} className="w-[300px] shrink-0 xl:w-[320px]" />) : [0, 1, 2, 3].map((k) => <Skeleton key={k} className="aspect-[4/6] w-[300px] shrink-0" />)}
        </motion.div>
      </div>
    </section>
  );
}

/* ---------- scroll story: pinned volt panel, the tub turns while three facts step through ---------- */
export function ScrollStory() {
  const { t, n } = useLang();
  const ref = useRef<HTMLDivElement>(null);
  const p = productById('creatine-mono')!;
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const scale = useTransform(scrollYProgress, [0, 0.5, 1], [0.86, 1.06, 0.96]);
  const rotate = useTransform(scrollYProgress, [0, 1], [-12, 10]);
  const y = useTransform(scrollYProgress, [0, 1], [30, -30]);
  const ring = useTransform(scrollYProgress, [0, 1], [0, 220]);
  const [step, setStep] = useState(0);
  useMotionValueEvent(scrollYProgress, 'change', (v) => setStep(v < 0.34 ? 0 : v < 0.67 ? 1 : 2));

  const steps = [
    { k: '5g', title: t('جرعة واحدة في اليوم', 'One scoop a day'), body: t('٥ جرام في أي وقت، مع مية أو عصير. مش محتاج تحميل ولا حسابات.', '5 g any time, in water or juice. No loading phase, no maths.') },
    { k: '0', title: t('صفر سكر، صفر سعرات', 'Zero sugar, zero calories'), body: t('كرياتين مونوهيدرات نقي ١٠٠٪، ميكرونايزد عشان يدوب في ثانية.', '100% pure creatine monohydrate, micronized to dissolve in a second.') },
    { k: '60', title: t('حصة في كل علبة', 'Servings per tub'), body: t('شهرين كاملين من التمرين بأقل من ٢٥ ج.م للحصة. وكل علبة عليها كود تحقق.', 'Two full months of training for under EGP 25 a serving, with a verification code on every tub.') },
  ];

  return (
    <section ref={ref} className="relative mt-24 h-[300vh] bg-volt text-on-volt">
      <div className="sticky top-0 flex h-screen items-center overflow-hidden">
        <div className="slashes absolute inset-0 opacity-30 mix-blend-multiply" aria-hidden />
        <div className="wrap relative grid w-full grid-cols-1 items-center gap-4 lg:grid-cols-2 lg:gap-10">
          {/* art */}
          <div className="relative mx-auto aspect-square w-[min(78vw,46svh)] lg:w-[min(42vw,72vh)]">
            <motion.div className="absolute inset-[6%] rounded-full border-2 border-dashed border-black/20" style={{ rotate: ring }} />
            <div className="absolute inset-[14%] rounded-full bg-black/10" />
            <motion.div style={{ scale, rotate, y }} className="absolute inset-0">
              <ProductArt p={p} flavor="blue" className="h-full w-full drop-shadow-[0_40px_40px_rgba(0,0,0,0.35)]" />
            </motion.div>
          </div>

          {/* facts */}
          <div className="relative">
            <p className="mb-3 text-small font-extrabold opacity-70">{t('ليه الكرياتين؟', 'Why creatine?')}</p>
            <div className="relative h-[clamp(6rem,18vw,12rem)] overflow-hidden">
              <AnimatePresence mode="wait">
                <motion.p
                  key={step}
                  className="num absolute inset-0 text-[clamp(6rem,18vw,12rem)] leading-[0.9]"
                  initial={{ y: '100%' }}
                  animate={{ y: 0 }}
                  exit={{ y: '-100%' }}
                  transition={{ duration: 0.55, ease: EASE }}
                  dir="ltr"
                  style={{ textAlign: 'start' }}
                >
                  {steps[step].k}
                </motion.p>
              </AnimatePresence>
            </div>
            <AnimatePresence mode="wait">
              <motion.div key={step} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.45, ease: EASE }}>
                <h3 className="h-display mt-2 text-[clamp(1.8rem,4vw,3.2rem)]">{steps[step].title}</h3>
                <p className="mt-3 max-w-md text-body font-semibold opacity-75">{steps[step].body}</p>
              </motion.div>
            </AnimatePresence>
            <div className="mt-8 flex items-center gap-3">
              {steps.map((_, k) => (
                <span key={k} className={cn('h-1.5 rounded-full bg-black transition-all duration-500', k === step ? 'w-12' : 'w-4 opacity-25')} />
              ))}
              <Link href={`/product/${p.id}`} className="btn ms-auto bg-on-volt px-6 text-volt">
                {n(p.name)}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
