'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, BadgeCheck, Check, CircleCheck, PackagePlus, Receipt, ShoppingBag, Trophy, UserPlus, Wallet, Zap } from 'lucide-react';
import { useLang } from '@/context/LangContext';
import { MIN_STOCK } from '@/data/catalog';
import { CH_KIND, CH_STATUS, PAY_METHOD } from '@/lib/labels';
import { cn, daysBetween, EASE, todayISO } from '@/lib/utils';
import { challengeStatus, useStore } from '@/store/store';
import type { PayMethod } from '@/store/types';
import { Empty, Pill, useToast } from '@/components/ui';
import { Bars, Donut, Meter } from '@/components/admin/charts';
import { ago, counts, dailySeries, lastDays, ordersBetween, pctChange, sumBy, unitsByProduct } from '@/components/admin/format';
import { Kpi, Ltr, MethodTag, NewTag, OrderPill, PageHead, PageSkeleton, Panel, PayPill, Thumb } from '@/components/admin/kit';

export default function OverviewPage() {
  const store = useStore();
  const { ready, s, products, stockOf, setStock, setOrderStatus, setPayStatus, newOrderIds } = store;
  const { t, n, money, num, date } = useLang();
  const toast = useToast();
  const today = todayISO();

  const d = useMemo(() => {
    if (!ready) return null;
    const days14 = lastDays(14, today);
    const series = dailySeries(s.orders, days14);
    const last7 = series.slice(7);
    const prev7 = series.slice(0, 7);
    const rev7 = sumBy(last7, (x) => x.revenue);
    const revPrev = sumBy(prev7, (x) => x.revenue);
    const ord7 = sumBy(last7, (x) => x.orders);
    const ordPrev = sumBy(prev7, (x) => x.orders);
    const aov = ord7 ? rev7 / ord7 : 0;
    const aovPrev = ordPrev ? revPrev / ordPrev : 0;
    const joins = days14.map((iso) => s.members.filter((m) => m.joinedAt === iso).length);
    const new7 = sumBy(joins.slice(7), (x) => x);
    const newPrev = sumBy(joins.slice(0, 7), (x) => x);

    const action = s.orders
      .filter((o) => o.status !== 'cancelled' && (o.status === 'pending' || o.pay.status === 'awaiting'))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const top = Array.from(unitsByProduct(ordersBetween(s.orders, days14[7], today)).entries())
      .sort((a, b) => b[1].units - a[1].units)
      .slice(0, 5);

    const from30 = lastDays(30, today)[0];
    const split = new Map<PayMethod, number>();
    ordersBetween(s.orders, from30, today)
      .filter(counts)
      .forEach((o) => split.set(o.pay.method, (split.get(o.pay.method) ?? 0) + 1));

    const live = s.challenges.filter((c) => challengeStatus(c, today) === 'live');
    return { series, last7, rev7, revPrev, ord7, aov, aovPrev, joins, new7, newPrev, action, top, split, live };
  }, [ready, s, today]);

  if (!ready || !d) return <PageSkeleton cards={5} />;

  const todayRow = d.series[13];
  const yRow = d.series[12];
  const low = products.map((p) => ({ p, q: stockOf(p.id) })).filter((x) => x.q < MIN_STOCK).sort((a, b) => a.q - b.q);
  const topMax = Math.max(...d.top.map(([, v]) => v.units), 1);

  return (
    <>
      <PageHead
        eyebrow={
          <>
            <Zap size={13} /> {t('لوحة التحكم', 'Dashboard')}
          </>
        }
        title={t('نظرة عامة', 'Overview')}
        sub={t('كل اللي بيحصل في المتجر والمجتمع، في صفحة واحدة.', 'Everything happening in the store and the community, on one page.')}
        actions={
          <Link href="/admin/analytics" className="btn-ghost h-10 py-0 text-[0.82rem]">
            {t('التحليلات', 'Analytics')} <ArrowUpRight size={15} className="rtl:-scale-x-100" />
          </Link>
        }
      />

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-5">
        <Kpi
          hero
          i={0}
          className="col-span-2 xl:col-span-1"
          Icon={Wallet}
          label={t('إيراد آخر ٧ أيام', 'Revenue, last 7 days')}
          value={d.rev7}
          format={money}
          delta={pctChange(d.rev7, d.revPrev)}
          deltaLabel={t('عن الأسبوع اللي فات', 'vs prev. 7d')}
          series={d.series.map((x) => x.revenue)}
        />
        <Kpi
          i={1}
          Icon={Receipt}
          label={t('إيراد النهارده', 'Revenue today')}
          value={todayRow.revenue}
          format={money}
          delta={pctChange(todayRow.revenue, yRow.revenue)}
          deltaLabel={t('عن امبارح', 'vs yday')}
          series={d.last7.map((x) => x.revenue)}
        />
        <Kpi
          i={2}
          Icon={ShoppingBag}
          label={t('طلبات النهارده', 'Orders today')}
          value={todayRow.orders}
          format={num}
          delta={pctChange(todayRow.orders, yRow.orders)}
          deltaLabel={t('عن امبارح', 'vs yday')}
          series={d.last7.map((x) => x.orders)}
        />
        <Kpi
          i={3}
          Icon={Receipt}
          label={t('متوسط الطلب', 'Avg. order')}
          value={Math.round(d.aov)}
          format={money}
          delta={pctChange(d.aov, d.aovPrev)}
          deltaLabel={t('٧ أيام', '7d')}
          hint={t(`${num(d.ord7)} طلب في ٧ أيام`, `${num(d.ord7)} orders in 7d`)}
        />
        <Kpi
          i={4}
          Icon={UserPlus}
          label={t('أعضاء جدد', 'New members')}
          value={d.new7}
          format={num}
          delta={pctChange(d.new7, d.newPrev)}
          deltaLabel={t('٧ أيام', '7d')}
          hint={t(`${num(s.members.length)} عضو إجمالي`, `${num(s.members.length)} members total`)}
          series={d.joins}
        />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
        {/* revenue chart */}
        <Panel
          i={5}
          className="xl:col-span-2"
          title={t('الإيراد آخر ١٤ يوم', 'Revenue, last 14 days')}
          sub={t('من غير الطلبات الملغية', 'Excluding cancelled orders')}
          action={
            <div className="text-end">
              <div className="num text-[1.2rem] leading-none text-ink">{money(d.rev7 + d.revPrev)}</div>
              <div className="mt-1 text-caption text-subtle">{t('إجمالي ١٤ يوم', '14-day total')}</div>
            </div>
          }
        >
          <Bars
            height={240}
            format={money}
            data={d.series.map((x, i) => ({
              key: x.iso,
              value: x.revenue,
              hi: x.iso === today,
              tick: i % 2 === 1 || x.iso === today ? date(x.iso, { day: 'numeric' }) : '',
              title: date(x.iso, { weekday: 'long', day: 'numeric', month: 'short' }),
              lines: [t(`${num(x.orders)} طلب`, `${num(x.orders)} orders`)],
            }))}
          />
        </Panel>

        {/* needs action */}
        <Panel
          i={6}
          title={t('محتاج تتصرف فيه', 'Needs action')}
          sub={t('طلبات جديدة وتحويلات مستنية تأكيد', 'New orders and transfers to verify')}
          action={<span className="num rounded-full bg-warn/10 px-2.5 py-1 text-small text-warn">{d.action.length}</span>}
          bodyClass="-mx-1"
        >
          {d.action.length ? (
            <ul className="slim-scroll max-h-[300px] space-y-1.5 overflow-y-auto px-1">
              <AnimatePresence initial={false}>
                {d.action.slice(0, 12).map((o) => {
                  const awaiting = o.pay.status === 'awaiting';
                  return (
                    <motion.li key={o.id} layout initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, height: 0, marginTop: 0 }} transition={{ duration: 0.3, ease: EASE }} className="overflow-hidden">
                      <div className={cn('flex items-center gap-3 rounded-2xl border bg-inset p-2.5', newOrderIds.includes(o.id) ? 'border-volt/50' : 'border-line')}>
                        <Link href={`/admin/orders?id=${o.id}`} className="min-w-0 flex-1">
                          <span className="flex items-center gap-1.5">
                            <b className="truncate text-small text-ink">{o.name}</b>
                            {newOrderIds.includes(o.id) && <NewTag />}
                          </span>
                          <span className="block truncate text-caption text-subtle">
                            <Ltr>{o.id}</Ltr> · <span className="num text-muted">{money(o.total)}</span> · {ago(o.createdAt, t)}
                          </span>
                          <span className="mt-1 flex items-center gap-1.5">
                            {awaiting ? <MethodTag method={o.pay.method} className="text-caption" /> : <OrderPill status={o.status} />}
                          </span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => {
                            if (awaiting) {
                              setPayStatus(o.id, 'paid');
                              toast(t(`تحويل ${o.id} اتأكد ✅`, `Transfer for ${o.id} verified ✅`));
                            } else {
                              setOrderStatus(o.id, 'confirmed');
                              toast(t(`الطلب ${o.id} اتأكد`, `Order ${o.id} confirmed`));
                            }
                          }}
                          className={cn('btn h-9 shrink-0 px-3 py-0 text-[0.76rem]', awaiting ? 'bg-warn text-black hover:shadow-[0_0_0_1px_rgb(var(--warn))]' : 'bg-volt text-on-volt hover:shadow-volt')}
                        >
                          {awaiting ? <BadgeCheck size={14} /> : <Check size={14} strokeWidth={2.6} />}
                          {awaiting ? t('تأكيد التحويل', 'Verify transfer') : t('تأكيد', 'Confirm')}
                        </button>
                      </div>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
          ) : (
            <Empty icon={<CircleCheck size={20} />} title={t('كله تمام 💪', 'All caught up 💪')} sub={t('مفيش طلبات مستنية تأكيد.', 'Nothing is waiting on you.')} />
          )}
          {d.action.length > 12 && (
            <Link href="/admin/orders?status=pending" className="mt-3 block text-center text-caption font-bold text-volt hover:underline">
              {t(`شوف الكل (${d.action.length})`, `See all (${d.action.length})`)}
            </Link>
          )}
        </Panel>

        {/* top products */}
        <Panel i={7} title={t('الأكثر مبيعًا', 'Top products')} sub={t('آخر ٧ أيام · بالقطعة', 'Last 7 days · by units')}>
          <ul className="space-y-3">
            {d.top.map(([pid, v], i) => {
              const p = products.find((x) => x.id === pid);
              return (
                <li key={pid} className="flex items-center gap-3">
                  <span className="num w-4 shrink-0 text-center text-small text-subtle">{i + 1}</span>
                  <Thumb src={p?.img} className="h-10 w-10" />
                  <div className="min-w-0 flex-1">
                    <div className="mb-1 flex items-center justify-between gap-2 text-small">
                      <span className="truncate text-ink">{p ? n(p.name) : pid}</span>
                      <span className="num shrink-0 text-muted">{num(v.units)}</span>
                    </div>
                    <Meter value={v.units} max={topMax} />
                    <div className="num mt-1 text-[0.7rem] text-subtle">{money(v.revenue)}</div>
                  </div>
                </li>
              );
            })}
          </ul>
        </Panel>

        {/* low stock */}
        <Panel
          i={8}
          title={t('تنبيهات المخزون', 'Low stock')}
          sub={t(`أقل من ${MIN_STOCK} قطع`, `Below ${MIN_STOCK} units`)}
          action={
            <Link href="/admin/products?filter=low" className="flex h-8 w-8 items-center justify-center rounded-full border border-line-strong text-ink hover:border-ink" aria-label={t('المنتجات', 'Products')}>
              <ArrowUpRight size={14} className="rtl:-scale-x-100" />
            </Link>
          }
        >
          {low.length ? (
            <ul className="space-y-2">
              {low.map(({ p, q }) => (
                <li key={p.id} className="flex items-center gap-3 rounded-2xl border border-line bg-inset p-2">
                  <Thumb src={p.img} className="h-10 w-10" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-small font-semibold text-ink">{n(p.name)}</div>
                    <div className="mt-0.5 flex items-center gap-2">
                      {q === 0 ? <Pill tone="red">{t('خلصان', 'Out of stock')}</Pill> : <Pill tone="warn">{t(`فاضل ${q}`, `${q} left`)}</Pill>}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setStock(p.id, q + 20);
                      toast(t(`زوّدنا ٢٠ قطعة من ${n(p.name)}`, `Restocked ${n(p.name)} +20`));
                    }}
                    className="btn-dark h-9 shrink-0 px-3 py-0 text-[0.76rem]"
                  >
                    <PackagePlus size={14} /> <Ltr>+20</Ltr>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <Empty icon={<CircleCheck size={20} />} title={t('المخزون تمام', 'Stock looks healthy')} />
          )}
        </Panel>

        {/* payment split */}
        <Panel i={9} title={t('طرق الدفع', 'Payment methods')} sub={t('آخر ٣٠ يوم · عدد الطلبات', 'Last 30 days · by orders')}>
          <Donut
            size={140}
            rows={(Object.keys(PAY_METHOD) as PayMethod[]).map((m) => ({ key: m, label: <MethodTag method={m} full />, value: d.split.get(m) ?? 0, color: PAY_METHOD[m].color }))}
            center={
              <>
                <span className="num text-[1.4rem] leading-none text-ink">{num(Array.from(d.split.values()).reduce((a, b) => a + b, 0))}</span>
                <span className="text-[0.66rem] text-subtle">{t('طلب', 'orders')}</span>
              </>
            }
          />
        </Panel>
      </div>

      {/* live challenges */}
      <Panel
        i={10}
        className="mt-4"
        title={t('التحديات الشغالة', 'Live challenges')}
        sub={t('مشتركين وتسليمات مستنية مراجعة', 'Participants and submissions to review')}
        action={
          <Link href="/admin/challenges" className="btn-ghost h-9 px-3.5 py-0 text-[0.78rem]">
            {t('كل التحديات', 'All challenges')}
          </Link>
        }
      >
        {d.live.length ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {d.live.map((c) => {
              const parts = store.partsFor(c.id);
              const pending = s.subs.filter((x) => x.cid === c.id && x.status === 'pending').length;
              const total = Math.max(1, daysBetween(c.start, c.end));
              const done = Math.min(total, Math.max(0, daysBetween(c.start, today)));
              const left = Math.max(0, daysBetween(today, c.end));
              return (
                <Link key={c.id} href={`/admin/challenges?c=${c.id}`} className="group relative overflow-hidden rounded-2xl border border-line bg-inset p-4 transition-colors hover:border-volt/50">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Pill tone={CH_STATUS.live.tone}>{n(CH_STATUS.live.label)}</Pill>
                        <span className="text-caption text-subtle">{n(CH_KIND[c.kind])}</span>
                      </div>
                      <h3 className="mt-2 truncate text-[0.98rem] font-bold text-ink">{n(c.title)}</h3>
                    </div>
                    <Trophy size={18} className="shrink-0 text-volt transition-transform group-hover:-rotate-12" />
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-xl bg-surface py-2">
                      <div className="num text-[1.1rem] text-ink">{num(parts.length)}</div>
                      <div className="text-[0.66rem] text-subtle">{t('مشترك', 'joined')}</div>
                    </div>
                    <div className={cn('rounded-xl py-2', pending ? 'bg-warn/10' : 'bg-surface')}>
                      <div className={cn('num text-[1.1rem]', pending ? 'text-warn' : 'text-ink')}>{num(pending)}</div>
                      <div className="text-[0.66rem] text-subtle">{t('مراجعة', 'to review')}</div>
                    </div>
                    <div className="rounded-xl bg-surface py-2">
                      <div className="num text-[1.1rem] text-ink">{num(left)}</div>
                      <div className="text-[0.66rem] text-subtle">{t('يوم فاضل', 'days left')}</div>
                    </div>
                  </div>
                  <Meter className="mt-3" value={done} max={total} />
                </Link>
              );
            })}
          </div>
        ) : (
          <Empty icon={<Trophy size={20} />} title={t('مفيش تحديات شغالة', 'No live challenges')} />
        )}
      </Panel>
    </>
  );
}
