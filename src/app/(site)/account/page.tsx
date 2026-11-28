'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { Copy, Gift, LogOut, Package, ShieldCheck, Ticket, Trophy, Zap } from 'lucide-react';
import { REWARDS, TIERS, tierOf } from '@/data/content';
import { useLang } from '@/context/LangContext';
import { challengeStatus, leaderboard, scoreOf, useStore } from '@/store/store';
import { CH_STATUS, ORDER_STATUS } from '@/lib/labels';
import { cn, EASE } from '@/lib/utils';
import { Avatar, CountUp, Empty, Pill, Segmented, Skeleton, useToast } from '@/components/ui';
import { SignInModal } from '@/components/site/SignIn';

export default function AccountPage() {
  const { t, n, money, date, num } = useLang();
  const { ready, me, s, signOut, redeem } = useStore();
  const toast = useToast();
  const [tab, setTab] = useState<'orders' | 'challenges' | 'rewards'>('rewards');
  const [signin, setSignin] = useState(false);
  const [fresh, setFresh] = useState<string | null>(null);

  if (!ready) return <div className="wrap py-12"><Skeleton className="h-80" /></div>;
  if (!me)
    return (
      <div className="wrap max-w-xl py-16">
        <Empty
          icon={<Zap size={20} />}
          title={t('حسابك في فورمتك', 'Your Formetak account')}
          sub={t('تابع طلباتك، تحدياتك، ونقاطك في مكان واحد. وخد ١٠٠ نقطة هدية.', 'Track orders, challenges and points in one place, plus 100 welcome points.')}
          action={
            <button type="button" onClick={() => setSignin(true)} className="btn-volt">
              {t('ادخل أو اعمل حساب', 'Sign in or join')}
            </button>
          }
        />
        <SignInModal open={signin} onClose={() => setSignin(false)} />
      </div>
    );

  const tier = tierOf(me.lifetime);
  const next = TIERS.find((x) => x.min > me.lifetime);
  const pct = next ? Math.min(100, ((me.lifetime - tier.min) / (next.min - tier.min)) * 100) : 100;
  const orders = s.orders.filter((o) => o.mid === me.id);
  const parts = s.parts.filter((p) => p.mid === me.id);
  const coupons = s.coupons.filter((c) => c.mid === me.id);

  return (
    <div className="wrap pb-12 pt-8 lg:pt-12">
      <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
        <div className="space-y-4">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: EASE }} className="relative overflow-hidden rounded-[2rem] border p-6" style={{ borderColor: `${tier.color}66`, background: `linear-gradient(140deg, ${tier.color}26, rgb(var(--surface)) 55%)` }}>
            <div className="slashes absolute inset-0 opacity-50" aria-hidden />
            <div className="relative">
              <div className="flex items-center gap-3">
                <Avatar m={me} size={52} />
                <div className="min-w-0">
                  <p className="truncate text-[1.15rem] font-extrabold">{me.name}</p>
                  <p className="text-caption text-muted" dir="ltr">
                    {me.phone}
                  </p>
                </div>
              </div>
              <div className="mt-6 flex items-end justify-between">
                <div>
                  <p className="text-caption font-bold text-muted">{t('رصيد النقاط', 'Points balance')}</p>
                  <CountUp value={me.points} className="num text-[3.2rem] leading-none text-ink" />
                </div>
                <span className="rounded-full px-3 py-1 text-small font-extrabold" style={{ background: tier.color, color: '#0a0a0a' }}>
                  {n(tier.name)}
                </span>
              </div>
              <div className="mt-5">
                <div className="h-2 overflow-hidden rounded-full bg-raised">
                  <motion.div className="h-full rounded-full" style={{ background: tier.color }} initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 1, ease: EASE, delay: 0.3 }} />
                </div>
                <p className="mt-2 text-caption text-muted">{next ? t(`فاضلك ${num(next.min - me.lifetime)} نقطة وتبقى ${n(next.name)}`, `${num(next.min - me.lifetime)} points to ${n(next.name)}`) : t('إنت في أعلى مستوى 👑', 'Top tier reached 👑')}</p>
                <p className="mt-1 text-caption font-bold" style={{ color: tier.color }}>
                  {n(tier.perks)}
                </p>
              </div>
            </div>
          </motion.div>

          <div className="grid grid-cols-3 gap-2">
            {[
              { k: orders.length, v: t('طلب', 'Orders'), Icon: Package },
              { k: parts.length, v: t('تحدي', 'Challenges'), Icon: Trophy },
              { k: coupons.filter((c) => !c.used).length, v: t('كوبون', 'Coupons'), Icon: Ticket },
            ].map(({ k, v, Icon }) => (
              <div key={v} className="rounded-2xl border border-line bg-surface p-3 text-center">
                <Icon size={16} className="mx-auto text-volt" />
                <p className="num mt-1 text-[1.4rem] leading-none">{k}</p>
                <p className="text-caption text-muted">{v}</p>
              </div>
            ))}
          </div>
          <Link href="/verify" className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-4 text-small font-bold transition-colors hover:border-volt/60">
            <ShieldCheck size={18} className="text-volt" /> {t('اتأكد من علبتك وخد ٥٠ نقطة', 'Verify a tub, earn 50 points')}
          </Link>
          <button type="button" onClick={signOut} className="flex items-center gap-2 text-small text-muted hover:text-red">
            <LogOut size={15} /> {t('خروج', 'Sign out')}
          </button>
        </div>

        <div className="min-w-0">
          <Segmented
            id="acct"
            value={tab}
            onChange={setTab}
            options={[
              { value: 'rewards', label: t('النقاط والهدايا', 'Rewards') },
              { value: 'orders', label: t('طلباتي', 'Orders') },
              { value: 'challenges', label: t('تحدياتي', 'Challenges') },
            ]}
            className="mb-6 w-fit"
          />
          <AnimatePresence mode="wait">
            <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
              {tab === 'rewards' && (
                <div className="space-y-6">
                  <div className="grid gap-3 sm:grid-cols-2">
                    {REWARDS.map((r) => {
                      const can = me.points >= r.cost;
                      return (
                        <div key={r.id} className={cn('flex flex-col justify-between rounded-3xl border p-5', can ? 'border-volt/40 bg-surface' : 'border-line bg-surface/60')}>
                          <div className="flex items-start justify-between gap-2">
                            <Gift size={20} className={can ? 'text-volt' : 'text-subtle'} />
                            <span className="num text-[1.2rem] text-ink" dir="ltr">
                              {r.cost} <span className="font-sans text-caption text-muted">{t('نقطة', 'pts')}</span>
                            </span>
                          </div>
                          <p className="mt-4 font-extrabold">{n(r.title)}</p>
                          <button
                            type="button"
                            disabled={!can}
                            onClick={() => {
                              const c = redeem(r.id);
                              if (c) {
                                setFresh(c.code);
                                toast(t('الكوبون جاهز 🎁', 'Coupon ready 🎁'));
                              }
                            }}
                            className={cn('btn mt-4 w-full', can ? 'bg-volt text-on-volt' : 'bg-raised text-subtle')}
                          >
                            {can ? t('استبدل', 'Redeem') : t(`محتاج ${r.cost - me.points} كمان`, `Need ${r.cost - me.points} more`)}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                  <div>
                    <p className="mb-3 font-bold">{t('كوبوناتي', 'My coupons')}</p>
                    {coupons.length === 0 ? (
                      <p className="text-small text-muted">{t('لسه مفيش. استبدل نقاطك فوق.', 'None yet. Redeem your points above.')}</p>
                    ) : (
                      <ul className="space-y-2">
                        {coupons.map((c) => (
                          <motion.li key={c.code} layout initial={fresh === c.code ? { scale: 0.9, opacity: 0 } : false} animate={{ scale: 1, opacity: 1 }} className={cn('flex items-center justify-between gap-3 rounded-2xl border border-dashed p-4', c.used ? 'border-line opacity-50' : 'border-volt/50 bg-volt/5')}>
                            <span>
                              <span className="num block text-[1.15rem] text-volt" dir="ltr">
                                {c.code}
                              </span>
                              <span className="text-caption text-muted">{n(c.label)}</span>
                            </span>
                            {c.used ? (
                              <span className="text-caption text-subtle">{t('اتستخدم', 'Used')}</span>
                            ) : (
                              <button type="button" onClick={() => navigator.clipboard?.writeText(c.code)} className="flex items-center gap-1 text-caption font-bold text-volt">
                                <Copy size={13} /> {t('نسخ', 'Copy')}
                              </button>
                            )}
                          </motion.li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}

              {tab === 'orders' &&
                (orders.length === 0 ? (
                  <Empty icon={<Package size={20} />} title={t('مفيش طلبات لسه', 'No orders yet')} action={<Link href="/shop" className="btn-volt">{t('تسوق', 'Shop')}</Link>} />
                ) : (
                  <ul className="space-y-2">
                    {orders.map((o) => (
                      <li key={o.id}>
                        <Link href={`/order/${o.id}`} className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-4 transition-colors hover:border-volt/60">
                          <span>
                            <span className="num block text-[1.05rem]" dir="ltr">
                              {o.id}
                            </span>
                            <span className="text-caption text-muted">
                              {date(o.createdAt)} · {money(o.total)} · +{o.points} {t('نقطة', 'pts')}
                            </span>
                          </span>
                          <Pill tone={ORDER_STATUS[o.status].tone}>{n(ORDER_STATUS[o.status].label)}</Pill>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ))}

              {tab === 'challenges' &&
                (parts.length === 0 ? (
                  <Empty icon={<Trophy size={20} />} title={t('مش مشترك في تحديات', 'No challenges yet')} action={<Link href="/challenges" className="btn-volt">{t('شوف التحديات', 'See challenges')}</Link>} />
                ) : (
                  <ul className="space-y-2">
                    {parts.map((p) => {
                      const c = s.challenges.find((x) => x.id === p.cid);
                      if (!c) return null;
                      const st = challengeStatus(c);
                      const rank = leaderboard(c, s.parts).findIndex((x) => x.id === p.id) + 1;
                      return (
                        <li key={p.id}>
                          <Link href={`/challenges/${c.id}`} className="flex items-center gap-4 rounded-2xl border border-line bg-surface p-4 transition-colors hover:border-volt/60">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={c.cover} alt="" className="h-14 w-14 rounded-xl bg-raised object-cover" />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate font-bold">{n(c.title)}</span>
                              <Pill tone={CH_STATUS[st].tone} className="mt-1">
                                {n(CH_STATUS[st].label)}
                              </Pill>
                            </span>
                            <span className="text-end">
                              <span className="num block text-[1.3rem] text-volt" dir="ltr">
                                {c.kind === 'draw' ? scoreOf(c, p) : rank > 0 ? `#${rank}` : '—'}
                              </span>
                              <span className="text-caption text-muted">{c.kind === 'draw' ? t('فرصة', 'entries') : t('ترتيبك', 'rank')}</span>
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                ))}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
