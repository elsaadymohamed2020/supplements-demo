'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Medal, ShieldCheck, Trophy, Users } from 'lucide-react';
import { BRAND } from '@/config/brand';
import { useLang } from '@/context/LangContext';
import { challengeStatus, useStore } from '@/store/store';
import { cn, EASE } from '@/lib/utils';
import { Skeleton } from '@/components/ui';
import { ChallengeCard } from '@/components/home/Sections';

export default function ChallengesPage() {
  const { t, n, num } = useLang();
  const { s, ready } = useStore();
  const [f, setF] = useState<'all' | 'live' | 'upcoming' | 'ended'>('all');
  const list = ready ? s.challenges.filter((c) => !c.hidden && (f === 'all' || challengeStatus(c) === f)) : [];
  const players = ready ? new Set(s.parts.map((p) => p.mid)).size : 0;
  const prizes = ready ? s.challenges.reduce((nn, c) => nn + c.rewards.length, 0) : 0;

  return (
    <div className="pb-10">
      <section className="relative overflow-hidden border-b border-line">
        {/* athlete photo on the end side, faded into the page toward the headline */}
        <motion.div initial={{ opacity: 0, scale: 1.06 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.4, ease: EASE }} className="absolute inset-y-0 end-0 w-full lg:w-[60%]" aria-hidden>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/challenges/hero.jpg" alt="" className="h-full w-full object-cover object-[50%_20%] opacity-35 contrast-125 grayscale lg:opacity-75" />
          <div className="absolute inset-0 bg-volt/15 mix-blend-color" />
          <div className="absolute inset-0 bg-gradient-to-l from-transparent via-canvas/50 to-canvas rtl:bg-gradient-to-r" />
          <div className="absolute inset-0 bg-gradient-to-t from-canvas via-transparent to-canvas/50" />
        </motion.div>
        <div className="slashes absolute inset-0 opacity-50" aria-hidden />
        <div className="absolute -top-32 end-0 h-80 w-80 rounded-full bg-volt/20 blur-[100px]" aria-hidden />
        <div className="wrap relative py-14 lg:py-20">
          <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="eyebrow mb-4">
            <Trophy size={14} /> {t('تحديات فورمتك', 'Formetak challenges')}
          </motion.p>
          <motion.h1 initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: EASE }} className="h-display max-w-4xl text-[clamp(3rem,10vw,6.5rem)] text-ink">
            {n(BRAND.challengeCall)}
            <span className="text-volt">.</span>
          </motion.h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="mt-4 max-w-xl text-body text-muted">
            {t('التزم، سجّل، واطلع في الترتيب. التحديات مبنية على الالتزام والأداء الآمن، مش على شكل الجسم.', 'Commit, check in and climb the board. Challenges reward consistency and safe performance, never body shape.')}
          </motion.p>
          <div className="mt-8 grid max-w-xl grid-cols-3 gap-3">
            {[
              { Icon: Users, k: num(players), v: t('لاعب', 'Players') },
              { Icon: Medal, k: num(prizes), v: t('جايزة', 'Prizes') },
              { Icon: ShieldCheck, k: '100%', v: t('مراجعة يدوية', 'Reviewed') },
            ].map(({ Icon, k, v }) => (
              <div key={v} className="rounded-2xl border border-line bg-surface/80 p-4 backdrop-blur">
                <Icon size={18} className="text-volt" />
                <p className="num mt-2 text-[1.8rem] leading-none" dir="ltr">
                  {ready ? k : '—'}
                </p>
                <p className="mt-1 text-caption text-muted">{v}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="wrap pt-10">
        <div className="no-scrollbar mb-6 flex gap-2 overflow-x-auto">
          {[
            { k: 'all' as const, l: t('الكل', 'All') },
            { k: 'live' as const, l: t('شغالة', 'Live') },
            { k: 'upcoming' as const, l: t('قريب', 'Upcoming') },
            { k: 'ended' as const, l: t('خلصت', 'Ended') },
          ].map((x) => (
            <button key={x.k} type="button" onClick={() => setF(x.k)} className={cn('chip', f === x.k && 'chip-on')}>
              {x.l}
            </button>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ready ? list.map((c, i) => <ChallengeCard key={c.id} c={c} i={i} />) : [0, 1, 2].map((i) => <Skeleton key={i} className="h-[380px]" />)}
        </div>
      </div>
    </div>
  );
}
