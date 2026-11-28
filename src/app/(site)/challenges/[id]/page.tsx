'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { CalendarDays, Check, ChevronLeft, ChevronRight, Crown, Flame, Gift, Lock, Search, Share2, ShoppingBag, Ticket, Trophy, Upload, Users, Video } from 'lucide-react';
import { BRAND } from '@/config/brand';
import { useLang } from '@/context/LangContext';
import { challengeStatus, leaderboard, scoreOf, teamTotals, useStore, type Challenge, type Participation } from '@/store/store';
import { CH_KIND, CH_STATUS, SUB_STATUS } from '@/lib/labels';
import { addDays, cn, daysBetween, EASE, todayISO } from '@/lib/utils';
import { Avatar, Empty, Pill, Skeleton, useToast } from '@/components/ui';
import { SignInModal } from '@/components/site/SignIn';

export default function ChallengePage() {
  const { id } = useParams<{ id: string }>();
  const { t, n, num, date, lang } = useLang();
  const { s, ready, me, myPart, partsFor, joinChallenge, memberById } = useStore();
  const toast = useToast();
  const [signin, setSignin] = useState(false);
  const [teamPick, setTeamPick] = useState<number | null>(null);
  const Back = lang === 'ar' ? ChevronRight : ChevronLeft;

  if (!ready) return <div className="wrap py-12"><Skeleton className="h-[480px]" /></div>;
  const c = s.challenges.find((x) => x.id === id);
  if (!c) return <div className="wrap py-20"><Empty title={t('التحدي مش موجود', 'Challenge not found')} action={<Link href="/challenges" className="btn-volt">{t('كل التحديات', 'All challenges')}</Link>} /></div>;

  const status = challengeStatus(c);
  const mine = myPart(c.id);
  const parts = partsFor(c.id);
  const today = todayISO();
  const left = status === 'live' ? daysBetween(today, c.end) : status === 'upcoming' ? daysBetween(today, c.start) : 0;
  const hasOrders = !!me && s.orders.some((o) => o.mid === me.id && o.status !== 'cancelled');

  const doJoin = (team?: number) => {
    if (!me) return setSignin(true);
    if (c.kind === 'team' && team == null) return;
    joinChallenge(c.id, team);
    toast(t('انضميت للتحدي! +٢٠ نقطة 🔥', 'You’re in! +20 points 🔥'));
  };
  const share = `https://wa.me/?text=${encodeURIComponent(`${n(c.title)}: ${n(BRAND.challengeCall)} 💪 ${typeof window !== 'undefined' ? window.location.href : ''}`)}`;

  return (
    <div className="pb-12">
      {/* hero */}
      <section className="relative isolate overflow-hidden border-b border-line">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={c.cover} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-35" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-canvas via-canvas/80 to-canvas/30" />
        <div className="wrap py-10 lg:py-16">
          <Link href="/challenges" className="mb-6 inline-flex items-center gap-1 text-small text-muted hover:text-volt">
            <Back size={15} /> {t('كل التحديات', 'All challenges')}
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <Pill tone={CH_STATUS[status].tone}>{n(CH_STATUS[status].label)}</Pill>
            <span className="rounded-full border border-line-strong px-2.5 py-0.5 text-[0.72rem] font-semibold text-muted">{n(CH_KIND[c.kind])}</span>
            {c.access === 'customers' ? (
              <span className="flex items-center gap-1 rounded-full bg-volt/15 px-2.5 py-0.5 text-[0.72rem] font-bold text-volt">
                <Lock size={11} /> {t('لعملاء فورمتك', 'Formetak customers')}
              </span>
            ) : (
              <span className="rounded-full bg-ok/15 px-2.5 py-0.5 text-[0.72rem] font-bold text-ok">{t('مجاني للكل', 'Free for all')}</span>
            )}
          </div>
          <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: EASE }} className="h-display mt-4 max-w-4xl text-[clamp(2.6rem,8vw,5.6rem)] text-ink">
            {n(c.title)}
          </motion.h1>
          <p className="mt-3 max-w-2xl text-[1.05rem] text-muted">{n(c.sub)}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            {[
              { Icon: Users, k: num(parts.length), v: t('مشارك', 'joined') },
              { Icon: CalendarDays, k: status === 'ended' ? t('خلص', 'Over') : String(left), v: status === 'live' ? t('يوم فاضل', 'days left') : status === 'upcoming' ? t('يوم ويبدأ', 'days to go') : date(c.end) },
              { Icon: Gift, k: num(c.rewards.length), v: t('جوايز', 'prizes') },
            ].map(({ Icon, k, v }) => (
              <div key={v} className="flex items-center gap-3 rounded-2xl border border-line bg-surface/80 px-4 py-3 backdrop-blur">
                <Icon size={18} className="text-volt" />
                <span>
                  <span className="num block text-[1.4rem] leading-none" dir="ltr">
                    {k}
                  </span>
                  <span className="text-caption text-muted">{v}</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="wrap grid gap-6 pt-8 lg:grid-cols-[1.15fr_1fr]">
        <div className="space-y-6">
          {/* my progress / join */}
          <section className="card overflow-hidden">
            {mine ? (
              <MyProgress c={c} p={mine} />
            ) : status === 'ended' ? (
              <div className="p-6">
                <p className="font-bold">{t('التحدي ده خلص', 'This challenge has ended')}</p>
                <p className="mt-1 text-small text-muted">{t('تابعنا على تيك توك عشان تعرف التحدي الجاي أول بأول.', 'Follow us on TikTok to catch the next one.')}</p>
              </div>
            ) : c.kind === 'draw' ? (
              <div className="p-6">
                <p className="flex items-center gap-2 font-bold">
                  <Ticket size={18} className="text-volt" /> {t('الاشتراك تلقائي مع أي أوردر', 'You’re entered automatically with any order')}
                </p>
                <p className="mt-2 text-small text-muted">{hasOrders ? t('أوردرك الجاي هيضيفلك فرص.', 'Your next order adds entries.') : t('اطلب أي منتج وهتدخل السحب على طول. الأوردر فوق ٢٠٠٠ ج.م = فرصتين.', 'Place any order to enter instantly. Orders over EGP 2,000 count twice.')}</p>
                <Link href="/shop" className="btn-volt mt-5">
                  <ShoppingBag size={16} /> {t('اطلب ودخل السحب', 'Order & enter')}
                </Link>
              </div>
            ) : (
              <div className="p-6">
                <p className="h-display text-[1.8rem]">{t('جاهز؟', 'Ready?')}</p>
                <p className="mt-1 text-small text-muted">{t('الاشتراك مجاني وبياخد ١٠ ثواني. +٢٠ نقطة على الاشتراك.', 'Free, takes 10 seconds. +20 points for joining.')}</p>
                {c.kind === 'team' && c.teams && (
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    {c.teams.map((tm, i) => (
                      <button key={i} type="button" onClick={() => setTeamPick(i)} className={cn('rounded-2xl border p-3 text-start text-small font-bold transition-colors', teamPick === i ? 'border-volt bg-volt/10 text-ink' : 'border-line-strong text-muted hover:border-ink')}>
                        {n(tm)}
                      </button>
                    ))}
                  </div>
                )}
                <button type="button" disabled={c.kind === 'team' && teamPick == null} onClick={() => doJoin(teamPick ?? undefined)} className="btn-volt mt-5 w-full py-3.5 text-[1rem] sm:w-auto">
                  <Flame size={17} /> {status === 'upcoming' ? t('سجّل مكانك', 'Reserve your spot') : t('اشترك في التحدي', 'Join the challenge')}
                </button>
              </div>
            )}
          </section>

          {/* about */}
          <section className="card p-6">
            <h2 className="mb-3 font-extrabold">{t('عن التحدي', 'About')}</h2>
            <p className="text-body text-muted">{n(c.desc)}</p>
            {c.habits && (
              <div className="mt-5 grid grid-cols-3 gap-2">
                {c.habits.map((h, i) => (
                  <div key={i} className="rounded-2xl bg-inset p-3 text-center">
                    <span className="num mx-auto mb-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-volt text-[0.9rem] text-on-volt">{i + 1}</span>
                    <span className="text-caption font-bold text-ink">{n(h)}</span>
                  </div>
                ))}
              </div>
            )}
            <h3 className="mb-2 mt-6 text-small font-bold text-ink">{t('القواعد', 'Rules')}</h3>
            <ul className="space-y-2">
              {c.rules.map((r, i) => (
                <li key={i} className="flex gap-2 text-small text-muted">
                  <Check size={15} className="mt-0.5 shrink-0 text-volt" /> {n(r)}
                </li>
              ))}
            </ul>
            <a href={share} target="_blank" rel="noreferrer" className="btn-ghost mt-6">
              <Share2 size={15} /> {t('ابعته لصاحبك', 'Send to a friend')}
            </a>
          </section>

          {/* rewards */}
          <section className="card p-6">
            <h2 className="mb-4 flex items-center gap-2 font-extrabold">
              <Trophy size={18} className="text-volt" /> {t('الجوايز', 'Prizes')}
            </h2>
            <ul className="grid gap-2 sm:grid-cols-2">
              {c.rewards.map((r, i) => (
                <li key={i} className={cn('rounded-2xl border p-4', i === 0 ? 'border-volt/50 bg-volt/10' : 'border-line bg-inset')}>
                  <p className="text-caption font-bold text-muted">{n(r.place)}</p>
                  <p className="mt-1 font-extrabold text-ink">{n(r.prize)}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <Board c={c} />
      </div>

      <SignInModal open={signin} onClose={() => setSignin(false)} reason={t('سجّل بإسمك ورقمك عشان نحسبلك التحدي ونكلمك لو كسبت.', 'Sign up with your name and number so we can track your progress and reach you if you win.')} onDone={() => c.kind !== 'team' && setTimeout(() => doJoinAfter(c.id), 50)} />
    </div>
  );

  function doJoinAfter(cid: string) {
    joinChallenge(cid);
    toast(t('انضميت للتحدي! +٢٠ نقطة 🔥', 'You’re in! +20 points 🔥'));
  }
}

/* ---------- my progress ---------- */
function MyProgress({ c, p }: { c: Challenge; p: Participation }) {
  const { t, n, num, date } = useLang();
  const { checkIn, submitScore, s, me } = useStore();
  const toast = useToast();
  const status = challengeStatus(c);
  const today = todayISO();
  const board = leaderboard(c, s.parts);
  const rank = board.findIndex((x) => x.id === p.id) + 1;
  const [habits, setHabits] = useState<boolean[]>([false, false, false]);
  const [val, setVal] = useState('');
  const [note, setNote] = useState('');
  const [video, setVideo] = useState(false);
  const checkedToday = p.checkins.includes(today);
  const mySubs = s.subs.filter((x) => x.cid === c.id && x.mid === me?.id);

  const totalDays = daysBetween(c.start, c.end) + 1;
  const days = Array.from({ length: Math.min(totalDays, 35) }, (_, i) => addDays(c.start, i));

  return (
    <div>
      <div className="flex items-center justify-between gap-3 border-b border-line bg-volt/10 px-6 py-4">
        <div className="flex items-center gap-3">
          <Avatar m={me} size={40} />
          <div>
            <p className="font-bold text-ink">{t('إنت مشترك 💪', 'You’re in 💪')}</p>
            <p className="text-caption text-muted">{c.kind === 'team' && p.team != null && c.teams ? n(c.teams[p.team]) : t(`انضميت ${date(p.joinedAt)}`, `Joined ${date(p.joinedAt)}`)}</p>
          </div>
        </div>
        {rank > 0 && c.kind !== 'draw' && (
          <div className="text-end">
            <p className="num text-[1.8rem] leading-none text-volt" dir="ltr">
              #{rank}
            </p>
            <p className="text-caption text-muted">{t(`من ${num(board.length)}`, `of ${num(board.length)}`)}</p>
          </div>
        )}
      </div>

      <div className="p-6">
        {(c.kind === 'streak' || c.kind === 'team') && (
          <>
            <div className="mb-5 flex items-end justify-between">
              <div>
                <p className="num text-[3rem] leading-none text-ink">
                  {p.checkins.length}
                  {c.target && <span className="text-[1.4rem] text-subtle">/{c.target}</span>}
                </p>
                <p className="text-caption text-muted">{t('يوم سجلته', 'days logged')}</p>
              </div>
              <p className="flex items-center gap-1.5 text-small font-bold text-volt">
                <Flame size={16} /> +{p.points} {t('نقطة', 'pts')}
              </p>
            </div>
            {c.kind === 'streak' && (
              <div className="mb-6 grid grid-cols-7 gap-1.5 sm:grid-cols-10">
                {days.map((d, i) => {
                  const done = p.checkins.includes(d);
                  const isToday = d === today;
                  const future = d > today;
                  return (
                    <motion.span
                      key={d}
                      initial={{ scale: 0.6, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ delay: i * 0.012 }}
                      title={d}
                      className={cn('num flex aspect-square items-center justify-center rounded-lg text-[0.72rem]', done ? 'bg-volt text-on-volt' : isToday ? 'border-2 border-dashed border-volt text-volt' : future ? 'bg-raised/50 text-subtle/60' : 'bg-raised text-subtle')}
                    >
                      {done ? <Check size={13} strokeWidth={3} /> : i + 1}
                    </motion.span>
                  );
                })}
              </div>
            )}
            {status === 'live' ? (
              checkedToday ? (
                <div className="flex items-center gap-3 rounded-2xl bg-ok/10 p-4 text-small font-bold text-ok">
                  <Check size={18} /> {t('سجلت النهارده. نشوفك بكرة!', 'Logged today. See you tomorrow!')}
                </div>
              ) : (
                <div className="rounded-2xl border border-line bg-inset p-4">
                  <p className="mb-3 text-small font-bold">{t('سجّل يومك', 'Log today')}</p>
                  {c.habits && (
                    <div className="mb-4 space-y-2">
                      {c.habits.map((h, i) => (
                        <button key={i} type="button" onClick={() => setHabits((x) => x.map((v, j) => (j === i ? !v : v)))} className={cn('flex w-full items-center gap-3 rounded-xl border p-3 text-start text-small font-semibold transition-colors', habits[i] ? 'border-volt bg-volt/10 text-ink' : 'border-line-strong text-muted')}>
                          <span className={cn('flex h-5 w-5 items-center justify-center rounded-md border', habits[i] ? 'border-volt bg-volt text-on-volt' : 'border-line-strong')}>{habits[i] && <Check size={12} strokeWidth={3} />}</span>
                          {n(h)}
                        </button>
                      ))}
                    </div>
                  )}
                  <button
                    type="button"
                    disabled={!!c.habits && !habits.every(Boolean)}
                    onClick={() => {
                      if (checkIn(c.id)) toast(t(`اتسجل! +${c.pointsPer} نقطة 🔥`, `Logged! +${c.pointsPer} points 🔥`));
                    }}
                    className="btn-volt w-full"
                  >
                    <Flame size={16} /> {t('سجّل النهارده', 'Check in today')}
                  </button>
                </div>
              )
            ) : (
              status === 'upcoming' && <p className="rounded-2xl bg-info/10 p-4 text-small font-bold text-info">{t(`التحدي يبدأ ${date(c.start)}. هنفكرك على واتساب.`, `Starts ${date(c.start)}. We’ll remind you on WhatsApp.`)}</p>
            )}
          </>
        )}

        {c.kind === 'reps' && (
          <>
            <div className="mb-5 flex items-end gap-6">
              <div>
                <p className="num text-[3rem] leading-none text-ink">{p.best || '—'}</p>
                <p className="text-caption text-muted">{t('أحسن رقم معتمد', 'Best approved')} ({n(c.unit!)})</p>
              </div>
            </div>
            {status === 'live' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const v = parseInt(val, 10);
                  if (!v || v < 1 || !video) return;
                  submitScore(c.id, v, note.trim() || undefined);
                  setVal('');
                  setNote('');
                  setVideo(false);
                  toast(t('اتبعت للمراجعة ✅', 'Sent for review ✅'));
                }}
                className="space-y-3 rounded-2xl border border-line bg-inset p-4"
              >
                <p className="text-small font-bold">{t('ابعت محاولة جديدة', 'Submit an attempt')}</p>
                <div className="grid grid-cols-[1fr_auto] gap-2">
                  <input value={val} onChange={(e) => setVal(e.target.value.replace(/\D/g, '').slice(0, 3))} inputMode="numeric" placeholder={t(`العدد (${n(c.unit!)})`, `Count (${n(c.unit!)})`)} className="field num min-w-0 text-[1.2rem] placeholder:font-sans placeholder:text-small" dir="ltr" />
                  <button type="button" onClick={() => setVideo(true)} className={cn('btn px-4 text-small', video ? 'bg-ok/15 text-ok' : 'border border-line-strong text-muted hover:border-ink')}>
                    {video ? <Check size={15} /> : <Upload size={15} />} {video ? t('الفيديو جاهز', 'Video ready') : t('ارفع الفيديو', 'Upload video')}
                  </button>
                </div>
                <input value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('ملاحظة (اختياري)', 'Note (optional)')} className="field" />
                <button type="submit" disabled={!val || !video} className="btn-volt w-full">
                  {t('ابعت للمراجعة', 'Send for review')}
                </button>
                <p className="text-caption text-subtle">{t('ديمو: الفيديو مش بيترفع فعليًا.', 'Demo: the video isn’t actually uploaded.')}</p>
              </form>
            )}
            {mySubs.length > 0 && (
              <ul className="mt-4 space-y-2">
                {mySubs.map((x) => (
                  <li key={x.id} className="flex items-center justify-between gap-3 rounded-xl bg-raised p-3 text-small">
                    <span className="flex items-center gap-2">
                      <Video size={15} className="text-muted" />
                      <span className="num text-[1.05rem]">{x.value}</span> {n(c.unit!)}
                    </span>
                    <Pill tone={SUB_STATUS[x.status].tone}>{n(SUB_STATUS[x.status].label)}</Pill>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}

        {c.kind === 'draw' && (
          <div className="text-center">
            <p className="num text-[3.4rem] leading-none text-volt">{p.entries}</p>
            <p className="text-small text-muted">{t('فرصة في السحب', 'entries in the draw')}</p>
            {c.winners?.includes(p.mid) && <p className="mt-4 rounded-2xl bg-volt p-3 font-bold text-on-volt">{t('🎉 مبروك! إنت الفايز', '🎉 Congrats, you won!')}</p>}
            {status === 'live' && (
              <Link href="/shop" className="btn-volt mt-5">
                <ShoppingBag size={16} /> {t('زوّد فرصك', 'Add more entries')}
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- leaderboard ---------- */
function Board({ c }: { c: Challenge }) {
  const { t, n, num } = useLang();
  const { s, memberById, me } = useStore();
  const [q, setQ] = useState('');
  const status = challengeStatus(c);
  const rows = useMemo(() => leaderboard(c, s.parts), [c, s.parts]);
  const filtered = q.trim() ? rows.filter((p) => memberById(p.mid)?.name.includes(q.trim()) || memberById(p.mid)?.nameEn?.toLowerCase().includes(q.trim().toLowerCase())) : rows;
  const winners = c.winners?.map((id) => memberById(id)).filter(Boolean);
  const unit = c.kind === 'streak' ? t('يوم', 'days') : c.kind === 'draw' ? t('فرصة', 'entries') : c.unit ? n(c.unit) : '';

  if (c.kind === 'team') {
    const teams = teamTotals(c, s.parts).sort((a, b) => b.score - a.score || b.members - a.members);
    const max = Math.max(...teams.map((x) => x.score), 1);
    return (
      <aside className="card h-fit p-6 lg:sticky lg:top-24">
        <h2 className="mb-5 flex items-center gap-2 font-extrabold">
          <Users size={18} className="text-volt" /> {t('ترتيب الجيمات', 'Gym standings')}
        </h2>
        <ul className="space-y-4">
          {teams.map((tm, i) => (
            <li key={tm.i}>
              <div className="mb-1.5 flex items-center justify-between text-small">
                <span className="font-bold text-ink">
                  <span className="num me-2 text-volt">{i + 1}</span>
                  {n(tm.name)}
                </span>
                <span className="text-caption text-muted">{t(`${tm.members} لاعب`, `${tm.members} players`)}</span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-raised">
                <motion.div className="h-full rounded-full bg-volt" initial={{ width: 0 }} animate={{ width: `${status === 'upcoming' ? (tm.members / 10) * 100 : (tm.score / max) * 100}%` }} transition={{ duration: 1, ease: EASE, delay: i * 0.08 }} />
              </div>
            </li>
          ))}
        </ul>
        {status === 'upcoming' && <p className="mt-5 text-caption text-subtle">{t('النقاط بتبدأ تتحسب أول يوم في التحدي. دلوقتي بنعد المسجلين.', 'Scoring starts on day one; for now we’re counting sign-ups.')}</p>}
      </aside>
    );
  }

  return (
    <aside className="card h-fit overflow-hidden lg:sticky lg:top-24">
      <div className="flex items-center justify-between gap-3 border-b border-line p-5">
        <h2 className="flex items-center gap-2 font-extrabold">
          <Crown size={18} className="text-volt" /> {c.kind === 'draw' ? t('أكتر الفرص', 'Most entries') : t('الترتيب', 'Leaderboard')}
        </h2>
        {status === 'live' && (
          <span className="flex items-center gap-1.5 text-caption font-bold text-red">
            <span className="h-2 w-2 animate-pulse rounded-full bg-red" /> {t('لايف', 'LIVE')}
          </span>
        )}
      </div>

      {winners && winners.length > 0 && (
        <div className="border-b border-line bg-volt/10 p-5">
          <p className="mb-3 text-caption font-bold text-volt">{c.kind === 'draw' ? t('الفايز في السحب', 'Draw winner') : t('الفايزين', 'Winners')}</p>
          <div className="flex flex-wrap gap-3">
            {winners.map((m, i) => (
              <div key={m!.id} className="flex items-center gap-2">
                <span className="relative">
                  <Avatar m={m} size={36} />
                  <span className="num absolute -end-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-volt text-[0.7rem] text-on-volt">{i + 1}</span>
                </span>
                <span className="text-small font-bold">{m!.name}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* podium */}
      {rows.length >= 3 && c.kind !== 'draw' && (
        <div className="grid grid-cols-3 items-end gap-2 px-5 pt-6">
          {[1, 0, 2].map((idx) => {
            const p = rows[idx];
            const m = memberById(p.mid);
            const h = idx === 0 ? 'h-28' : idx === 1 ? 'h-20' : 'h-14';
            return (
              <div key={p.id} className="flex min-w-0 flex-col items-center">
                <Avatar m={m} size={idx === 0 ? 48 : 40} className={idx === 0 ? 'ring-2 ring-volt' : ''} />
                <p className="mt-1.5 w-full truncate text-center text-caption font-bold">{m?.name.split(' ')[0]}</p>
                <p className="num text-small text-volt" dir="ltr">
                  {scoreOf(c, p)}
                </p>
                <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} transition={{ duration: 0.6, ease: EASE, delay: 0.1 * idx }} className={cn('mt-2 flex w-full items-start justify-center rounded-t-2xl pt-2', h, idx === 0 ? 'bg-volt text-on-volt' : 'bg-raised text-muted')}>
                  <span className="num text-[1.4rem]">{idx + 1}</span>
                </motion.div>
              </div>
            );
          })}
        </div>
      )}

      <div className="border-t border-line p-4">
        <label className="relative block">
          <Search size={15} className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-subtle" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('دوّر على اسم…', 'Find a name…')} className="field py-2.5 ps-9 text-small" />
        </label>
      </div>
      <ol className="slim-scroll max-h-[440px] overflow-y-auto px-4 pb-4">
        <AnimatePresence initial={false}>
          {filtered.slice(0, 60).map((p) => {
            const m = memberById(p.mid);
            const rank = rows.indexOf(p) + 1;
            const isMe = me?.id === p.mid;
            return (
              <motion.li key={p.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} className={cn('flex items-center gap-3 rounded-xl px-2 py-2', isMe && 'bg-volt/15 ring-1 ring-volt/40')}>
                <span className={cn('num w-7 text-center text-[1rem]', rank <= 3 ? 'text-volt' : 'text-subtle')}>{rank}</span>
                <Avatar m={m} size={30} />
                <span className="min-w-0 flex-1 truncate text-small font-semibold">
                  {m?.name} {isMe && <span className="text-caption text-volt">({t('إنت', 'you')})</span>}
                </span>
                <span className="num text-[0.95rem] text-ink" dir="ltr">
                  {scoreOf(c, p)} <span className="font-sans text-caption text-muted">{unit}</span>
                </span>
              </motion.li>
            );
          })}
        </AnimatePresence>
        {filtered.length === 0 && <p className="py-6 text-center text-small text-muted">{t('مفيش حد لسه', 'Nobody yet')}</p>}
      </ol>
      <p className="border-t border-line px-5 py-3 text-caption text-subtle">{t(`${num(rows.length)} في الترتيب`, `${num(rows.length)} on the board`)}</p>
    </aside>
  );
}
