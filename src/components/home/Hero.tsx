'use client';

import Link from 'next/link';
import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowUpLeft, ArrowUpRight, Flame, Trophy, Zap } from 'lucide-react';
import { BRAND } from '@/config/brand';
import { productById } from '@/data/catalog';
import { useLang } from '@/context/LangContext';
import { challengeStatus, useStore } from '@/store/store';
import { EASE } from '@/lib/utils';
import { Mark } from '@/components/ui';

export function Hero() {
  const { t, n, money, lang, num } = useLang();
  const { s, ready, partsFor } = useStore();
  const { scrollY } = useScroll();
  const imgY = useTransform(scrollY, [0, 600], [0, 90]);
  const imgScale = useTransform(scrollY, [0, 600], [1.04, 1.14]);
  const Arrow = lang === 'ar' ? ArrowUpLeft : ArrowUpRight;
  const tank = productById('box-tank')!;
  const live = ready ? s.challenges.find((c) => c.id === 'ch-pushup' && challengeStatus(c) === 'live') : undefined;

  const words = lang === 'ar' ? ['قوّي', 'نفسك.'] : ['Fuel', 'your'];
  const words2 = lang === 'ar' ? ['وتعالى', 'أثبتها.'] : ['next', 'PR.'];

  return (
    <section className="relative isolate overflow-hidden">
      <div className="slashes absolute inset-0 -z-10 opacity-60" aria-hidden />
      <div className="absolute -top-40 start-1/2 -z-10 h-[520px] w-[520px] -translate-x-1/2 rounded-full bg-volt/15 blur-[120px]" aria-hidden />

      <div className="wrap grid items-center gap-10 pb-14 pt-8 lg:grid-cols-[1.05fr_1fr] lg:gap-6 lg:pb-24 lg:pt-14">
        <div className="relative z-10">
          <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE }} className="eyebrow mb-5">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-volt text-on-volt">
              <Zap size={13} strokeWidth={2.6} />
            </span>
            {n(BRAND.tagline)}
          </motion.p>

          <h1 className="h-display text-[clamp(3.2rem,11vw,7.4rem)] text-ink">
            <span className="block">
              {words.map((w, i) => (
                <motion.span key={w} className="me-[0.22em] inline-block" initial={{ opacity: 0, y: 40, rotate: 2 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ delay: 0.1 + i * 0.08, duration: 0.8, ease: EASE }}>
                  {w}
                </motion.span>
              ))}
            </span>
            <span className="block">
              {words2.map((w, i) => (
                <motion.span
                  key={w}
                  className={i === 1 ? 'glow-volt me-[0.22em] inline-block text-volt' : 'text-outline me-[0.22em] inline-block'}
                  initial={{ opacity: 0, y: 40, rotate: 2 }}
                  animate={{ opacity: 1, y: 0, rotate: 0 }}
                  transition={{ delay: 0.26 + i * 0.08, duration: 0.8, ease: EASE }}
                >
                  {w}
                </motion.span>
              ))}
            </span>
          </h1>

          <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45, duration: 0.7, ease: EASE }} className="mt-6 max-w-[34rem] text-[1.05rem] leading-relaxed text-muted">
            {t(
              'كرياتين وبروتين وبوكسات أصلية، بتوصل لحد باب البيت في كل المحافظات. ومعاها تحديات بجوايز حقيقية، ومجتمع بيشجعك تكمّل.',
              'Original creatine, protein and boxes delivered to your door anywhere in Egypt, plus challenges with real prizes and a community that keeps you going.',
            )}
          </motion.p>

          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.55, duration: 0.7, ease: EASE }} className="mt-8 flex flex-wrap gap-3">
            <Link href="/shop" className="btn-volt px-7 py-3.5 text-[1rem]">
              {t('تسوق دلوقتي', 'Shop now')} <Arrow size={18} strokeWidth={2.5} />
            </Link>
            <Link href="/challenges" className="btn-ghost px-6 py-3.5 text-[1rem]">
              <Trophy size={17} /> {n(BRAND.challengeCall)}
            </Link>
          </motion.div>

          <motion.dl initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.75, duration: 0.8 }} className="mt-10 grid max-w-md grid-cols-3 divide-x divide-line border-y border-line rtl:divide-x-reverse">
            {[
              { k: BRAND.stats.followers, v: t('متابع على تيك توك', 'TikTok followers') },
              { k: BRAND.stats.likes, v: t('لايك', 'Likes') },
              { k: BRAND.stats.boxes, v: t('بوكس اتسلم', 'Boxes delivered') },
            ].map((x) => (
              <div key={x.v} className="px-3 py-4 first:ps-0">
                <dt className="num text-[1.7rem] leading-none text-ink" dir="ltr">
                  {x.k}
                </dt>
                <dd className="mt-1.5 text-caption text-muted">{x.v}</dd>
              </div>
            ))}
          </motion.dl>
        </div>

        <div className="relative mx-auto w-full max-w-[560px]">
          <motion.div initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1, ease: EASE }} className="relative aspect-[4/5] overflow-hidden rounded-[2rem] border border-line bg-raised">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <motion.img src="/images/hero/hero.jpg" alt="" style={{ y: imgY, scale: imgScale }} className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-canvas via-canvas/10 to-transparent" />
            <Mark className="absolute -bottom-8 -end-6 h-56 w-56 text-volt/15" />
            <div className="absolute inset-x-5 bottom-5">
              <p className="h-display text-[clamp(1.7rem,4vw,2.4rem)] text-ink">{n(BRAND.slogan)}</p>
            </div>
          </motion.div>

          {/* floating product card */}
          <motion.div initial={{ opacity: 0, x: lang === 'ar' ? 30 : -30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.7, duration: 0.8, ease: EASE }} className="absolute -start-3 top-10 w-[210px] sm:-start-10">
            <Link href={`/product/${tank.id}`} className="group block animate-float rounded-3xl border border-line-strong bg-surface/90 p-3 shadow-float backdrop-blur-md">
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={tank.img} alt="" className="h-14 w-14 rounded-2xl bg-raised object-cover" />
                <div className="min-w-0">
                  <p className="truncate text-small font-bold text-ink">{n(tank.name)}</p>
                  <p className="text-caption text-muted line-through">{money(tank.sizes[0].compare!)}</p>
                  <p className="text-small font-extrabold text-volt">{money(tank.sizes[0].price)}</p>
                </div>
              </div>
            </Link>
          </motion.div>

          {/* live challenge chip */}
          {live && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.95, duration: 0.8, ease: EASE }} className="absolute bottom-20 start-3 max-w-[calc(100%-1.5rem)] sm:bottom-24 sm:start-auto sm:-end-8">
              <Link href={`/challenges/${live.id}`} className="flex items-center gap-3 rounded-full border border-volt/40 bg-canvas/90 py-2 pe-4 ps-2 shadow-volt backdrop-blur-md">
                <span className="relative flex h-9 w-9 items-center justify-center rounded-full bg-volt text-on-volt">
                  <Flame size={17} />
                  <span className="absolute -end-0.5 -top-0.5 h-3 w-3 animate-pulse rounded-full bg-red ring-2 ring-canvas" />
                </span>
                <span>
                  <span className="block text-caption font-bold text-volt">{t('لايف الآن', 'LIVE NOW')}</span>
                  <span className="block text-small font-bold text-ink">
                    {n(live.title)} · {num(partsFor(live.id).length)} {t('مشارك', 'in')}
                  </span>
                </span>
              </Link>
            </motion.div>
          )}
        </div>
      </div>
    </section>
  );
}

export function Ticker() {
  const { t, dir } = useLang();
  const items = [t('كرياتين', 'CREATINE'), t('واي بروتين', 'WHEY'), t('بري وورك أوت', 'PRE-WORKOUT'), t('بوكسات فورمتك', 'FORMETAK BOXES'), t('تحديات بجوايز', 'CHALLENGES'), t('توصيل لكل مصر', 'NATIONWIDE DELIVERY'), t('أصلي ١٠٠٪', '100% ORIGINAL')];
  const row = [...items, ...items];
  return (
    <div className="overflow-hidden py-3">
    <div className="relative -rotate-1 overflow-hidden border-y border-volt/40 bg-volt py-3 text-on-volt" aria-hidden>
      <div className={dir === 'rtl' ? 'flex w-max animate-marquee-rtl gap-8' : 'flex w-max animate-marquee gap-8'}>
        {[...row, ...row].map((x, i) => (
          <span key={i} className="h-display flex items-center gap-8 whitespace-nowrap text-[1.35rem]">
            {x} <Zap size={18} className="fill-current" />
          </span>
        ))}
      </div>
    </div>
    </div>
  );
}
