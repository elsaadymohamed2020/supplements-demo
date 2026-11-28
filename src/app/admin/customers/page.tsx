'use client';

import { Suspense, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { ChevronDown, Dumbbell, MapPin, MessageCircle, Phone, ShoppingBag, Ticket, Trophy, Users } from 'lucide-react';
import { GOVERNORATES } from '@/config/brand';
import { useLang } from '@/context/LangContext';
import { TIERS, tierOf } from '@/data/content';
import { CH_STATUS } from '@/lib/labels';
import { cn } from '@/lib/utils';
import { challengeStatus, scoreOf, useStore } from '@/store/store';
import type { Member } from '@/store/types';
import { Avatar, Empty, Pill, Sheet } from '@/components/ui';
import { Meter } from '@/components/admin/charts';
import { counts, couponValue, memberName, waLink } from '@/components/admin/format';
import { CountTabs, fadeUp, Ltr, OrderPill, PageHead, PageSkeleton, SearchBox, Stat } from '@/components/admin/kit';

type TierId = (typeof TIERS)[number]['id'];
type Sort = 'spent' | 'orders' | 'points' | 'recent';
type Row = { m: Member; orders: number; spent: number; last?: string; challenges: number; tier: (typeof TIERS)[number] };

export default function CustomersPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Customers />
    </Suspense>
  );
}

function TierTag({ lifetime }: { lifetime: number }) {
  const { n } = useLang();
  const tr = tierOf(lifetime);
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-[0.7rem] font-bold" style={{ color: tr.color, background: `${tr.color}1a`, boxShadow: `inset 0 0 0 1px ${tr.color}40` }}>
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: tr.color }} />
      {n(tr.name)}
    </span>
  );
}

function Customers() {
  const sp = useSearchParams();
  const router = useRouter();
  const openId = sp.get('m');
  const { ready, s } = useStore();
  const { t, n, money, num, lang } = useLang();
  const [q, setQ] = useState('');
  const [tier, setTier] = useState<'all' | TierId>('all');
  const [sort, setSort] = useState<Sort>('spent');
  const [limit, setLimit] = useState(30);

  const rows = useMemo<Row[]>(() => {
    if (!ready) return [];
    const st = new Map<string, { orders: number; spent: number; last?: string }>();
    s.orders.forEach((o) => {
      if (!counts(o)) return;
      const r = st.get(o.mid) ?? { orders: 0, spent: 0 };
      r.orders += 1;
      r.spent += o.total;
      if (!r.last || o.createdAt > r.last) r.last = o.createdAt;
      st.set(o.mid, r);
    });
    const ch = new Map<string, Set<string>>();
    s.parts.forEach((p) => {
      const set = ch.get(p.mid) ?? new Set<string>();
      set.add(p.cid);
      ch.set(p.mid, set);
    });
    return s.members.map((m) => ({ m, orders: st.get(m.id)?.orders ?? 0, spent: st.get(m.id)?.spent ?? 0, last: st.get(m.id)?.last, challenges: ch.get(m.id)?.size ?? 0, tier: tierOf(m.lifetime) }));
  }, [ready, s.orders, s.members, s.parts]);

  if (!ready) return <PageSkeleton />;

  const k = q.trim().toLowerCase();
  const digits = k.replace(/\D/g, '');
  const searched = rows.filter((r) => !k || r.m.name.includes(k) || (r.m.nameEn ?? '').toLowerCase().includes(k) || (digits.length >= 3 && r.m.phone.includes(digits)));
  const list = searched
    .filter((r) => tier === 'all' || r.tier.id === tier)
    .sort((a, b) => (sort === 'spent' ? b.spent - a.spent : sort === 'orders' ? b.orders - a.orders : sort === 'points' ? b.m.points - a.m.points : b.m.joinedAt.localeCompare(a.m.joinedAt)));
  const open = (id: string) => router.push(`/admin/customers?m=${id}`, { scroll: false });
  const buyers = rows.filter((r) => r.orders > 0);

  return (
    <>
      <PageHead
        eyebrow={
          <>
            <Users size={13} /> {t('المتجر', 'Store')}
          </>
        }
        title={t('العملاء', 'Customers')}
        sub={t('الأعضاء ونقاطهم ومستواهم وتحدياتهم', 'Members, their points, tier and challenges')}
      />

      <motion.div {...fadeUp(1)} className="mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Stat label={t('عضو', 'Members')} value={num(rows.length)} Icon={Users} />
        <Stat label={t('اشتروا', 'Buyers')} value={num(buyers.length)} Icon={ShoppingBag} tone="volt" />
        <Stat label={t('متوسط الإنفاق', 'Avg. spend')} value={money(buyers.length ? buyers.reduce((a, r) => a + r.spent, 0) / buyers.length : 0)} />
        <Stat label={t('في تحديات', 'In challenges')} value={num(rows.filter((r) => r.challenges > 0).length)} Icon={Trophy} tone="ok" />
      </motion.div>

      <motion.div {...fadeUp(2)} className="mb-3 flex flex-col gap-3 sm:flex-row">
        <SearchBox value={q} onChange={(v) => (setQ(v), setLimit(30))} placeholder={t('دوّر بالاسم أو الموبايل', 'Search by name or phone')} className="flex-1" />
        <label className="relative sm:w-52">
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="field h-11 appearance-none py-0 pe-9 text-small">
            <option value="spent">{t('الأعلى إنفاقًا', 'Top spenders')}</option>
            <option value="orders">{t('الأكتر طلبات', 'Most orders')}</option>
            <option value="points">{t('الأكتر نقاط', 'Most points')}</option>
            <option value="recent">{t('الأحدث انضمامًا', 'Newest members')}</option>
          </select>
          <ChevronDown size={15} className="pointer-events-none absolute end-3.5 top-1/2 -translate-y-1/2 text-subtle" />
        </label>
      </motion.div>
      <motion.div {...fadeUp(3)} className="mb-4">
        <CountTabs<'all' | TierId>
          id="tier"
          value={tier}
          onChange={(v) => (setTier(v), setLimit(30))}
          items={[{ k: 'all' as const, label: t('الكل', 'All'), count: searched.length }, ...TIERS.map((x) => ({ k: x.id, label: n(x.name), count: searched.filter((r) => r.tier.id === x.id).length }))]}
        />
      </motion.div>

      {list.length === 0 ? (
        <Empty icon={<Users size={20} />} title={t('مفيش عملاء بالشكل ده', 'No customers match')} />
      ) : (
        <>
          <motion.div {...fadeUp(4)} className="card hidden overflow-hidden md:block">
            <div className="slim-scroll overflow-x-auto">
              <table className="w-full min-w-[820px] text-small">
                <thead>
                  <tr className="border-b border-line text-caption text-subtle">
                    <th className="px-4 py-3 text-start font-semibold">{t('العضو', 'Member')}</th>
                    <th className="px-3 py-3 text-start font-semibold">{t('المحافظة', 'Governorate')}</th>
                    <th className="px-3 py-3 text-start font-semibold">{t('طلبات', 'Orders')}</th>
                    <th className="px-3 py-3 text-start font-semibold">{t('إجمالي الإنفاق', 'Total spent')}</th>
                    <th className="px-3 py-3 text-start font-semibold">{t('النقاط', 'Points')}</th>
                    <th className="px-3 py-3 text-start font-semibold">{t('المستوى', 'Tier')}</th>
                    <th className="px-4 py-3 text-start font-semibold">{t('تحديات', 'Challenges')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {list.slice(0, limit).map((r) => (
                    <tr key={r.m.id} onClick={() => open(r.m.id)} className={cn('cursor-pointer transition-colors hover:bg-raised/60', openId === r.m.id && 'bg-raised')}>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <Avatar m={{ name: memberName(r.m, lang), hue: r.m.hue }} size={34} />
                          <div className="min-w-0">
                            <div className="max-w-[200px] truncate font-semibold text-ink">{memberName(r.m, lang)}</div>
                            <Ltr className="text-caption text-subtle">{r.m.phone}</Ltr>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-muted">{n(GOVERNORATES[r.m.gov] ?? GOVERNORATES[0])}</td>
                      <td className="num px-3 py-2.5 text-ink">{num(r.orders)}</td>
                      <td className="num px-3 py-2.5 text-ink">{money(r.spent)}</td>
                      <td className="num px-3 py-2.5 text-volt">{num(r.m.points)}</td>
                      <td className="px-3 py-2.5">
                        <TierTag lifetime={r.m.lifetime} />
                      </td>
                      <td className="num px-4 py-2.5 text-muted">{num(r.challenges)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>

          <ul className="space-y-2 md:hidden">
            {list.slice(0, limit).map((r, i) => (
              <motion.li key={r.m.id} {...fadeUp(i)}>
                <button type="button" onClick={() => open(r.m.id)} className="card flex w-full items-center gap-3 p-3 text-start active:bg-raised">
                  <Avatar m={{ name: memberName(r.m, lang), hue: r.m.hue }} size={40} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-small font-semibold text-ink">{memberName(r.m, lang)}</span>
                      <TierTag lifetime={r.m.lifetime} />
                    </div>
                    <div className="truncate text-caption text-subtle">
                      {n(GOVERNORATES[r.m.gov] ?? GOVERNORATES[0])} · {t(`${num(r.orders)} طلب`, `${num(r.orders)} orders`)} · {t(`${num(r.challenges)} تحدي`, `${num(r.challenges)} challenges`)}
                    </div>
                  </div>
                  <div className="shrink-0 text-end">
                    <div className="num text-small text-ink">{money(r.spent)}</div>
                    <div className="num text-caption text-volt">
                      {num(r.m.points)} {t('نقطة', 'pts')}
                    </div>
                  </div>
                </button>
              </motion.li>
            ))}
          </ul>
          {list.length > limit && (
            <div className="mt-5 text-center">
              <button type="button" onClick={() => setLimit((v) => v + 30)} className="btn-ghost">
                {t('اعرض أكتر', 'Show more')}
              </button>
            </div>
          )}
        </>
      )}

      <MemberSheet id={openId} onClose={() => router.replace('/admin/customers', { scroll: false })} />
    </>
  );
}

function MemberSheet({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { ready, s, memberById } = useStore();
  const { t, n, money, num, date, lang } = useLang();
  const m = ready && id ? memberById(id) : undefined;

  const orders = m ? s.orders.filter((o) => o.mid === m.id) : [];
  const live = orders.filter(counts);
  const parts = m ? s.parts.filter((p) => p.mid === m.id) : [];
  const coupons = m ? s.coupons.filter((c) => c.mid === m.id) : [];
  const tr = m ? tierOf(m.lifetime) : TIERS[0];
  const nextTier = TIERS.find((x) => x.min > (m?.lifetime ?? 0));

  return (
    <Sheet
      open={!!m}
      onClose={onClose}
      wide
      title={t('ملف العميل', 'Customer profile')}
      footer={
        m ? (
          <div className="flex gap-2">
            <a href={waLink(m.phone, `أهلاً ${m.name} 👋 معاك فريق فورمتك.`)} target="_blank" rel="noopener noreferrer" className="btn h-11 flex-1 bg-wa/15 py-0 text-wa hover:bg-wa/25">
              <MessageCircle size={16} /> {t('واتساب', 'WhatsApp')}
            </a>
            <a href={`tel:${m.phone}`} className="btn-ghost h-11 flex-1 py-0">
              <Phone size={16} /> {t('اتصال', 'Call')}
            </a>
          </div>
        ) : undefined
      }
    >
      {m && (
        <div className="space-y-6">
          <div className="flex items-center gap-3.5">
            <Avatar m={{ name: memberName(m, lang), hue: m.hue }} size={58} />
            <div className="min-w-0">
              <div className="truncate text-[1.15rem] font-bold text-ink">{memberName(m, lang)}</div>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-muted">
                <Ltr>{m.phone}</Ltr>
                <span className="inline-flex items-center gap-1">
                  <MapPin size={11} /> {n(GOVERNORATES[m.gov] ?? GOVERNORATES[0])}
                </span>
                {m.gym && (
                  <span className="inline-flex items-center gap-1">
                    <Dumbbell size={11} /> {m.gym}
                  </span>
                )}
              </div>
              <div className="mt-1 text-caption text-subtle">
                {t('عضو من', 'Member since')} {date(m.joinedAt, { day: 'numeric', month: 'short', year: 'numeric' })}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <Stat label={t('طلبات', 'Orders')} value={num(live.length)} />
            <Stat label={t('إجمالي الإنفاق', 'Spent')} value={money(live.reduce((a, o) => a + o.total, 0))} tone="volt" />
            <Stat label={t('نقاط متاحة', 'Points')} value={num(m.points)} tone="ok" />
            <Stat label={t('تحديات', 'Challenges')} value={num(new Set(parts.map((p) => p.cid)).size)} />
          </div>

          <div className="rounded-2xl border border-line p-4">
            <div className="flex items-center justify-between gap-2">
              <TierTag lifetime={m.lifetime} />
              <span className="num text-caption text-subtle">
                {num(m.lifetime)} {t('نقطة طول العمر', 'lifetime pts')}
              </span>
            </div>
            <Meter className="mt-3" value={m.lifetime - tr.min} max={(nextTier?.min ?? m.lifetime) - tr.min || 1} color={tr.color} />
            <p className="mt-2 text-caption text-muted">
              {nextTier ? t(`فاضل ${num(nextTier.min - m.lifetime)} نقطة ويوصل ${nextTier.name.ar}`, `${num(nextTier.min - m.lifetime)} pts to ${nextTier.name.en}`) : t('أعلى مستوى 🏆', 'Top tier 🏆')} · {n(tr.perks)}
            </p>
          </div>

          <section>
            <h3 className="mb-2.5 text-small font-bold text-muted">{t('الطلبات', 'Orders')}</h3>
            {orders.length ? (
              <ul className="divide-y divide-line rounded-2xl border border-line">
                {orders.slice(0, 12).map((o) => (
                  <li key={o.id}>
                    <Link href={`/admin/orders?id=${o.id}`} className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-raised/60">
                      <div className="min-w-0 flex-1">
                        <Ltr className="text-small font-semibold text-ink">{o.id}</Ltr>
                        <div className="text-caption text-subtle">{date(o.createdAt)}</div>
                      </div>
                      <OrderPill status={o.status} />
                      <span className="num w-24 shrink-0 text-end text-small text-ink">{money(o.total)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-2xl border border-dashed border-line-strong py-5 text-center text-small text-muted">{t('لسه مطلبش حاجة', 'No orders yet')}</p>
            )}
          </section>

          <section>
            <h3 className="mb-2.5 text-small font-bold text-muted">{t('التحديات', 'Challenges')}</h3>
            {parts.length ? (
              <ul className="space-y-2">
                {parts.map((p) => {
                  const c = s.challenges.find((x) => x.id === p.cid);
                  if (!c) return null;
                  const st = challengeStatus(c);
                  const won = c.winners?.includes(m.id);
                  return (
                    <li key={p.id}>
                      <Link href={`/admin/challenges?c=${c.id}`} className="flex items-center gap-3 rounded-2xl border border-line bg-inset px-3.5 py-2.5 hover:border-volt/40">
                        <Trophy size={16} className={won ? 'text-volt' : 'text-subtle'} />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-small font-semibold text-ink">{n(c.title)}</div>
                          <div className="text-caption text-subtle">
                            {t('النتيجة', 'Score')} <span className="num text-muted">{num(scoreOf(c, p))}</span> · {t('نقاط', 'pts')} <span className="num text-muted">{num(p.points)}</span>
                          </div>
                        </div>
                        {won ? <Pill tone="volt">{t('فايز', 'Winner')}</Pill> : <Pill tone={CH_STATUS[st].tone}>{n(CH_STATUS[st].label)}</Pill>}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="rounded-2xl border border-dashed border-line-strong py-5 text-center text-small text-muted">{t('مشتركش في تحديات لسه', 'Not in any challenge yet')}</p>
            )}
          </section>

          <section>
            <h3 className="mb-2.5 text-small font-bold text-muted">{t('الكوبونات', 'Coupons')}</h3>
            {coupons.length ? (
              <ul className="space-y-2">
                {coupons.map((c) => (
                  <li key={c.code} className="flex items-center gap-3 rounded-2xl border border-dashed border-line-strong px-3.5 py-2.5">
                    <Ticket size={15} className="text-volt" />
                    <div className="min-w-0 flex-1">
                      <Ltr className="text-small font-semibold text-ink">{c.code}</Ltr>
                      <div className="truncate text-caption text-subtle">{n(c.label)}</div>
                    </div>
                    <span className="num shrink-0 text-caption text-muted">{couponValue(c, money, t)}</span>
                    <Pill tone={c.used ? 'mute' : 'ok'}>{c.used ? t('اتستخدم', 'Used') : t('متاح', 'Active')}</Pill>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-2xl border border-dashed border-line-strong py-5 text-center text-small text-muted">{t('مفيش كوبونات', 'No coupons')}</p>
            )}
          </section>
        </div>
      )}
    </Sheet>
  );
}
