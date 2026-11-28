'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Copy, Crown, Gift, Plus, Shuffle, Sparkles, Ticket, Users } from 'lucide-react';
import { useLang } from '@/context/LangContext';
import { REWARDS, TIERS, tierOf } from '@/data/content';
import { cn } from '@/lib/utils';
import { useStore } from '@/store/store';
import type { Coupon, CouponType } from '@/store/types';
import { Avatar, Empty, Modal, Pill, Segmented, useToast } from '@/components/ui';
import { Meter } from '@/components/admin/charts';
import { COUPON_SOURCE, COUPON_TYPE, couponValue, memberName } from '@/components/admin/format';
import { CountTabs, fadeUp, Ltr, PageHead, PageSkeleton, Panel, SearchBox, Stat } from '@/components/admin/kit';

type Src = Coupon['source'];
const SOURCES = Object.keys(COUPON_SOURCE) as Src[];

export default function RewardsPage() {
  const { ready, s, memberById } = useStore();
  const { t, n, money, num, date, lang } = useLang();
  const toast = useToast();
  const [src, setSrc] = useState<'all' | Src>('all');
  const [used, setUsed] = useState<'all' | 'active' | 'used'>('all');
  const [q, setQ] = useState('');
  const [creating, setCreating] = useState(false);
  const [limit, setLimit] = useState(25);

  if (!ready) return <PageSkeleton />;

  const k = q.trim().toUpperCase();
  const base = s.coupons.filter((c) => (used === 'all' || (used === 'used' ? c.used : !c.used)) && (!k || c.code.includes(k) || n(c.label).toUpperCase().includes(k)));
  const list = base.filter((c) => src === 'all' || c.source === src);
  const rewardCoupons = s.coupons.filter((c) => c.source === 'reward');
  const tierCounts = TIERS.map((tr) => s.members.filter((m) => tierOf(m.lifetime).id === tr.id).length);
  const copy = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    toast(t(`اتنسخ ${code}`, `Copied ${code}`));
  };

  return (
    <>
      <PageHead
        eyebrow={
          <>
            <Gift size={13} /> {t('المجتمع', 'Community')}
          </>
        }
        title={t('المكافآت', 'Rewards')}
        sub={t('الكوبونات والنقاط ومستويات العملاء', 'Coupons, points and member tiers')}
        actions={
          <button type="button" onClick={() => setCreating(true)} className="btn-volt h-11 py-0">
            <Plus size={16} strokeWidth={2.6} /> {t('كوبون جديد', 'Create coupon')}
          </button>
        }
      />

      <motion.div {...fadeUp(1)} className="mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Stat label={t('كوبون', 'Coupons')} value={num(s.coupons.length)} Icon={Ticket} />
        <Stat label={t('متاح', 'Active')} value={num(s.coupons.filter((c) => !c.used).length)} Icon={Sparkles} tone="volt" />
        <Stat label={t('اتستخدم', 'Used')} value={num(s.coupons.filter((c) => c.used).length)} />
        <Stat label={t('استبدال نقاط', 'Points redeemed')} value={num(rewardCoupons.length)} Icon={Gift} tone="info" />
      </motion.div>

      {/* coupons */}
      <Panel i={2} title={t('الكوبونات', 'Coupons')} sub={t(`${num(list.length)} كوبون`, `${num(list.length)} coupons`)}>
        <div className="mb-3 flex flex-col gap-3 sm:flex-row">
          <SearchBox value={q} onChange={(v) => (setQ(v), setLimit(25))} placeholder={t('دوّر بالكود', 'Search by code')} className="flex-1" />
          <label className="relative sm:w-44">
            <select value={used} onChange={(e) => setUsed(e.target.value as typeof used)} className="field h-11 appearance-none py-0 pe-9 text-small">
              <option value="all">{t('كل الحالات', 'Any status')}</option>
              <option value="active">{t('متاح', 'Active')}</option>
              <option value="used">{t('اتستخدم', 'Used')}</option>
            </select>
            <ChevronDown size={15} className="pointer-events-none absolute end-3.5 top-1/2 -translate-y-1/2 text-subtle" />
          </label>
        </div>
        <div className="mb-4">
          <CountTabs<'all' | Src>
            id="cp-src"
            value={src}
            onChange={(v) => (setSrc(v), setLimit(25))}
            items={[{ k: 'all' as const, label: t('الكل', 'All'), count: base.length }, ...SOURCES.map((x) => ({ k: x, label: n(COUPON_SOURCE[x].label), count: base.filter((c) => c.source === x).length }))]}
          />
        </div>

        {list.length ? (
          <>
            <div className="slim-scroll -mx-4 hidden overflow-x-auto px-4 sm:-mx-5 sm:px-5 md:block">
              <table className="w-full min-w-[760px] text-small">
                <thead>
                  <tr className="border-b border-line text-caption text-subtle">
                    <th className="py-2.5 text-start font-semibold">{t('الكود', 'Code')}</th>
                    <th className="px-3 py-2.5 text-start font-semibold">{t('النوع', 'Type')}</th>
                    <th className="px-3 py-2.5 text-start font-semibold">{t('القيمة', 'Value')}</th>
                    <th className="px-3 py-2.5 text-start font-semibold">{t('المصدر', 'Source')}</th>
                    <th className="px-3 py-2.5 text-start font-semibold">{t('العضو', 'Member')}</th>
                    <th className="py-2.5 text-start font-semibold">{t('الحالة', 'Status')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {list.slice(0, limit).map((c) => {
                    const m = c.mid ? memberById(c.mid) : undefined;
                    return (
                      <tr key={c.code}>
                        <td className="py-2.5">
                          <button type="button" onClick={() => copy(c.code)} className="group inline-flex items-center gap-1.5 rounded-lg border border-dashed border-line-strong px-2 py-0.5 hover:border-volt">
                            <Ltr className="font-semibold text-ink">{c.code}</Ltr>
                            <Copy size={11} className="text-subtle group-hover:text-volt" />
                          </button>
                          <div className="mt-1 max-w-[220px] truncate text-caption text-subtle">{n(c.label)}</div>
                        </td>
                        <td className="px-3 py-2.5 text-muted">{n(COUPON_TYPE[c.type])}</td>
                        <td className="num px-3 py-2.5 text-ink">
                          {couponValue(c, money, t)}
                          {c.min ? <div className="text-caption text-subtle">{t(`فوق ${money(c.min)}`, `over ${money(c.min)}`)}</div> : null}
                        </td>
                        <td className="px-3 py-2.5">
                          <Pill tone={COUPON_SOURCE[c.source].tone}>{n(COUPON_SOURCE[c.source].label)}</Pill>
                        </td>
                        <td className="px-3 py-2.5">
                          {m ? (
                            <Link href={`/admin/customers?m=${m.id}`} className="flex items-center gap-2 hover:text-volt">
                              <Avatar m={{ name: memberName(m, lang), hue: m.hue }} size={24} />
                              <span className="max-w-[140px] truncate text-ink">{memberName(m, lang)}</span>
                            </Link>
                          ) : (
                            <span className="text-caption text-subtle">{t('عام للكل', 'Public')}</span>
                          )}
                        </td>
                        <td className="py-2.5">
                          <Pill tone={c.used ? 'mute' : 'ok'}>{c.used ? t('اتستخدم', 'Used') : t('متاح', 'Active')}</Pill>
                          <div className="mt-1 text-[0.68rem] text-subtle">{date(c.createdAt)}</div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <ul className="space-y-2 md:hidden">
              {list.slice(0, limit).map((c) => {
                const m = c.mid ? memberById(c.mid) : undefined;
                return (
                  <li key={c.code} className="rounded-2xl border border-line bg-inset p-3">
                    <div className="flex items-center justify-between gap-2">
                      <button type="button" onClick={() => copy(c.code)} className="inline-flex min-w-0 items-center gap-1.5 rounded-lg border border-dashed border-line-strong px-2 py-0.5">
                        <Ltr className="truncate font-semibold text-ink">{c.code}</Ltr>
                        <Copy size={11} className="shrink-0 text-subtle" />
                      </button>
                      <span className="num shrink-0 text-small text-volt">{couponValue(c, money, t)}</span>
                    </div>
                    <div className="mt-1.5 truncate text-caption text-muted">{n(c.label)}</div>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <Pill tone={COUPON_SOURCE[c.source].tone}>{n(COUPON_SOURCE[c.source].label)}</Pill>
                      <Pill tone={c.used ? 'mute' : 'ok'}>{c.used ? t('اتستخدم', 'Used') : t('متاح', 'Active')}</Pill>
                      <span className="truncate text-caption text-subtle">{m ? memberName(m, lang) : t('عام للكل', 'Public')}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
            {list.length > limit && (
              <div className="mt-4 text-center">
                <button type="button" onClick={() => setLimit((v) => v + 25)} className="btn-ghost h-10 py-0 text-[0.82rem]">
                  {t('اعرض أكتر', 'Show more')}
                </button>
              </div>
            )}
          </>
        ) : (
          <Empty icon={<Ticket size={20} />} title={t('مفيش كوبونات بالفلتر ده', 'No coupons for this filter')} />
        )}
      </Panel>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-2">
        {/* rewards catalog */}
        <Panel i={3} title={t('كتالوج المكافآت', 'Rewards catalog')} sub={t('العملاء بيستبدلوا نقاطهم بالحاجات دي', 'What members redeem their points for')}>
          <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {REWARDS.map((r, i) => {
              const red = rewardCoupons.filter((c) => c.type === r.type && c.value === r.value);
              return (
                <motion.li key={r.id} {...fadeUp(i)} className="rounded-2xl border border-line bg-inset p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-volt/10 text-volt">
                      <Gift size={18} />
                    </span>
                    <span className="num rounded-full bg-volt px-2 py-0.5 text-[0.72rem] text-on-volt" dir="ltr">
                      {num(r.cost)} {t('نقطة', 'pts')}
                    </span>
                  </div>
                  <div className="mt-3 truncate text-small font-bold text-ink">{n(r.title)}</div>
                  <div className="mt-1 flex items-center justify-between gap-2 text-caption text-subtle">
                    <span>
                      <span className="num text-ink">{num(red.length)}</span> {t('استبدال', 'redeemed')}
                    </span>
                    <span>
                      <span className="num text-muted">{num(red.filter((c) => c.used).length)}</span> {t('اتستخدم', 'used')}
                    </span>
                  </div>
                </motion.li>
              );
            })}
          </ul>
        </Panel>

        {/* tiers */}
        <Panel i={4} title={t('مستويات العملاء', 'Member tiers')} sub={t('حسب النقاط اللي جمعوها طول الوقت', 'Based on lifetime points')}>
          <ul className="space-y-3">
            {TIERS.map((tr, i) => (
              <motion.li key={tr.id} {...fadeUp(i)} className="rounded-2xl border border-line bg-inset p-3.5">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ background: `${tr.color}22`, color: tr.color }}>
                    <Crown size={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <b className="text-small text-ink">{n(tr.name)}</b>
                      <span className="num text-caption text-subtle" dir="ltr">
                        {num(tr.min)}+ {t('نقطة', 'pts')}
                      </span>
                    </div>
                    <div className="truncate text-caption text-muted">{n(tr.perks)}</div>
                  </div>
                  <div className="shrink-0 text-end">
                    <div className="num text-[1.3rem] leading-none text-ink">{num(tierCounts[i])}</div>
                    <div className="text-[0.66rem] text-subtle">{t('عضو', 'members')}</div>
                  </div>
                </div>
                <Meter className="mt-3" value={tierCounts[i]} max={s.members.length} color={tr.color} />
              </motion.li>
            ))}
          </ul>
          <p className="mt-3 flex items-center gap-1.5 text-caption text-subtle">
            <Users size={12} /> {t(`${num(s.members.length)} عضو إجمالي`, `${num(s.members.length)} members total`)}
          </p>
        </Panel>
      </div>

      <CouponModal open={creating} onClose={() => setCreating(false)} />
    </>
  );
}

/* ---------------- create coupon ---------------- */
const genCode = () => `FT${Math.random().toString(36).slice(2, 7).toUpperCase()}`;

function CouponModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { s, addCoupon } = useStore();
  const { t, n, lang } = useLang();
  const toast = useToast();
  const blank = () => ({ code: genCode(), type: 'percent' as CouponType, value: '10', labelAr: '', labelEn: '', source: 'promo' as Src, mid: '', min: '' });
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
    const code = f.code.trim().toUpperCase();
    const value = f.type === 'ship' ? 0 : Math.round(Number(f.value));
    if (!/^[A-Z0-9-]{3,20}$/.test(code)) return setErr(t('الكود من ٣ لـ ٢٠ حرف إنجليزي أو رقم', 'Code must be 3–20 letters, digits or dashes'));
    if (s.coupons.some((c) => c.code.toUpperCase() === code)) return setErr(t('الكود ده موجود قبل كده', 'That code already exists'));
    if (f.type !== 'ship' && (!Number.isFinite(value) || value <= 0)) return setErr(t('اكتب قيمة صحيحة', 'Enter a valid value'));
    if (f.type === 'percent' && value > 90) return setErr(t('أقصى خصم ٩٠٪', 'Max 90% off'));
    const auto = f.type === 'ship' ? { ar: 'شحن مجاني', en: 'Free delivery' } : f.type === 'percent' ? { ar: `خصم ${value}٪`, en: `${value}% off` } : { ar: `خصم ${value} ج.م`, en: `EGP ${value} off` };
    const min = Math.round(Number(f.min));
    addCoupon({
      code,
      type: f.type,
      value,
      label: { ar: f.labelAr.trim() || auto.ar, en: f.labelEn.trim() || auto.en },
      source: f.source,
      mid: f.mid || undefined,
      min: min > 0 ? min : undefined,
    });
    toast(t(`الكوبون ${code} جاهز 🎟️`, `Coupon ${code} created 🎟️`));
    onClose();
  };

  const members = [...s.members].sort((a, b) => memberName(a, lang).localeCompare(memberName(b, lang)));

  return (
    <Modal open={open} onClose={onClose} title={t('كوبون جديد', 'Create coupon')}>
      <div className="space-y-4">
        <label className="block">
          <span className="label">{t('الكود', 'Code')}</span>
          <div className="flex gap-2">
            <input data-autofocus dir="ltr" value={f.code} onChange={(e) => set('code', e.target.value.toUpperCase().replace(/\s/g, ''))} className="field num flex-1 uppercase" />
            <button type="button" onClick={() => set('code', genCode())} aria-label={t('كود عشوائي', 'Random code')} className="btn-dark h-auto shrink-0 px-4 py-0">
              <Shuffle size={16} />
            </button>
          </div>
        </label>
        <div>
          <span className="label">{t('النوع', 'Type')}</span>
          <Segmented<CouponType> id="cp-type" value={f.type} onChange={(v) => set('type', v)} options={(Object.keys(COUPON_TYPE) as CouponType[]).map((k) => ({ value: k, label: n(COUPON_TYPE[k]) }))} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <AnimatePresence initial={false}>
            {f.type !== 'ship' && (
              <motion.label key="v" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="block min-w-0">
                <span className="label">{f.type === 'percent' ? t('النسبة ٪', 'Percent %') : t('المبلغ (ج.م)', 'Amount (EGP)')}</span>
                <input inputMode="numeric" dir="ltr" value={f.value} onChange={(e) => set('value', e.target.value.replace(/[^\d]/g, ''))} className="field num" />
              </motion.label>
            )}
          </AnimatePresence>
          <label className={cn('block min-w-0', f.type === 'ship' && 'col-span-2')}>
            <span className="label">{t('أقل أوردر (اختياري)', 'Min. order (optional)')}</span>
            <input inputMode="numeric" dir="ltr" value={f.min} onChange={(e) => set('min', e.target.value.replace(/[^\d]/g, ''))} placeholder="0" className="field num" />
          </label>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="label">{t('الوصف بالعربي', 'Label (Arabic)')}</span>
            <input dir="rtl" value={f.labelAr} onChange={(e) => set('labelAr', e.target.value)} placeholder={t('هيتكتب تلقائي لو سبته فاضي', 'Auto-filled if empty')} className="field" />
          </label>
          <label className="block">
            <span className="label">{t('الوصف بالإنجليزي', 'Label (English)')}</span>
            <input dir="ltr" value={f.labelEn} onChange={(e) => set('labelEn', e.target.value)} placeholder="Auto-filled if empty" className="field" />
          </label>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="relative block">
            <span className="label">{t('المصدر', 'Source')}</span>
            <select value={f.source} onChange={(e) => set('source', e.target.value as Src)} className="field appearance-none pe-9">
              {SOURCES.map((x) => (
                <option key={x} value={x}>
                  {n(COUPON_SOURCE[x].label)}
                </option>
              ))}
            </select>
            <ChevronDown size={15} className="pointer-events-none absolute bottom-4 end-3.5 text-subtle" />
          </label>
          <label className="relative block">
            <span className="label">{t('لعضو معيّن (اختياري)', 'For a member (optional)')}</span>
            <select value={f.mid} onChange={(e) => set('mid', e.target.value)} className="field appearance-none pe-9">
              <option value="">{t('عام للكل', 'Public')}</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {memberName(m, lang)}
                </option>
              ))}
            </select>
            <ChevronDown size={15} className="pointer-events-none absolute bottom-4 end-3.5 text-subtle" />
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
            <Ticket size={16} /> {t('اعمل الكوبون', 'Create coupon')}
          </button>
          <button type="button" onClick={onClose} className="btn-ghost">
            {t('إلغاء', 'Cancel')}
          </button>
        </div>
      </div>
    </Modal>
  );
}
