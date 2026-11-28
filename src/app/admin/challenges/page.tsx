'use client';

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, CalendarDays, Check, Crown, Eye, EyeOff, Hourglass, Lock, Medal, Play, Plus, Shuffle, Sparkles, Trophy, Users, Video, X } from 'lucide-react';
import type { L } from '@/config/brand';
import { useLang } from '@/context/LangContext';
import { CH_KIND, CH_STATUS, SUB_STATUS } from '@/lib/labels';
import { addDays, cn, daysBetween, EASE, todayISO } from '@/lib/utils';
import { challengeStatus, leaderboard, scoreOf, teamTotals, useStore } from '@/store/store';
import type { Challenge, ChallengeKind, SubStatus } from '@/store/types';
import { Avatar, Empty, Modal, Pill, Segmented, Switch, useToast } from '@/components/ui';
import { Meter } from '@/components/admin/charts';
import { ago, memberName } from '@/components/admin/format';
import { CountTabs, fadeUp, Ltr, PageHead, PageSkeleton, Panel, Stat, Thumb } from '@/components/admin/kit';

const l = (ar: string, en: string): L => ({ ar, en });
const unitOf = (c: Challenge): L => (c.kind === 'streak' ? l('يوم', 'days') : c.kind === 'team' ? l('تسجيل', 'check-ins') : c.unit ?? l('نقطة', 'pts'));
const MEDAL = ['rgb(var(--volt))', 'rgb(var(--silver))', '#c98b5a'];

export default function ChallengesPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Challenges />
    </Suspense>
  );
}

function Challenges() {
  const sp = useSearchParams();
  const cid = sp.get('c');
  const { ready, s } = useStore();
  if (!ready) return <PageSkeleton />;
  const c = cid ? s.challenges.find((x) => x.id === cid) : undefined;
  return c ? <Detail key={c.id} c={c} /> : <List />;
}

/* ============================== list ============================== */
function List() {
  const { s, partsFor, updateChallenge } = useStore();
  const { t, n, num, date, dir } = useLang();
  const toast = useToast();
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const today = todayISO();
  const pendingAll = s.subs.filter((x) => x.status === 'pending').length;
  const order = { live: 0, upcoming: 1, ended: 2 } as const;
  const list = [...s.challenges].sort((a, b) => order[challengeStatus(a, today)] - order[challengeStatus(b, today)]);

  return (
    <>
      <PageHead
        eyebrow={
          <>
            <Trophy size={13} /> {t('المجتمع', 'Community')}
          </>
        }
        title={t('التحديات', 'Challenges')}
        sub={t('تعالى وأثبت نفسك: إدارة التحديات والترتيب والجوايز', 'Run challenges, leaderboards and prizes')}
        actions={
          <button type="button" onClick={() => setAdding(true)} className="btn-volt h-11 py-0">
            <Plus size={16} strokeWidth={2.6} /> {t('تحدي جديد', 'New challenge')}
          </button>
        }
      />

      <motion.div {...fadeUp(1)} className="mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Stat label={t('شغال دلوقتي', 'Live now')} value={num(s.challenges.filter((c) => challengeStatus(c, today) === 'live').length)} Icon={Sparkles} tone="volt" />
        <Stat label={t('قريب', 'Upcoming')} value={num(s.challenges.filter((c) => challengeStatus(c, today) === 'upcoming').length)} Icon={CalendarDays} tone="info" />
        <Stat label={t('مشاركات', 'Entries')} value={num(s.parts.length)} Icon={Users} />
        <Stat label={t('مستني مراجعة', 'To review')} value={num(pendingAll)} Icon={Video} tone="warn" />
      </motion.div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
        {list.map((c, i) => {
          const st = challengeStatus(c, today);
          const parts = partsFor(c.id);
          const pending = s.subs.filter((x) => x.cid === c.id && x.status === 'pending').length;
          const total = Math.max(1, daysBetween(c.start, c.end));
          const done = Math.min(total, Math.max(0, daysBetween(c.start, today)));
          return (
            <motion.article key={c.id} {...fadeUp(i + 2)} layout className={cn('card group overflow-hidden', c.hidden && 'opacity-60')}>
              <Link href={`/admin/challenges?c=${c.id}`} className="relative block h-40 overflow-hidden">
                <Thumb src={c.cover} className="absolute inset-0 h-full w-full transition-transform duration-700 group-hover:scale-105" rounded="rounded-none" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
                <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                  <Pill tone={CH_STATUS[st].tone} className="bg-black/50 backdrop-blur">
                    {n(CH_STATUS[st].label)}
                  </Pill>
                  <span className="rounded-full bg-black/50 px-2.5 py-0.5 text-[0.7rem] font-semibold text-white backdrop-blur">{n(CH_KIND[c.kind])}</span>
                </div>
                <div className="absolute inset-x-4 bottom-3">
                  <h3 className="h-display truncate text-[1.35rem] text-white">{n(c.title)}</h3>
                  <p className="truncate text-caption text-white/70">{n(c.sub)}</p>
                </div>
              </Link>
              <div className="space-y-3 p-4">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-caption text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays size={12} /> {date(c.start)} {dir === 'rtl' ? '←' : '→'} {date(c.end)}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Users size={12} /> <span className="num text-ink">{num(parts.length)}</span>
                  </span>
                  {pending > 0 && (
                    <span className="inline-flex items-center gap-1.5 text-warn">
                      <Video size={12} /> <span className="num">{num(pending)}</span> {t('مراجعة', 'to review')}
                    </span>
                  )}
                  {c.access === 'customers' && (
                    <span className="inline-flex items-center gap-1.5">
                      <Lock size={12} /> {t('للعملاء بس', 'Customers only')}
                    </span>
                  )}
                </div>
                <Meter value={st === 'upcoming' ? 0 : done} max={total} color={st === 'ended' ? 'rgb(var(--subtle))' : undefined} />
                <div className="flex items-center justify-between gap-2 border-t border-line pt-3">
                  <span className="flex items-center gap-2 text-caption text-muted">
                    {c.hidden ? <EyeOff size={13} /> : <Eye size={13} className="text-volt" />}
                    {c.hidden ? t('مخفي من الموقع', 'Hidden from site') : t('ظاهر في الموقع', 'Visible on site')}
                  </span>
                  <Switch
                    on={!c.hidden}
                    label={t('ظاهر في الموقع', 'Visible on site')}
                    onChange={(v) => {
                      updateChallenge(c.id, { hidden: !v });
                      toast(v ? t('التحدي ظهر في الموقع', 'Challenge is visible') : t('التحدي اتخفى', 'Challenge hidden'));
                    }}
                  />
                </div>
              </div>
            </motion.article>
          );
        })}
      </div>

      <NewChallengeModal
        open={adding}
        onClose={() => setAdding(false)}
        onCreated={(id) => {
          setAdding(false);
          router.push(`/admin/challenges?c=${id}`);
        }}
      />
    </>
  );
}

/* ============================== detail ============================== */
type Tab = 'board' | 'subs' | 'people' | 'rewards';

function Detail({ c }: { c: Challenge }) {
  const { s, partsFor, updateChallenge, setWinners, memberById } = useStore();
  const { t, n, num, date, dir, lang } = useLang();
  const toast = useToast();
  const today = todayISO();
  const st = challengeStatus(c, today);
  const parts = partsFor(c.id);
  const subs = s.subs.filter((x) => x.cid === c.id);
  const pending = subs.filter((x) => x.status === 'pending').length;
  const board = useMemo(() => leaderboard(c, s.parts), [c, s.parts]);
  const [tab, setTab] = useState<Tab>(pending ? 'subs' : 'board');
  const [drawing, setDrawing] = useState(false);
  const Back = dir === 'rtl' ? ArrowRight : ArrowLeft;
  const total = Math.max(1, daysBetween(c.start, c.end));
  const done = Math.min(total, Math.max(0, daysBetween(c.start, today)));
  const left = Math.max(0, daysBetween(today, c.end));
  const metric = c.kind === 'draw' ? parts.reduce((a, p) => a + p.entries, 0) : c.kind === 'streak' || c.kind === 'team' ? parts.reduce((a, p) => a + p.checkins.length, 0) : subs.filter((x) => x.status === 'approved').length;
  const metricLabel = c.kind === 'draw' ? t('فرص السحب', 'Draw entries') : c.kind === 'reps' ? t('محاولات مقبولة', 'Approved attempts') : t('تسجيلات', 'Check-ins');
  const winners = (c.winners ?? []).map((id) => memberById(id)).filter(Boolean);
  const canTop3 = st === 'ended' && !c.winners?.length && c.kind !== 'draw' && board.length > 0;

  return (
    <>
      <motion.div {...fadeUp(0)}>
        <Link href="/admin/challenges" className="mb-4 inline-flex items-center gap-1.5 text-small font-semibold text-muted hover:text-ink">
          <Back size={15} /> {t('كل التحديات', 'All challenges')}
        </Link>
      </motion.div>

      {/* hero */}
      <motion.section {...fadeUp(1)} className="card relative mb-4 overflow-hidden">
        <div className="relative h-44 sm:h-52">
          <Thumb src={c.cover} className="absolute inset-0 h-full w-full" rounded="rounded-none" />
          <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/60 to-black/20" />
          <div className="slashes absolute inset-0 opacity-60" />
        </div>
        <div className="relative -mt-24 p-4 sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <Pill tone={CH_STATUS[st].tone}>{n(CH_STATUS[st].label)}</Pill>
            <span className="rounded-full bg-raised px-2.5 py-0.5 text-[0.7rem] font-semibold text-muted">{n(CH_KIND[c.kind])}</span>
            {c.access === 'customers' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-raised px-2.5 py-0.5 text-[0.7rem] font-semibold text-muted">
                <Lock size={10} /> {t('للعملاء بس', 'Customers only')}
              </span>
            )}
            {c.hidden && <Pill tone="mute">{t('مخفي', 'Hidden')}</Pill>}
          </div>
          <h1 className="h-display mt-3 text-[1.9rem] text-ink sm:text-[2.5rem]">{n(c.title)}</h1>
          <p className="mt-1.5 max-w-2xl text-small text-muted">{n(c.sub)}</p>
          <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0 flex-1 lg:max-w-md">
              <div className="mb-1.5 flex justify-between text-caption text-subtle">
                <span>
                  {date(c.start)} {dir === 'rtl' ? '←' : '→'} {date(c.end)}
                </span>
                <span>{st === 'live' ? t(`فاضل ${num(left)} يوم`, `${num(left)} days left`) : st === 'upcoming' ? t(`يبدأ بعد ${num(daysBetween(today, c.start))} يوم`, `Starts in ${num(daysBetween(today, c.start))} days`) : t('خلص', 'Finished')}</span>
              </div>
              <Meter value={st === 'upcoming' ? 0 : done} max={total} />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex h-11 items-center gap-2.5 rounded-full border border-line-strong px-4 text-small text-muted">
                {t('ظاهر في الموقع', 'Visible')}
                <Switch
                  on={!c.hidden}
                  label={t('ظاهر في الموقع', 'Visible on site')}
                  onChange={(v) => {
                    updateChallenge(c.id, { hidden: !v });
                    toast(v ? t('التحدي ظهر في الموقع', 'Challenge is visible') : t('التحدي اتخفى', 'Challenge hidden'));
                  }}
                />
              </label>
              {c.kind === 'draw' && (
                <button type="button" onClick={() => setDrawing(true)} disabled={!parts.some((p) => p.entries > 0)} className="btn-volt h-11 py-0">
                  <Shuffle size={16} /> {c.winners?.length ? t('اسحب تاني', 'Redraw') : t('اسحب الفائز', 'Draw winner')}
                </button>
              )}
              {canTop3 && (
                <button
                  type="button"
                  onClick={() => {
                    setWinners(
                      c.id,
                      board.slice(0, 3).map((p) => p.mid),
                    );
                    toast(t('أول ٣ بقوا الفايزين 🏆', 'Top 3 set as winners 🏆'));
                  }}
                  className="btn-volt h-11 py-0"
                >
                  <Crown size={16} /> {t('أول ٣ هما الفايزين', 'Set top 3 as winners')}
                </button>
              )}
            </div>
          </div>
          {winners.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl border border-volt/30 bg-volt/[0.06] p-3">
              <Crown size={16} className="text-volt" />
              <span className="text-small font-bold text-volt">{winners.length > 1 ? t('الفايزين', 'Winners') : t('الفايز', 'Winner')}</span>
              {winners.map((m, i) => (
                <span key={m!.id} className="inline-flex items-center gap-1.5 rounded-full bg-surface py-1 pe-3 ps-1 text-small text-ink">
                  <Avatar m={{ name: memberName(m, lang), hue: m!.hue }} size={22} />
                  {winners.length > 1 && <span className="num text-caption" style={{ color: MEDAL[i] }}>#{i + 1}</span>}
                  {memberName(m, lang)}
                </span>
              ))}
            </div>
          )}
        </div>
      </motion.section>

      <motion.div {...fadeUp(2)} className="mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Stat label={t('مشتركين', 'Participants')} value={num(parts.length)} Icon={Users} tone="volt" />
        <Stat label={metricLabel} value={num(metric)} Icon={Sparkles} />
        <Stat label={t('مستني مراجعة', 'To review')} value={num(pending)} Icon={Video} tone={pending ? 'warn' : undefined} />
        <Stat label={t('نقاط لكل مرة', 'Points each')} value={num(c.pointsPer)} Icon={Medal} />
      </motion.div>

      <motion.div {...fadeUp(3)} className="mb-4">
        <CountTabs<Tab>
          id="ch-tab"
          value={tab}
          onChange={setTab}
          items={[
            { k: 'board', label: t('الترتيب', 'Leaderboard') },
            { k: 'subs', label: t('التسليمات', 'Submissions'), count: pending || undefined },
            { k: 'people', label: t('المشتركين', 'Participants'), count: parts.length },
            { k: 'rewards', label: t('الجوايز', 'Rewards') },
          ]}
        />
      </motion.div>

      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25, ease: EASE }}>
          {tab === 'board' && <Board c={c} />}
          {tab === 'subs' && <Subs c={c} />}
          {tab === 'people' && <People c={c} />}
          {tab === 'rewards' && <Rewards c={c} />}
        </motion.div>
      </AnimatePresence>

      {c.kind === 'draw' && <DrawModal c={c} open={drawing} onClose={() => setDrawing(false)} />}
    </>
  );
}

/* ---------- leaderboard ---------- */
function Board({ c }: { c: Challenge }) {
  const { s, memberById } = useStore();
  const { t, n, num, lang } = useLang();
  const [limit, setLimit] = useState(20);
  const rows = leaderboard(c, s.parts);
  const teams = c.kind === 'team' ? teamTotals(c, s.parts).sort((a, b) => b.score - a.score || b.members - a.members) : [];
  const teamMax = Math.max(...teams.map((x) => Math.max(x.score, x.members)), 1);
  const unit = n(unitOf(c));

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
      {c.kind === 'team' && (
        <Panel title={t('ترتيب الفرق', 'Team standings')} sub={t('تسجيلات كل فريق', 'Check-ins per team')}>
          <ul className="space-y-3.5">
            {teams.map((tm, i) => (
              <li key={tm.i}>
                <div className="mb-1.5 flex items-center justify-between gap-2 text-small">
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="num w-4 text-center" style={{ color: MEDAL[i] ?? 'rgb(var(--subtle))' }}>
                      {i + 1}
                    </span>
                    <span className="truncate text-ink">{n(tm.name)}</span>
                  </span>
                  <span className="shrink-0 text-caption text-subtle">
                    <span className="num text-ink">{num(tm.score)}</span> · {t(`${num(tm.members)} لاعب`, `${num(tm.members)} players`)}
                  </span>
                </div>
                <Meter value={Math.max(tm.score, tm.members * 0.4)} max={teamMax} color={i === 0 ? undefined : 'rgb(var(--volt) / 0.45)'} />
              </li>
            ))}
          </ul>
        </Panel>
      )}
      <Panel className={c.kind === 'team' ? 'xl:col-span-2' : 'xl:col-span-3'} title={t('الترتيب', 'Leaderboard')} sub={t(`${num(rows.length)} في الترتيب`, `${num(rows.length)} ranked`)}>
        {rows.length ? (
          <>
            <ol className="space-y-1.5">
              {rows.slice(0, limit).map((p, i) => {
                const m = memberById(p.mid);
                const win = c.winners?.includes(p.mid);
                const score = scoreOf(c, p);
                return (
                  <motion.li
                    key={p.id}
                    {...fadeUp(i)}
                    className={cn('flex items-center gap-3 rounded-2xl border px-3 py-2.5', i < 3 ? 'border-line-strong bg-inset' : 'border-transparent', win && 'border-volt/40 bg-volt/[0.05]')}
                  >
                    <span
                      className={cn('num flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-small', i < 3 ? 'text-on-volt' : 'bg-raised text-muted')}
                      style={i < 3 ? { background: MEDAL[i] } : undefined}
                    >
                      {i + 1}
                    </span>
                    <Avatar m={m ? { name: memberName(m, lang), hue: m.hue } : null} size={34} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-small font-semibold text-ink">{memberName(m, lang)}</span>
                        {win && <Crown size={13} className="shrink-0 text-volt" />}
                      </div>
                      <div className="truncate text-caption text-subtle">
                        {c.kind === 'team' && p.team != null && c.teams?.[p.team] ? n(c.teams[p.team]) : m?.gym ?? ''}
                      </div>
                    </div>
                    <div className="shrink-0 text-end">
                      <span className="num text-[1.15rem] text-ink">{num(score)}</span> <span className="text-caption text-subtle">{unit}</span>
                      {c.kind === 'streak' && c.target && <Meter className="mt-1 w-20" value={score} max={c.target} />}
                    </div>
                  </motion.li>
                );
              })}
            </ol>
            {rows.length > limit && (
              <div className="mt-4 text-center">
                <button type="button" onClick={() => setLimit((v) => v + 20)} className="btn-ghost h-10 py-0 text-[0.82rem]">
                  {t('اعرض أكتر', 'Show more')}
                </button>
              </div>
            )}
          </>
        ) : (
          <Empty icon={<Trophy size={20} />} title={t('الترتيب لسه فاضي', 'No one ranked yet')} sub={t('أول ما حد يسجل أو يتقبل له فيديو هيظهر هنا.', 'Entries appear here once people check in or get approved.')} />
        )}
      </Panel>
    </div>
  );
}

/* ---------- submissions review ---------- */
function VideoThumb({ hue, media }: { hue: number; media: 'video' | 'photo' }) {
  return (
    <div className="relative aspect-video overflow-hidden rounded-xl" style={{ background: `linear-gradient(135deg, hsl(${hue} 45% 22%), hsl(${(hue + 60) % 360} 30% 10%))` }}>
      <div className="slashes absolute inset-0" />
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-black/45 text-white ring-1 ring-white/20 backdrop-blur">
          <Play size={17} className="ms-0.5 fill-current" />
        </span>
      </div>
      <span className="num absolute bottom-2 end-2 rounded-md bg-black/60 px-1.5 text-[0.66rem] text-white" dir="ltr">
        {media === 'video' ? '02:00' : 'IMG'}
      </span>
      <span className="absolute start-2 top-2 inline-flex items-center gap-1 rounded-md bg-black/50 px-1.5 py-0.5 text-[0.62rem] font-bold text-white">
        <Video size={10} /> {media === 'video' ? 'VIDEO' : 'PHOTO'}
      </span>
    </div>
  );
}

function Subs({ c }: { c: Challenge }) {
  const { s, reviewSub, memberById } = useStore();
  const { t, n, num, lang } = useLang();
  const toast = useToast();
  const all = s.subs.filter((x) => x.cid === c.id);
  const [f, setF] = useState<SubStatus>(all.some((x) => x.status === 'pending') ? 'pending' : 'approved');
  const list = all.filter((x) => x.status === f).sort((a, b) => (f === 'pending' ? a.at.localeCompare(b.at) : b.value - a.value));
  const unit = n(unitOf(c));

  if (!all.length)
    return <Empty icon={<Video size={20} />} title={t('مفيش تسليمات', 'No submissions')} sub={c.kind === 'reps' ? t('لما حد يبعت فيديو هيظهر هنا للمراجعة.', 'Videos sent from the site land here for review.') : t('التحدي ده مش محتاج فيديوهات.', 'This challenge doesn’t use video submissions.')} />;

  return (
    <>
      <div className="mb-4">
        <CountTabs<SubStatus> id="subs" value={f} onChange={setF} items={(['pending', 'approved', 'rejected'] as SubStatus[]).map((k) => ({ k, label: n(SUB_STATUS[k].label), count: all.filter((x) => x.status === k).length }))} />
      </div>
      {list.length ? (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence initial={false}>
            {list.map((x) => {
              const m = memberById(x.mid);
              return (
                <motion.li key={x.id} layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ duration: 0.3, ease: EASE }} className="card min-w-0 p-3">
                  <VideoThumb hue={m?.hue ?? 80} media={x.media} />
                  <div className="mt-3 flex items-center gap-2.5">
                    <Avatar m={m ? { name: memberName(m, lang), hue: m.hue } : null} size={32} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-small font-semibold text-ink">{memberName(m, lang)}</div>
                      <div className="text-caption text-subtle">{ago(x.at, t)}</div>
                    </div>
                    <div className="shrink-0 text-end">
                      <span className="num text-[1.5rem] leading-none text-volt">{num(x.value)}</span>
                      <div className="text-[0.66rem] text-subtle">{unit}</div>
                    </div>
                  </div>
                  {x.note && <p className="mt-2.5 rounded-xl bg-inset px-3 py-2 text-caption text-muted">“{x.note}”</p>}
                  {x.status === 'pending' ? (
                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          reviewSub(x.id, true);
                          toast(t(`اتقبل · +${c.pointsPer} نقطة`, `Approved · +${c.pointsPer} pts`));
                        }}
                        className="btn-volt h-10 flex-1 py-0 text-[0.82rem]"
                      >
                        <Check size={15} strokeWidth={2.6} /> {t('قبول', 'Approve')}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          reviewSub(x.id, false);
                          toast(t('اترفض', 'Rejected'));
                        }}
                        className="btn h-10 border border-red/30 px-4 py-0 text-[0.82rem] text-red hover:bg-red/10"
                      >
                        <X size={15} /> {t('رفض', 'Reject')}
                      </button>
                    </div>
                  ) : (
                    <div className="mt-3">
                      <Pill tone={SUB_STATUS[x.status].tone}>{n(SUB_STATUS[x.status].label)}</Pill>
                    </div>
                  )}
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      ) : (
        <Empty icon={<Check size={20} />} title={f === 'pending' ? t('راجعت كل حاجة 👏', 'All reviewed 👏') : t('مفيش حاجة هنا', 'Nothing here')} />
      )}
    </>
  );
}

/* ---------- participants ---------- */
function People({ c }: { c: Challenge }) {
  const { partsFor, memberById } = useStore();
  const { t, n, num, date, lang } = useLang();
  const [limit, setLimit] = useState(30);
  const rows = [...partsFor(c.id)].sort((a, b) => b.joinedAt.localeCompare(a.joinedAt));
  if (!rows.length) return <Empty icon={<Users size={20} />} title={t('لسه محدش اشترك', 'No participants yet')} />;
  return (
    <Panel>
      <div className="slim-scroll -mx-4 overflow-x-auto px-4 sm:-mx-5 sm:px-5">
        <table className="w-full min-w-[560px] text-small">
          <thead>
            <tr className="border-b border-line text-caption text-subtle">
              <th className="py-2.5 text-start font-semibold">{t('العضو', 'Member')}</th>
              <th className="px-3 py-2.5 text-start font-semibold">{t('اشترك', 'Joined')}</th>
              {c.kind === 'team' && <th className="px-3 py-2.5 text-start font-semibold">{t('الفريق', 'Team')}</th>}
              <th className="px-3 py-2.5 text-start font-semibold">{c.kind === 'draw' ? t('الفرص', 'Entries') : t('النتيجة', 'Score')}</th>
              <th className="py-2.5 text-start font-semibold">{t('نقاط', 'Points')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.slice(0, limit).map((p) => {
              const m = memberById(p.mid);
              return (
                <tr key={p.id}>
                  <td className="py-2.5">
                    <Link href={`/admin/customers?m=${p.mid}`} className="flex items-center gap-2.5 hover:text-volt">
                      <Avatar m={m ? { name: memberName(m, lang), hue: m.hue } : null} size={28} />
                      <span className="max-w-[180px] truncate font-semibold text-ink">{memberName(m, lang)}</span>
                    </Link>
                  </td>
                  <td className="px-3 py-2.5 text-muted">{date(p.joinedAt)}</td>
                  {c.kind === 'team' && <td className="px-3 py-2.5 text-muted">{p.team != null && c.teams?.[p.team] ? n(c.teams[p.team]) : '—'}</td>}
                  <td className="num px-3 py-2.5 text-ink">{num(scoreOf(c, p))}</td>
                  <td className="num py-2.5 text-volt">{num(p.points)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {rows.length > limit && (
        <div className="mt-4 text-center">
          <button type="button" onClick={() => setLimit((v) => v + 30)} className="btn-ghost h-10 py-0 text-[0.82rem]">
            {t('اعرض أكتر', 'Show more')}
          </button>
        </div>
      )}
    </Panel>
  );
}

/* ---------- rewards ---------- */
function Rewards({ c }: { c: Challenge }) {
  const { memberById } = useStore();
  const { t, n, lang } = useLang();
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Panel title={t('الجوايز', 'Prizes')}>
        <ul className="space-y-2">
          {c.rewards.map((r, i) => {
            const w = c.winners?.[i] ? memberById(c.winners[i]) : undefined;
            return (
              <li key={i} className="flex items-center gap-3 rounded-2xl border border-line bg-inset p-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-on-volt" style={{ background: MEDAL[i] ?? 'rgb(var(--raised))' }}>
                  {i === 0 ? <Trophy size={17} /> : <Medal size={17} className={i > 2 ? 'text-muted' : ''} />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-caption text-subtle">{n(r.place)}</div>
                  <div className="truncate text-small font-bold text-ink">{n(r.prize)}</div>
                </div>
                {w && (
                  <span className="inline-flex shrink-0 items-center gap-1.5 text-caption text-volt">
                    <Crown size={12} /> {memberName(w, lang)}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </Panel>
      <Panel title={t('القواعد', 'Rules')}>
        {c.rules.length ? (
          <ul className="space-y-2">
            {c.rules.map((r, i) => (
              <li key={i} className="flex gap-2.5 text-small text-muted">
                <span className="num mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-raised text-[0.66rem] text-ink">{i + 1}</span>
                {n(r)}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-small text-muted">{n(c.desc)}</p>
        )}
        {c.habits && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {c.habits.map((h, i) => (
              <span key={i} className="chip">
                <Check size={12} className="text-volt" /> {n(h)}
              </span>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}

/* ============================== draw ============================== */
function Burst() {
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden>
      <motion.span className="absolute h-24 w-24 rounded-full border-2 border-volt" initial={{ scale: 0.3, opacity: 1 }} animate={{ scale: 3.2, opacity: 0 }} transition={{ duration: 1, ease: EASE }} />
      {Array.from({ length: 30 }).map((_, i) => {
        const a = (i / 30) * Math.PI * 2 + (i % 2) * 0.12;
        const d = 110 + (i % 5) * 26;
        return (
          <motion.span
            key={i}
            className={cn('absolute', i % 3 === 0 ? 'h-2.5 w-2.5 rounded-full bg-volt' : i % 3 === 1 ? 'h-2 w-2 rotate-45 bg-volt' : 'h-1 w-3.5 rounded-full bg-ink')}
            initial={{ x: 0, y: 0, opacity: 1, scale: 0.3 }}
            animate={{ x: Math.cos(a) * d, y: Math.sin(a) * d, opacity: 0, scale: 1, rotate: (i % 4) * 90 }}
            transition={{ duration: 1.2, ease: EASE, delay: (i % 6) * 0.02 }}
          />
        );
      })}
    </div>
  );
}

function DrawModal({ c, open, onClose }: { c: Challenge; open: boolean; onClose: () => void }) {
  const { s, drawWinner, memberById } = useStore();
  const { t, num, lang } = useLang();
  const toast = useToast();
  const pool = useMemo(() => s.parts.filter((p) => p.cid === c.id && p.entries > 0), [s.parts, c.id]);
  const totalEntries = pool.reduce((a, p) => a + p.entries, 0);
  const [phase, setPhase] = useState<'idle' | 'spin' | 'done'>('idle');
  const [tick, setTick] = useState(0);
  const [name, setName] = useState('');
  const [winner, setWinner] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (open) return;
    window.clearTimeout(timer.current);
    setPhase('idle');
    setWinner(null);
    setName('');
  }, [open]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const spin = () => {
    if (!pool.length) return;
    setPhase('spin');
    setWinner(null);
    const start = performance.now();
    let delay = 45;
    const step = () => {
      const p = pool[Math.floor(Math.random() * pool.length)];
      setName(memberName(memberById(p.mid), lang));
      setTick((x) => x + 1);
      if (performance.now() - start > 3000) {
        const mid = drawWinner(c.id);
        timer.current = window.setTimeout(() => {
          setWinner(mid ?? null);
          setName(memberName(mid ? memberById(mid) : undefined, lang));
          setTick((x) => x + 1);
          setPhase('done');
          toast(t('مبروك للفايز 🎉', 'We have a winner 🎉'));
        }, 380);
        return;
      }
      delay = Math.min(340, delay * 1.09);
      timer.current = window.setTimeout(step, delay);
    };
    step();
  };

  const w = winner ? memberById(winner) : undefined;
  const wPart = winner ? pool.find((p) => p.mid === winner) : undefined;

  return (
    <Modal open={open} onClose={onClose} title={t('سحب الفائز', 'Draw a winner')} size="sm">
      <p className="text-small text-muted">
        {t(`${num(pool.length)} مشترك · ${num(totalEntries)} فرصة. السحب عشوائي وكل فرصة ليها نفس الحظ.`, `${num(pool.length)} people · ${num(totalEntries)} entries. Fully random, weighted by entries.`)}
      </p>

      <div className="relative mt-5">
        <div className={cn('relative h-32 overflow-hidden rounded-3xl border bg-inset transition-colors', phase === 'done' ? 'border-volt shadow-volt' : 'border-line-strong')}>
          <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-10 bg-gradient-to-b from-inset to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-10 bg-gradient-to-t from-inset to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 start-0 z-10 flex items-center">
            <span className="h-8 w-1.5 rounded-e-full bg-volt" />
          </div>
          <div className="pointer-events-none absolute inset-y-0 end-0 z-10 flex items-center">
            <span className="h-8 w-1.5 rounded-s-full bg-volt" />
          </div>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={tick}
              initial={{ y: -70, opacity: 0 }}
              animate={{ y: 0, opacity: 1, scale: phase === 'done' ? 1.06 : 1 }}
              exit={{ y: 70, opacity: 0 }}
              transition={phase === 'spin' ? { duration: 0.07, ease: 'linear' } : { type: 'spring', stiffness: 300, damping: 18 }}
              className="absolute inset-0 flex items-center justify-center px-8 text-center"
            >
              <span className={cn('h-display truncate text-[1.7rem]', phase === 'done' ? 'text-volt glow-volt' : phase === 'spin' ? 'text-ink' : 'text-subtle')}>
                {name || t('مين هيكسب؟', 'Who wins?')}
              </span>
            </motion.div>
          </AnimatePresence>
        </div>
        {phase === 'done' && <Burst key={`b-${tick}`} />}
      </div>

      <AnimatePresence>
        {phase === 'done' && w && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.4, ease: EASE }} className="mt-4 flex items-center gap-3 rounded-2xl border border-line bg-surface p-3">
            <Avatar m={{ name: memberName(w, lang), hue: w.hue }} size={40} />
            <div className="min-w-0 flex-1">
              <div className="truncate text-small font-bold text-ink">{memberName(w, lang)}</div>
              <div className="text-caption text-subtle">
                <Ltr>{w.phone.slice(0, 3)}•••••{w.phone.slice(-3)}</Ltr>
              </div>
            </div>
            <div className="shrink-0 text-end text-caption text-muted">
              <span className="num text-ink">{num(wPart?.entries ?? 0)}</span> {t('فرصة', 'entries')}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-5 flex gap-2">
        {phase === 'done' ? (
          <>
            <button type="button" onClick={onClose} className="btn-volt flex-1">
              <Check size={16} /> {t('تمام', 'Done')}
            </button>
            <button type="button" onClick={spin} className="btn-ghost">
              <Shuffle size={15} /> {t('اسحب تاني', 'Redraw')}
            </button>
          </>
        ) : (
          <button type="button" onClick={spin} disabled={phase === 'spin' || !pool.length} className="btn-volt flex-1">
            {phase === 'spin' ? (
              <>
                <Hourglass size={16} className="animate-spin" /> {t('بنسحب…', 'Drawing…')}
              </>
            ) : (
              <>
                <Shuffle size={16} /> {t('ابدأ السحب', 'Start the draw')}
              </>
            )}
          </button>
        )}
      </div>
    </Modal>
  );
}

/* ============================== new challenge ============================== */
const KIND_SUB: Record<ChallengeKind, L> = {
  streak: l('سجّل يومك كل يوم واطلع في الترتيب.', 'Check in every day and climb the board.'),
  reps: l('صوّر محاولتك وابعت رقمك، وفريقنا هيراجع.', 'Film your attempt and send your number; we review it.'),
  draw: l('كل أوردر = فرصة في السحب.', 'Every order is an entry in the draw.'),
  team: l('فريقك ضد باقي الفرق. كل تسجيل بيحسب.', 'Your team against the rest. Every check-in counts.'),
};
const KIND_POINTS: Record<ChallengeKind, number> = { streak: 10, reps: 50, draw: 0, team: 10 };

function NewChallengeModal({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (id: string) => void }) {
  const { s, addChallenge } = useStore();
  const { t, n } = useLang();
  const toast = useToast();
  const blank = () => {
    const today = todayISO();
    return { ar: '', en: '', kind: 'streak' as ChallengeKind, start: today, end: addDays(today, 14), access: 'free' as 'free' | 'customers', prizeAr: '', prizeEn: '' };
  };
  const [f, setF] = useState(blank);
  const [err, setErr] = useState('');
  useEffect(() => {
    if (open) {
      setF(blank());
      setErr('');
    }
  }, [open]);
  const set = <K extends keyof ReturnType<typeof blank>>(k: K, v: ReturnType<typeof blank>[K]) => setF((x) => ({ ...x, [k]: v }));

  const submit = () => {
    if (!f.ar.trim()) return setErr(t('اكتب اسم التحدي بالعربي', 'Add the Arabic title'));
    if (f.end < f.start) return setErr(t('تاريخ النهاية لازم يكون بعد البداية', 'End date must be after start'));
    if (!f.prizeAr.trim() && !f.prizeEn.trim()) return setErr(t('اكتب الجايزة', 'Add a reward'));
    const prize = { ar: f.prizeAr.trim() || f.prizeEn.trim(), en: f.prizeEn.trim() || f.prizeAr.trim() };
    const id = addChallenge({
      kind: f.kind,
      title: { ar: f.ar.trim(), en: f.en.trim() || f.ar.trim() },
      sub: KIND_SUB[f.kind],
      desc: KIND_SUB[f.kind],
      rules: [],
      rewards: [{ place: f.kind === 'draw' ? l('الفائز', 'Winner') : l('المركز الأول', '1st place'), prize }],
      start: f.start,
      end: f.end,
      access: f.access,
      cover: '/images/challenges/30day.jpg',
      unit: f.kind === 'reps' ? l('عدة', 'reps') : f.kind === 'draw' ? l('فرصة', 'entries') : undefined,
      target: f.kind === 'streak' ? daysBetween(f.start, f.end) + 1 : undefined,
      pointsPer: KIND_POINTS[f.kind],
      habits: f.kind === 'streak' ? s.challenges.find((x) => x.kind === 'streak')?.habits ?? [l('تمرين', 'Train'), l('مية', 'Water')] : undefined,
      teams: f.kind === 'team' ? s.challenges.find((x) => x.kind === 'team')?.teams ?? [l('فريق أ', 'Team A'), l('فريق ب', 'Team B')] : undefined,
      hidden: false,
    });
    toast(t('التحدي اتعمل 🔥', 'Challenge created 🔥'));
    onCreated(id);
  };

  return (
    <Modal open={open} onClose={onClose} title={t('تحدي جديد', 'New challenge')}>
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="label">{t('الاسم بالعربي', 'Title (Arabic)')}</span>
            <input data-autofocus dir="rtl" value={f.ar} onChange={(e) => set('ar', e.target.value)} placeholder="تحدي السكوات" className="field" />
          </label>
          <label className="block">
            <span className="label">{t('الاسم بالإنجليزي', 'Title (English)')}</span>
            <input dir="ltr" value={f.en} onChange={(e) => set('en', e.target.value)} placeholder="Squat Challenge" className="field" />
          </label>
        </div>
        <div>
          <span className="label">{t('نوع التحدي', 'Kind')}</span>
          <Segmented<ChallengeKind> id="nc-kind" value={f.kind} onChange={(v) => set('kind', v)} options={(Object.keys(CH_KIND) as ChallengeKind[]).map((k) => ({ value: k, label: n(CH_KIND[k]) }))} />
          <p className="mt-1.5 text-caption text-subtle">{n(KIND_SUB[f.kind])}</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="block min-w-0">
            <span className="label">{t('البداية', 'Start')}</span>
            <input type="date" dir="ltr" value={f.start} onChange={(e) => set('start', e.target.value)} className="field num px-3 text-small" />
          </label>
          <label className="block min-w-0">
            <span className="label">{t('النهاية', 'End')}</span>
            <input type="date" dir="ltr" value={f.end} min={f.start} onChange={(e) => set('end', e.target.value)} className="field num px-3 text-small" />
          </label>
        </div>
        <div>
          <span className="label">{t('مين يقدر يشترك؟', 'Who can join?')}</span>
          <Segmented<'free' | 'customers'>
            id="nc-access"
            value={f.access}
            onChange={(v) => set('access', v)}
            options={[
              { value: 'free', label: t('أي حد مجانًا', 'Anyone, free') },
              { value: 'customers', label: t('العملاء بس', 'Customers only') },
            ]}
          />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="label">{t('الجايزة', 'Reward')}</span>
            <input dir="rtl" value={f.prizeAr} onChange={(e) => set('prizeAr', e.target.value)} placeholder="بوكس الدبابة" className="field" />
          </label>
          <label className="block">
            <span className="label">{t('الجايزة بالإنجليزي (اختياري)', 'Reward in English (optional)')}</span>
            <input dir="ltr" value={f.prizeEn} onChange={(e) => set('prizeEn', e.target.value)} placeholder="The Tank Box" className="field" />
          </label>
        </div>
        <AnimatePresence>
          {err && (
            <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="text-small text-red">
              {err}
            </motion.p>
          )}
        </AnimatePresence>
        <div className="flex gap-2 pt-1">
          <button type="button" onClick={submit} className="btn-volt flex-1">
            <Plus size={16} strokeWidth={2.6} /> {t('اعمل التحدي', 'Create challenge')}
          </button>
          <button type="button" onClick={onClose} className="btn-ghost">
            {t('إلغاء', 'Cancel')}
          </button>
        </div>
      </div>
    </Modal>
  );
}
