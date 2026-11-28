'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { BadgeCheck, Banknote, ChevronDown, CircleCheck, Copy, Hourglass, MessageCircle, Receipt, ShieldCheck, Undo2, Wallet, X } from 'lucide-react';
import { PAY_ACCOUNTS } from '@/config/brand';
import { useLang } from '@/context/LangContext';
import { PAY_METHOD, PAY_STATUS } from '@/lib/labels';
import { cn, EASE } from '@/lib/utils';
import { useStore, type Order } from '@/store/store';
import type { PayMethod, PayStatus } from '@/store/types';
import { Empty, useToast } from '@/components/ui';
import { ago, sumBy, waLink } from '@/components/admin/format';
import { waMessage } from '@/components/admin/OrderSheet';
import { Confirm, CountTabs, fadeUp, Kpi, Ltr, MethodTag, PageHead, PageSkeleton, Panel, PayPill, SearchBox } from '@/components/admin/kit';

const METHODS = Object.keys(PAY_METHOD) as PayMethod[];
const PSTATUS = Object.keys(PAY_STATUS) as PayStatus[];

export default function PaymentsPage() {
  const { ready, s, setPayStatus, setOrderStatus } = useStore();
  const { t, n, money, num, date } = useLang();
  const toast = useToast();
  const [method, setMethod] = useState<'all' | PayMethod>('all');
  const [pstatus, setPstatus] = useState<'all' | PayStatus>('all');
  const [q, setQ] = useState('');
  const [limit, setLimit] = useState(25);
  const [reject, setReject] = useState<Order | null>(null);

  const agg = useMemo(() => {
    if (!ready) return null;
    const byStatus = (st: PayStatus) => s.orders.filter((o) => o.pay.status === st);
    const collected = byStatus('paid');
    const awaiting = byStatus('awaiting');
    const cod = s.orders.filter((o) => o.pay.status === 'cod' && o.status !== 'cancelled');
    const refunded = byStatus('refunded');
    const fawry = s.orders.filter((o) => o.pay.method === 'fawry' && o.pay.status === 'unpaid' && o.status !== 'cancelled');
    const byMethod = METHODS.map((m) => {
      const rows = s.orders.filter((o) => o.pay.method === m && o.status !== 'cancelled');
      return {
        m,
        count: rows.length,
        paid: sumBy(rows.filter((o) => o.pay.status === 'paid'), (o) => o.total),
        open: sumBy(rows.filter((o) => o.pay.status !== 'paid' && o.pay.status !== 'refunded'), (o) => o.total),
      };
    });
    return { collected, awaiting, cod, refunded, fawry, byMethod };
  }, [ready, s.orders]);

  if (!ready || !agg) return <PageSkeleton />;

  const queue = agg.awaiting.filter((o) => o.pay.method === 'instapay' || o.pay.method === 'vodafone');
  const k = q.trim().toLowerCase();
  const tx = s.orders.filter(
    (o) =>
      (method === 'all' || o.pay.method === method) &&
      (pstatus === 'all' || o.pay.status === pstatus) &&
      (!k || o.id.toLowerCase().includes(k) || o.name.toLowerCase().includes(k) || (o.pay.ref ?? '').toLowerCase().includes(k)),
  );
  const maxMethod = Math.max(...agg.byMethod.map((x) => x.paid + x.open), 1);
  const copy = (v: string) => {
    navigator.clipboard?.writeText(v).catch(() => {});
    toast(t('اتنسخ', 'Copied'));
  };

  return (
    <>
      <PageHead
        eyebrow={
          <>
            <Wallet size={13} /> {t('المتجر', 'Store')}
          </>
        }
        title={t('المدفوعات', 'Payments')}
        sub={t('التحصيل والتحويلات اللي مستنية تأكيد', 'Collections and transfers waiting for verification')}
      />

      <motion.div {...fadeUp(1)} className="mb-4 flex items-start gap-3 rounded-2xl border border-info/25 bg-info/[0.06] px-4 py-3 text-small text-info">
        <ShieldCheck size={17} className="mt-0.5 shrink-0" />
        <span>{t('ده ديمو: كل المدفوعات تجريبية ومفيش أي فلوس بتتخصم أو بتتحوّل فعليًا.', 'This is a demo: every payment is mocked and nothing is ever charged or transferred.')}</span>
      </motion.div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Kpi hero i={1} Icon={CircleCheck} label={t('اتحصّل', 'Collected')} value={sumBy(agg.collected, (o) => o.total)} format={money} hint={t(`${num(agg.collected.length)} عملية`, `${num(agg.collected.length)} payments`)} />
        <Kpi i={2} Icon={Hourglass} label={t('مستني تأكيد', 'Awaiting check')} value={sumBy(agg.awaiting, (o) => o.total)} format={money} hint={t(`${num(agg.awaiting.length)} تحويل`, `${num(agg.awaiting.length)} transfers`)} />
        <Kpi i={3} Icon={Banknote} label={t('كاش مع المندوب', 'COD to collect')} value={sumBy(agg.cod, (o) => o.total)} format={money} hint={t(`${num(agg.cod.length)} طلب`, `${num(agg.cod.length)} orders`)} />
        <Kpi i={4} Icon={Undo2} label={t('مسترد', 'Refunded')} value={sumBy(agg.refunded, (o) => o.total)} format={money} hint={t(`${num(agg.refunded.length)} عملية`, `${num(agg.refunded.length)} refunds`)} />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-5">
        {/* verification queue */}
        <Panel
          i={5}
          className="xl:col-span-3"
          title={t('تحويلات محتاجة تأكيد', 'Transfers to verify')}
          sub={t('إنستاباي وفودافون كاش: طابق الرقم المرجعي والمبلغ مع التطبيق', 'InstaPay & Vodafone Cash: match the reference and amount in your app')}
          action={<span className="num rounded-full bg-warn/10 px-2.5 py-1 text-small text-warn">{queue.length}</span>}
        >
          {queue.length ? (
            <ul className="grid grid-cols-1 gap-2.5 lg:grid-cols-2">
              <AnimatePresence initial={false}>
                {queue.map((o) => (
                  <motion.li key={o.id} layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ duration: 0.3, ease: EASE }} className="min-w-0 rounded-2xl border border-line bg-inset p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <MethodTag method={o.pay.method} full className="font-semibold" />
                        <Link href={`/admin/orders?id=${o.id}`} className="mt-0.5 block truncate text-caption text-subtle hover:text-ink">
                          <Ltr>{o.id}</Ltr> · {o.name}
                        </Link>
                      </div>
                      <div className="shrink-0 text-end">
                        <div className="num text-[1.3rem] leading-none text-ink">{money(o.total)}</div>
                        <div className="mt-1 text-[0.68rem] text-subtle">{ago(o.createdAt, t)}</div>
                      </div>
                    </div>
                    <div className="mt-3 grid grid-cols-1 gap-1.5 rounded-xl bg-surface p-2.5 text-caption">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-subtle">{t('الرقم المرجعي', 'Reference')}</span>
                        {o.pay.ref ? (
                          <button type="button" onClick={() => copy(o.pay.ref!)} className="inline-flex items-center gap-1 text-ink hover:text-volt">
                            <Ltr>{o.pay.ref}</Ltr> <Copy size={11} />
                          </button>
                        ) : (
                          <span className="text-subtle">—</span>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-subtle">{t('على حساب', 'To')}</span>
                        <Ltr className="truncate text-muted">{o.pay.method === 'instapay' ? PAY_ACCOUNTS.instapay : PAY_ACCOUNTS.vodafone}</Ltr>
                      </div>
                    </div>
                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setPayStatus(o.id, 'paid');
                          toast(t(`تحويل ${o.id} اتأكد ✅`, `Transfer ${o.id} verified ✅`));
                        }}
                        className="btn-volt h-10 flex-1 py-0 text-[0.82rem]"
                      >
                        <BadgeCheck size={15} /> {t('تأكيد', 'Verify')}
                      </button>
                      <button type="button" onClick={() => setReject(o)} className="btn h-10 border border-red/30 px-4 py-0 text-[0.82rem] text-red hover:bg-red/10">
                        <X size={15} /> {t('رفض', 'Reject')}
                      </button>
                    </div>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          ) : (
            <Empty icon={<CircleCheck size={20} />} title={t('مفيش تحويلات مستنية', 'No transfers waiting')} sub={t('أي طلب بإنستاباي أو فودافون كاش من المتجر هيظهر هنا.', 'InstaPay or Vodafone Cash orders from the store show up here.')} />
          )}
        </Panel>

        <div className="space-y-4 xl:col-span-2">
          {/* by method */}
          <Panel i={6} title={t('حسب طريقة الدفع', 'By method')} sub={t('اتحصّل مقابل لسه مفتوح', 'Collected vs still open')}>
            <ul className="space-y-3.5">
              {agg.byMethod.map((r) => (
                <li key={r.m}>
                  <div className="mb-1.5 flex items-center justify-between gap-2 text-small">
                    <MethodTag method={r.m} full />
                    <span className="num shrink-0 text-caption text-subtle">{num(r.count)}</span>
                  </div>
                  <div className="flex h-2 overflow-hidden rounded-full bg-raised">
                    <motion.span className="h-full" style={{ background: PAY_METHOD[r.m].color }} initial={{ width: 0 }} animate={{ width: `${(r.paid / maxMethod) * 100}%` }} transition={{ duration: 0.9, ease: EASE }} />
                    <motion.span className="h-full opacity-35" style={{ background: PAY_METHOD[r.m].color }} initial={{ width: 0 }} animate={{ width: `${(r.open / maxMethod) * 100}%` }} transition={{ duration: 0.9, ease: EASE, delay: 0.15 }} />
                  </div>
                  <div className="mt-1 flex justify-between gap-2 text-[0.7rem]">
                    <span className="num text-muted">{money(r.paid)}</span>
                    {r.open > 0 && <span className="num text-subtle">{t('مفتوح', 'open')} {money(r.open)}</span>}
                  </div>
                </li>
              ))}
            </ul>
          </Panel>

          {/* fawry unpaid */}
          <Panel i={7} title={t('أكواد فوري لسه مادفعتش', 'Unpaid Fawry codes')} action={<span className="num rounded-full bg-red/10 px-2.5 py-1 text-small text-red">{agg.fawry.length}</span>}>
            {agg.fawry.length ? (
              <ul className="space-y-2">
                {agg.fawry.map((o) => (
                  <li key={o.id} className="flex items-center gap-3 rounded-2xl border border-line bg-inset p-2.5">
                    <div className="min-w-0 flex-1">
                      <Link href={`/admin/orders?id=${o.id}`} className="block truncate text-small font-semibold text-ink hover:text-volt">
                        {o.name}
                      </Link>
                      <div className="flex items-center gap-1.5 text-caption text-subtle">
                        <Ltr>{o.pay.ref}</Ltr> · <span className="num">{money(o.total)}</span>
                      </div>
                    </div>
                    <a href={waLink(o.phone, waMessage(o))} target="_blank" rel="noopener noreferrer" aria-label={t('فكّره على واتساب', 'Remind on WhatsApp')} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-wa/15 text-wa hover:bg-wa/25">
                      <MessageCircle size={15} />
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setPayStatus(o.id, 'paid');
                        toast(t('اتسجل كمدفوع', 'Marked as paid'));
                      }}
                      className="btn-dark h-9 shrink-0 px-3 py-0 text-[0.76rem]"
                    >
                      {t('اتدفع', 'Paid')}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-4 text-center text-small text-muted">{t('كل أكواد فوري اتدفعت 👌', 'Every Fawry code is paid 👌')}</p>
            )}
          </Panel>
        </div>
      </div>

      {/* transactions */}
      <Panel i={8} className="mt-4" title={t('كل العمليات', 'All transactions')} sub={t(`${num(tx.length)} عملية`, `${num(tx.length)} transactions`)}>
        <div className="mb-3 flex flex-col gap-3 lg:flex-row">
          <SearchBox value={q} onChange={(v) => (setQ(v), setLimit(25))} placeholder={t('رقم الطلب أو الاسم أو المرجع', 'Order id, name or reference')} className="flex-1" />
          <label className="relative lg:w-56">
            <select value={pstatus} onChange={(e) => (setPstatus(e.target.value as 'all' | PayStatus), setLimit(25))} className="field h-11 appearance-none py-0 pe-9 text-small">
              <option value="all">{t('كل الحالات', 'All statuses')}</option>
              {PSTATUS.map((p) => (
                <option key={p} value={p}>
                  {n(PAY_STATUS[p].label)}
                </option>
              ))}
            </select>
            <ChevronDown size={15} className="pointer-events-none absolute end-3.5 top-1/2 -translate-y-1/2 text-subtle" />
          </label>
        </div>
        <div className="mb-4">
          <CountTabs<'all' | PayMethod>
            id="pay-method"
            value={method}
            onChange={(v) => (setMethod(v), setLimit(25))}
            items={[{ k: 'all' as const, label: t('الكل', 'All') }, ...METHODS.map((m) => ({ k: m, label: n(PAY_METHOD[m].short) }))]}
          />
        </div>
        {tx.length ? (
          <ul className="divide-y divide-line">
            {tx.slice(0, limit).map((o) => (
              <li key={o.id}>
                <Link href={`/admin/orders?id=${o.id}`} className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-raised/60">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ background: `${PAY_METHOD[o.pay.method].color}22`, color: PAY_METHOD[o.pay.method].color }}>
                    <Receipt size={15} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-small font-semibold text-ink">{o.name}</span>
                      <span className="hidden text-caption text-subtle sm:inline">
                        <Ltr>{o.id}</Ltr>
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 text-caption text-subtle">
                      <MethodTag method={o.pay.method} className="text-caption text-muted" />
                      {(o.pay.ref || o.pay.last4) && <Ltr>{o.pay.last4 ? `•••• ${o.pay.last4}` : o.pay.ref}</Ltr>}
                      <span>{date(o.createdAt, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</span>
                    </div>
                  </div>
                  <div className="shrink-0 text-end">
                    <div className={cn('num text-small', o.pay.status === 'refunded' ? 'text-subtle line-through' : 'text-ink')}>{money(o.total)}</div>
                    <PayPill status={o.pay.status} className="mt-1" />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="py-8 text-center text-small text-muted">{t('مفيش عمليات بالفلتر ده', 'No transactions for this filter')}</p>
        )}
        {tx.length > limit && (
          <div className="mt-4 text-center">
            <button type="button" onClick={() => setLimit((v) => v + 25)} className="btn-ghost h-10 py-0 text-[0.82rem]">
              {t('اعرض أكتر', 'Show more')}
            </button>
          </div>
        )}
      </Panel>

      <Confirm
        open={!!reject}
        onClose={() => setReject(null)}
        danger
        title={t('رفض التحويل؟', 'Reject this transfer?')}
        body={reject ? t(`الطلب ${reject.id} هيتلغي والمبلغ هيتسجل كمسترد.`, `Order ${reject.id} will be cancelled and marked refunded.`) : ''}
        confirmLabel={t('أيوه، ارفض والغي', 'Reject & cancel')}
        onConfirm={() => {
          if (!reject) return;
          setOrderStatus(reject.id, 'cancelled');
          toast(t('التحويل اترفض والطلب اتلغى', 'Transfer rejected, order cancelled'));
        }}
      />
    </>
  );
}
