'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpLeft, ArrowUpRight, Flame, Heart, ShieldCheck, Ticket, Truck, Users } from 'lucide-react';
import { BRAND } from '@/config/brand';
import { useLang } from '@/context/LangContext';
import { challengeStatus, leaderboard, scoreOf, useStore } from '@/store/store';
import { cn, EASE, fromISO } from '@/lib/utils';
import { Avatar, BrandAvatar, CountUp, Skeleton } from '@/components/ui';
import { SectionHead } from '@/components/site/Section';

function Tile({ className, children, delay = 0, href }: { className?: string; children: React.ReactNode; delay?: number; href?: string }) {
  const inner = (
    <motion.div
      initial={{ opacity: 0, y: 26, scale: 0.98 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.75, ease: EASE, delay }}
      className={cn('group relative h-full overflow-hidden rounded-[1.75rem] border border-line bg-surface', className)}
    >
      {children}
    </motion.div>
  );
  return href ? (
    <Link href={href} className="block h-full">
      {inner}
    </Link>
  ) : (
    inner
  );
}

function Countdown({ endISO }: { endISO: string }) {
  const { t } = useLang();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const end = fromISO(endISO).getTime() + 22 * 3600 * 1000; // live draw at 10pm on the last day
  const left = Math.max(0, end - (now ?? end));
  const parts = [
    { v: Math.floor(left / 86400000), l: t('يوم', 'days') },
    { v: Math.floor((left / 3600000) % 24), l: t('ساعة', 'hrs') },
    { v: Math.floor((left / 60000) % 60), l: t('دقيقة', 'min') },
    { v: Math.floor((left / 1000) % 60), l: t('ثانية', 'sec') },
  ];
  return (
    <div className="grid grid-cols-4 gap-2" dir="ltr">
      {parts.map((x, i) => (
        <div key={i} className="rounded-2xl bg-black/40 px-1 py-3 text-center backdrop-blur">
          <AnimatePresence mode="popLayout">
            <motion.span key={x.v} initial={{ y: -14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 14, opacity: 0 }} transition={{ duration: 0.3 }} className="num block text-[clamp(1.6rem,3.2vw,2.4rem)] leading-none text-white">
              {now == null ? '--' : String(x.v).padStart(2, '0')}
            </motion.span>
          </AnimatePresence>
          <span className="mt-1 block text-[0.65rem] font-bold text-white/60">{x.l}</span>
        </div>
      ))}
    </div>
  );
}

export function Bento() {
  const { t, n, num, lang } = useLang();
  const { s, ready, memberById, partsFor } = useStore();
  const Arrow = lang === 'ar' ? ArrowUpLeft : ArrowUpRight;
  const thirty = ready ? s.challenges.find((c) => c.id === 'ch-30') : undefined;
  const draw = ready ? s.challenges.find((c) => c.kind === 'draw' && challengeStatus(c) === 'live') : undefined;
  const board = thirty ? leaderboard(thirty, s.parts).slice(0, 5) : [];
  const posts = ready ? s.posts.filter((p) => !p.hidden && p.mid !== 'brand').slice(0, 5) : [];
  const [pi, setPi] = useState(0);
  useEffect(() => {
    if (!posts.length) return;
    const id = setInterval(() => setPi((x) => (x + 1) % posts.length), 4200);
    return () => clearInterval(id);
  }, [posts.length]);
  const post = posts[pi];
  const pm = post ? memberById(post.mid) : undefined;

  return (
    <section className="wrap pt-24">
      <SectionHead eyebrow={t('أكتر من متجر', 'More than a store')} title={n(BRAND.challengeCall)} sub={t('تحديات بجوايز، سحب على آيفون، ومجتمع بيشجعك تكمّل. كل ده في مكان واحد.', 'Challenges with prizes, an iPhone draw and a community that keeps you going, all in one place.')} />
      <div className="grid grid-cols-1 gap-3 md:grid-cols-6 md:auto-rows-[minmax(190px,auto)]">
        {/* live challenge */}
        <div className="md:col-span-4 md:row-span-2">
          <Tile href="/challenges/ch-30" className="min-h-[440px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/challenges/30day.jpg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-45 transition-transform duration-[1.4s] group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/70 to-surface/10" />
            <div className="relative flex h-full flex-col justify-between gap-6 p-6 sm:p-8">
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 rounded-full bg-red px-3 py-1 text-caption font-extrabold text-white">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-white" /> {t('لايف', 'LIVE')}
                </span>
                <span className="flex items-center gap-1.5 text-small font-bold text-ink">
                  <Users size={15} /> {thirty ? num(partsFor(thirty.id).length) : '—'}
                </span>
              </div>
              <div className="grid items-end gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                <div>
                  <h3 className="h-display text-[clamp(2.2rem,5vw,3.8rem)] text-ink">{thirty ? n(thirty.title) : ''}</h3>
                  <p className="mt-2 max-w-sm text-small text-muted">{thirty ? n(thirty.sub) : ''}</p>
                  <span className="btn-volt mt-5">
                    <Flame size={16} /> {t('اشترك ببلاش', 'Join free')} <Arrow size={15} />
                  </span>
                </div>
                <ol className="space-y-1.5 rounded-2xl border border-white/10 bg-black/40 p-2.5 backdrop-blur-md">
                  {ready
                    ? board.map((p, i) => {
                        const m = memberById(p.mid);
                        return (
                          <li key={p.id} className={cn('flex items-center gap-3 rounded-xl px-2.5 py-2', i === 0 && 'bg-volt text-on-volt')}>
                            <span className="num w-4 text-center">{i + 1}</span>
                            <Avatar m={m} size={26} />
                            <span className="min-w-0 flex-1 truncate text-small font-bold">{m?.name}</span>
                            <span className="num" dir="ltr">
                              {thirty ? scoreOf(thirty, p) : 0}
                              <span className="ms-1 font-sans text-[0.65rem] font-bold opacity-70">{t('يوم', 'd')}</span>
                            </span>
                          </li>
                        );
                      })
                    : [0, 1, 2, 3, 4].map((k) => <Skeleton key={k} className="h-9" />)}
                </ol>
              </div>
            </div>
          </Tile>
        </div>

        {/* iPhone draw countdown */}
        <div className="md:col-span-2 md:row-span-2">
          <Tile href={draw ? `/challenges/${draw.id}` : '/challenges'} className="min-h-[440px]" delay={0.08}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/challenges/draw.jpg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-50" />
            <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-black/50 to-black/90" />
            <div className="relative flex h-full flex-col justify-between gap-6 p-6">
              <span className="flex w-fit items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-caption font-bold text-white backdrop-blur">
                <Ticket size={13} /> {t('لعملاء فورمتك', 'For customers')}
              </span>
              <div>
                <h3 className="h-display text-[clamp(2rem,4vw,3rem)] text-white">{draw ? n(draw.title) : t('السحب الجاي', 'Next draw')}</h3>
                <p className="mt-1 text-small text-white/70">{t('كل أوردر = فرصة. فوق ٢٠٠٠ ج.م = فرصتين.', 'Every order = 1 entry. Over EGP 2,000 = 2.')}</p>
                <div className="mt-5">{draw ? <Countdown endISO={draw.end} /> : <Skeleton className="h-20" />}</div>
                <span className="mt-5 flex items-center gap-1 text-small font-bold text-volt">
                  {t('اطلب وادخل السحب', 'Order to enter')} <Arrow size={15} />
                </span>
              </div>
            </div>
          </Tile>
        </div>

        {/* verify */}
        <div className="md:col-span-2">
          <Tile href="/verify" className="border-volt bg-volt text-on-volt" delay={0.04}>
            <ShieldCheck className="absolute -bottom-8 -end-6 h-40 w-40 opacity-10 transition-transform duration-700 group-hover:rotate-12" />
            <div className="relative flex h-full flex-col justify-between gap-4 p-6">
              <ShieldCheck size={26} />
              <div>
                <h3 className="h-display text-[1.9rem]">{t('علبتك أصلية؟', 'Is your tub genuine?')}</h3>
                <p className="mt-1 text-small font-semibold opacity-75">{t('ادخل الكود واعرف في ثانية، وخد ٥٠ نقطة.', 'Enter the code for an instant check, plus 50 points.')}</p>
              </div>
            </div>
          </Tile>
        </div>

        {/* community */}
        <div className="md:col-span-2">
          <Tile href="/community" delay={0.08}>
            <div className="flex h-full flex-col justify-between gap-4 p-6">
              <p className="eyebrow">{t('من المجتمع', 'From the community')}</p>
              <AnimatePresence mode="wait">
                {post ? (
                  <motion.div key={post.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.45, ease: EASE }}>
                    <p className="line-clamp-3 text-body text-ink">“{n(post.text)}”</p>
                    <div className="mt-4 flex items-center gap-2.5">
                      {pm ? <Avatar m={pm} size={30} /> : <BrandAvatar size={30} />}
                      <span className="min-w-0 flex-1 truncate text-small font-bold">{pm?.name}</span>
                      <span className="flex items-center gap-1 text-caption text-muted">
                        <Heart size={13} className="fill-red text-red" /> {post.likes}
                      </span>
                    </div>
                  </motion.div>
                ) : (
                  <Skeleton className="h-24" />
                )}
              </AnimatePresence>
            </div>
          </Tile>
        </div>

        {/* numbers */}
        <div className="md:col-span-2">
          <Tile delay={0.12}>
            <div className="grid h-full grid-cols-2 gap-px bg-line">
              {[
                { v: 27, s: '', l: t('محافظة بنوصلها', 'Governorates'), Icon: Truck },
                { v: 1200, s: '+', l: t('بوكس اتسلم', 'Boxes delivered'), Icon: Ticket },
                { v: 72, s: 'K', l: t('لايك على تيك توك', 'TikTok likes'), Icon: Heart },
                { v: 49, s: '', l: t('تقييم العملاء', 'Customer rating'), Icon: ShieldCheck, f: (x: number) => (x / 10).toFixed(1) },
              ].map((x) => (
                <div key={x.l} className="flex flex-col justify-between gap-2 bg-surface p-4">
                  <x.Icon size={16} className="text-volt" />
                  <div>
                    <p className="num text-[1.8rem] leading-none text-ink" dir="ltr">
                      <CountUp value={x.v} format={x.f} />
                      {x.s}
                    </p>
                    <p className="mt-1 text-[0.7rem] text-muted">{x.l}</p>
                  </div>
                </div>
              ))}
            </div>
          </Tile>
        </div>
      </div>
    </section>
  );
}
