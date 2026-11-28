'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowUpLeft, ArrowUpRight, Hand, Plus, Trophy, Zap } from 'lucide-react';
import { BRAND, type L } from '@/config/brand';
import { productById } from '@/data/catalog';
import { useLang } from '@/context/LangContext';
import { useStore } from '@/store/store';
import { cn, EASE } from '@/lib/utils';
import { Stars, useToast } from '@/components/ui';
import { ProductArt } from '@/components/art/ProductArt';
import { flyToCart } from '@/components/site/FlyToCart';
import { Magnetic } from '@/components/site/Magnetic';
import type { TubSpec } from '@/components/art/Tub3D';

const Tub3D = dynamic(() => import('@/components/art/Tub3D'), { ssr: false });

type Slide = { pid: string; flavor?: string; tub: TubSpec; big: L; line: L };
const SLIDES: Slide[] = [
  {
    pid: 'creatine-mono',
    flavor: 'none',
    tub: { accent: '#d6ec1f', word: 'CREATINE', sub: 'MONOHYDRATE', spec: '300 G · 60 SERVINGS' },
    big: { ar: 'كرياتين', en: 'CREATINE' },
    line: { ar: 'قوة أكتر في كل سِت', en: 'More power, every set' },
  },
  {
    pid: 'preworkout-volt',
    flavor: 'punch',
    tub: { accent: '#e8365d', word: 'VOLT', sub: 'PRE-WORKOUT', spec: '30 SERVINGS' },
    big: { ar: 'طاقة', en: 'ENERGY' },
    line: { ar: 'تركيز وبامب من أول عدة', en: 'Focus and pump from rep one' },
  },
  {
    pid: 'whey-isolate',
    flavor: 'van',
    tub: { accent: '#f1e3b8', word: 'ISO WHEY', sub: '27G PROTEIN', spec: '2 LB · 30 SERVINGS', xl: true },
    big: { ar: 'بروتين', en: 'PROTEIN' },
    line: { ar: '٢٧ جم بروتين نضيف في السكوب', en: '27 g clean protein per scoop' },
  },
];
const DURATION = 7000;

export function HeroStage() {
  const { t, n, money, lang } = useLang();
  const { addToCart, products } = useStore();
  const toast = useToast();
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [ready3d, setReady3d] = useState(false);
  const addBtn = useRef<HTMLButtonElement>(null);
  const s = SLIDES[i];
  const p = products.find((x) => x.id === s.pid) ?? productById(s.pid)!;
  const size = p.sizes[0];
  const Arrow = lang === 'ar' ? ArrowUpLeft : ArrowUpRight;
  const accent = s.tub.accent;
  const reduce = useReducedMotion();
  const go = (k: number) => setI(k);
  // the active progress bar is a CSS animation; when it ends we advance (no per-frame React renders)
  const next = () => setI((x) => (x + 1) % SLIDES.length);
  useEffect(() => {
    const onVis = () => setPaused(document.visibilityState !== 'visible');
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  return (
    <section className="relative isolate overflow-hidden" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      {/* colour wash */}
      <AnimatePresence>
        <motion.div
          key={accent}
          className="absolute inset-0 -z-20"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.1, ease: EASE }}
          style={{ background: `radial-gradient(60% 55% at 50% 52%, ${accent}55 0%, ${accent}14 45%, transparent 72%)` }}
        />
      </AnimatePresence>
      <div className="grid-bg absolute inset-0 -z-10 opacity-40 [mask-image:radial-gradient(ellipse_at_50%_60%,black,transparent_70%)]" aria-hidden />

      <div className="wrap relative grid min-h-[calc(100svh-6.5rem)] grid-cols-1 items-center gap-6 pb-8 pt-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)_minmax(0,0.9fr)] lg:gap-4 lg:pb-10">
        {/* giant word */}
        <div className="pointer-events-none absolute inset-x-0 top-[6%] -z-10 flex justify-center overflow-hidden lg:top-1/2 lg:-translate-y-1/2" aria-hidden>
          <AnimatePresence mode="wait">
            <motion.span
              key={s.big.en + lang}
              className="h-display whitespace-nowrap text-[26vw] leading-none lg:text-[17vw]"
              style={{ color: 'transparent', WebkitTextStroke: `2px ${accent}66` }}
              initial={{ opacity: 0, y: 60, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -40 }}
              transition={{ duration: 0.8, ease: EASE }}
            >
              {n(s.big)}
            </motion.span>
          </AnimatePresence>
        </div>

        {/* 3D product */}
        <div className="relative order-first h-[46svh] min-h-[320px] lg:order-none lg:col-start-2 lg:row-start-1 lg:h-[72svh] lg:max-h-[720px]">
          <AnimatePresence>
            {!ready3d && (
              <motion.div key="fallback" className="absolute inset-0 flex items-center justify-center" exit={{ opacity: 0 }} transition={{ duration: 0.6 }}>
                <ProductArt p={p} flavor={s.flavor} className="h-[78%] w-auto" />
              </motion.div>
            )}
          </AnimatePresence>
          <Tub3D spec={s.tub} className="absolute inset-0" onReady={() => setTimeout(() => setReady3d(true), 250)} />
          <p className="pointer-events-none absolute bottom-1 start-1/2 flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap text-caption text-muted rtl:translate-x-1/2">
            <Hand size={13} className="animate-float" /> {t('اسحب عشان تلف العلبة', 'Drag to spin')}
          </p>
        </div>

        {/* copy */}
        <div className="relative z-10 lg:col-start-1 lg:row-start-1">
          <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE }} className="eyebrow mb-4">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-volt text-on-volt">
              <Zap size={13} strokeWidth={2.6} />
            </span>
            {n(BRAND.tagline)}
          </motion.p>
          <h1 className="h-display whitespace-nowrap text-[clamp(2.7rem,11vw,4.2rem)] text-ink lg:text-[clamp(3rem,4.3vw,4.6rem)]">
            {(lang === 'ar' ? ['قوّي نفسك.', 'وتعالى أثبتها.'] : ['Fuel the', 'next PR.']).map((line, k) => (
              <span key={line} className="block overflow-hidden pb-[0.06em]">
                <motion.span className={cn('block', k === 1 && 'text-volt')} initial={{ y: '105%' }} animate={{ y: 0 }} transition={{ delay: 0.15 + k * 0.12, duration: 0.9, ease: EASE }}>
                  {line}
                </motion.span>
              </span>
            ))}
          </h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5, duration: 0.8 }} className="mt-5 max-w-[30rem] text-[1.02rem] leading-relaxed text-muted">
            {t('مكملات أصلية بتوصل لباب بيتك في كل المحافظات، وتحديات بجوايز حقيقية، ومجتمع بيشجعك تكمّل.', 'Original supplements delivered anywhere in Egypt, challenges with real prizes, and a community that keeps you going.')}
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6, duration: 0.7, ease: EASE }} className="mt-7 flex flex-wrap gap-3">
            <Magnetic>
              <Link href="/shop" className="btn-volt px-7 py-3.5 text-[1rem]">
                {t('تسوق دلوقتي', 'Shop now')} <Arrow size={18} strokeWidth={2.5} />
              </Link>
            </Magnetic>
            <Magnetic>
              <Link href="/challenges" className="btn-ghost px-6 py-3.5 text-[1rem]">
                <Trophy size={17} /> {n(BRAND.challengeCall)}
              </Link>
            </Magnetic>
          </motion.div>
          <motion.dl initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.85 }} className="mt-8 flex gap-6">
            {[
              { k: BRAND.stats.followers, v: t('متابع', 'followers') },
              { k: BRAND.stats.likes, v: t('لايك', 'likes') },
              { k: '4.9★', v: t('تقييم', 'rating') },
            ].map((x) => (
              <div key={x.v}>
                <dt className="num text-[1.5rem] leading-none text-ink" dir="ltr">
                  {x.k}
                </dt>
                <dd className="mt-1 text-caption text-muted">{x.v}</dd>
              </div>
            ))}
          </motion.dl>
        </div>

        {/* product panel */}
        <div className="relative z-10 lg:col-start-3 lg:row-start-1 lg:justify-self-end">
          <AnimatePresence mode="wait">
            <motion.div
              key={s.pid}
              initial={{ opacity: 0, y: 18, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -12, filter: 'blur(6px)' }}
              transition={{ duration: 0.55, ease: EASE }}
              className="w-full rounded-[1.75rem] border border-white/10 bg-white/[0.04] p-5 backdrop-blur-xl lg:w-[300px]"
            >
              <p className="text-caption font-bold" style={{ color: accent }}>
                {n(s.line)}
              </p>
              <p className="mt-2 text-[1.25rem] font-extrabold leading-tight text-ink">{n(p.name)}</p>
              <div className="mt-2 flex items-center gap-2 text-caption text-muted">
                <Stars value={p.rating} size={12} />
                <span dir="ltr">({p.reviews})</span>
              </div>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-[1.6rem] font-extrabold text-ink">{money(size.price)}</span>
                {size.compare && <span className="text-small text-subtle line-through">{money(size.compare)}</span>}
              </div>
              <div className="mt-4 flex gap-2">
                <button
                  ref={addBtn}
                  type="button"
                  onClick={() => {
                    addToCart(p.id, size.id, s.flavor && p.flavors?.some((f) => f.id === s.flavor) ? s.flavor : p.flavors?.[0]?.id, 1, false);
                    if (addBtn.current) flyToCart(addBtn.current, accent);
                    toast(t('اتضاف للسلة 💪', 'Added to cart 💪'));
                  }}
                  className="btn flex-1 text-on-volt"
                  style={{ background: accent, color: '#0a0a0a' }}
                >
                  <Plus size={16} strokeWidth={2.6} /> {t('ضيف للسلة', 'Add to cart')}
                </button>
                <Link href={`/product/${p.id}`} className="btn-ghost px-4" aria-label={t('التفاصيل', 'Details')}>
                  <Arrow size={17} />
                </Link>
              </div>
            </motion.div>
          </AnimatePresence>

          {/* slide selector */}
          <div className="mt-4 grid grid-cols-3 gap-2 lg:w-[300px]">
            {SLIDES.map((x, k) => {
              const xp = productById(x.pid)!;
              return (
                <button key={x.pid} type="button" onClick={() => go(k)} className={cn('group rounded-2xl p-2.5 text-start transition-colors', k === i ? 'bg-white/[0.07]' : 'hover:bg-white/[0.04]')}>
                  <span className="num block text-[0.8rem] text-subtle">0{k + 1}</span>
                  <span className={cn('mt-0.5 block truncate text-caption font-bold', k === i ? 'text-ink' : 'text-muted')}>{x.tub.word}</span>
                  <span className="mt-2 block h-[3px] overflow-hidden rounded-full bg-white/10">
                    {k === i && !reduce ? (
                      <span
                        key={`bar-${i}`}
                        className="block h-full rounded-full"
                        onAnimationEnd={next}
                        style={{ background: x.tub.accent, width: 0, animation: `grow ${DURATION}ms linear forwards`, animationPlayState: paused ? 'paused' : 'running' }}
                      />
                    ) : (
                      <span className="block h-full rounded-full" style={{ background: x.tub.accent, width: k <= i ? '100%' : '0%' }} />
                    )}
                  </span>
                  <span className="sr-only">{n(xp.name)}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
