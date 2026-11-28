'use client';

import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ChartColumn, Receipt, Repeat, ShoppingBag, Wallet } from 'lucide-react';
import { GOVERNORATES } from '@/config/brand';
import { useLang } from '@/context/LangContext';
import { CATS, productById, type CatId } from '@/data/catalog';
import { CHANNEL, PAY_METHOD } from '@/lib/labels';
import { addDays, todayISO } from '@/lib/utils';
import { useStore } from '@/store/store';
import type { Channel, PayMethod } from '@/store/types';
import { BarList, Segmented } from '@/components/ui';
import { Bars, Donut, Funnel, Meter } from '@/components/admin/charts';
import { counts, dailySeries, lastDays, mockVisits, ordersBetween, pctChange, sumBy } from '@/components/admin/format';
import { fadeUp, Kpi, MethodTag, PageHead, PageSkeleton, Panel } from '@/components/admin/kit';

type Range = '7' | '14' | '30';
const CAT_COLORS = ['#d6ec1f', '#a3e635', '#60a5fa', '#a855f7', '#f59e0b', '#34d399', '#f472b6', '#c4c8d0'];
const CH_COLORS: Record<Channel, string> = { site: 'rgb(var(--volt))', whatsapp: 'rgb(var(--wa))', tiktok: 'rgb(var(--ink))' };

export default function AnalyticsPage() {
  const { ready, s } = useStore();
  const { t, n, money, num, date } = useLang();
  const [range, setRange] = useState<Range>('14');
  const N = Number(range);
  const today = todayISO();

  const d = useMemo(() => {
    if (!ready) return null;
    const days = lastDays(N, today);
    const series = dailySeries(s.orders, days);
    const live = ordersBetween(s.orders, days[0], today).filter(counts);
    const prevDays = lastDays(N, addDays(days[0], -1));
    const prev = ordersBetween(s.orders, prevDays[0], prevDays[N - 1]).filter(counts);
    const rev = sumBy(live, (o) => o.total);
    const prevRev = sumBy(prev, (o) => o.total);

    const cat = new Map<CatId, number>();
    live.forEach((o) =>
      o.items.forEach((it) => {
        const p = productById(it.pid);
        if (p) cat.set(p.cat, (cat.get(p.cat) ?? 0) + it.price * it.qty);
      }),
    );
    const pay = new Map<PayMethod, number>();
    live.forEach((o) => pay.set(o.pay.method, (pay.get(o.pay.method) ?? 0) + o.total));
    const gov = new Map<number, { rev: number; n: number }>();
    live.forEach((o) => {
      const r = gov.get(o.gov) ?? { rev: 0, n: 0 };
      r.rev += o.total;
      r.n += 1;
      gov.set(o.gov, r);
    });
    const ch = new Map<Channel, number>();
    live.forEach((o) => ch.set(o.channel, (ch.get(o.channel) ?? 0) + 1));

    // repeat customers: buyers in range who have 2+ non-cancelled orders overall
    const allCounts = new Map<string, number>();
    s.orders.filter(counts).forEach((o) => allCounts.set(o.mid, (allCounts.get(o.mid) ?? 0) + 1));
    const buyers = Array.from(new Set(live.map((o) => o.mid)));
    const repeat = buyers.filter((mid) => (allCounts.get(mid) ?? 0) >= 2).length;

    // community: members joined per week (last 8 weeks)
    const weeks = Array.from({ length: 8 }, (_, i) => {
      const end = addDays(today, -7 * (7 - i));
      const start = addDays(end, -6);
      return { start, end, joined: s.members.filter((m) => m.joinedAt >= start && m.joinedAt <= end).length };
    });
    const chParts = s.challenges.map((c) => ({ c, n: s.parts.filter((p) => p.cid === c.id).length })).sort((a, b) => b.n - a.n);

    return { series, live, prev, rev, prevRev, cat, pay, gov, ch, buyers: buyers.length, repeat, weeks, chParts };
  }, [ready, s, N, today]);

  if (!ready || !d) return <PageSkeleton />;

  const orders = d.live.length;
  const aov = orders ? d.rev / orders : 0;
  const prevAov = d.prev.length ? d.prevRev / d.prev.length : 0;
  const hasPrev = N <= 14;
  const repeatRate = d.buyers ? Math.round((d.repeat / d.buyers) * 100) : 0;
  const every = N <= 7 ? 1 : N <= 14 ? 2 : 5;
  const vs = t(`عن الـ${N} يوم اللي قبلهم`, `vs prev. ${N}d`);

  return (
    <>
      <PageHead
        eyebrow={
          <>
            <ChartColumn size={13} /> {t('تقارير', 'Insights')}
          </>
        }
        title={t('التحليلات', 'Analytics')}
        sub={t('المبيعات والتحويل والمجتمع', 'Sales, conversion and community')}
        actions={
          <Segmented<Range>
            id="range"
            value={range}
            onChange={setRange}
            options={[
              { value: '7', label: t('٧ أيام', '7 days') },
              { value: '14', label: t('١٤ يوم', '14 days') },
              { value: '30', label: t('٣٠ يوم', '30 days') },
            ]}
          />
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Kpi key={`r${range}`} hero i={0} Icon={Wallet} label={t('الإيراد', 'Revenue')} value={d.rev} format={money} delta={hasPrev ? pctChange(d.rev, d.prevRev) : undefined} deltaLabel={vs} hint={hasPrev ? undefined : t('من غير الملغي', 'excl. cancelled')} />
        <Kpi key={`o${range}`} i={1} Icon={ShoppingBag} label={t('الطلبات', 'Orders')} value={orders} format={num} delta={hasPrev ? pctChange(orders, d.prev.length) : undefined} deltaLabel={vs} />
        <Kpi key={`a${range}`} i={2} Icon={Receipt} label={t('متوسط الطلب', 'Avg. order')} value={Math.round(aov)} format={money} delta={hasPrev ? pctChange(aov, prevAov) : undefined} deltaLabel={vs} />
        <Kpi
          key={`p${range}`}
          i={3}
          Icon={Repeat}
          label={t('عملاء رجعوا تاني', 'Repeat customers')}
          value={repeatRate}
          format={(v) => `${num(v)}%`}
          hint={t(`${num(d.repeat)} من ${num(d.buyers)} عميل`, `${num(d.repeat)} of ${num(d.buyers)} buyers`)}
        />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Panel
          i={4}
          className="xl:col-span-2"
          title={t('الإيراد والطلبات', 'Revenue & orders')}
          sub={t('العمدان = الإيراد · الخط = عدد الطلبات', 'Bars = revenue · line = orders')}
        >
          <Bars
            key={range}
            height={260}
            format={money}
            lineLabel={t('طلبات', 'Orders')}
            data={d.series.map((x, i) => ({
              key: x.iso,
              value: x.revenue,
              line: x.orders,
              hi: x.iso === today,
              tick: (d.series.length - 1 - i) % every === 0 ? date(x.iso, { day: 'numeric', month: N > 7 ? undefined : 'short' }) : '',
              title: date(x.iso, { weekday: 'long', day: 'numeric', month: 'short' }),
              lines: [t(`${num(x.orders)} طلب`, `${num(x.orders)} orders`)],
            }))}
          />
        </Panel>

        <Panel i={5} title={t('مسار الشراء', 'Conversion funnel')} sub={t('الزيارات تقديرية في الديمو', 'Visits are estimated in the demo')}>
          <Funnel
            key={range}
            format={num}
            steps={[
              { key: 'v', label: t('زيارات', 'Visits'), value: mockVisits(orders) },
              { key: 'c', label: t('ضاف للسلة', 'Added to cart'), value: Math.round(orders * 4.2) },
              { key: 'k', label: t('بدأ الدفع', 'Checkout'), value: Math.round(orders * 1.6) },
              { key: 'o', label: t('طلب', 'Ordered'), value: orders },
            ]}
          />
          <div className="mt-4 flex items-center justify-between rounded-2xl bg-inset px-3.5 py-2.5 text-small">
            <span className="text-muted">{t('معدل التحويل', 'Conversion rate')}</span>
            <span className="num text-volt" dir="ltr">
              {orders ? ((orders / mockVisits(orders)) * 100).toFixed(2) : '0'}%
            </span>
          </div>
        </Panel>

        <Panel i={6} title={t('الإيراد حسب القسم', 'Revenue by category')} sub={t('قيمة المنتجات قبل الخصم والشحن', 'Item value before discounts & delivery')}>
          <BarList
            key={range}
            format={money}
            rows={CATS.map((c, i) => ({ label: n(c.name), value: d.cat.get(c.id) ?? 0, color: CAT_COLORS[i % CAT_COLORS.length] }))
              .filter((r) => r.value > 0)
              .sort((a, b) => b.value - a.value)}
          />
        </Panel>

        <Panel i={7} title={t('طرق الدفع', 'Payment split')} sub={t('حسب الإيراد', 'By revenue')}>
          <Donut
            key={range}
            size={136}
            rows={(Object.keys(PAY_METHOD) as PayMethod[]).map((m) => ({ key: m, label: <MethodTag method={m} full />, value: d.pay.get(m) ?? 0, color: PAY_METHOD[m].color }))}
            center={
              <>
                <span className="num text-[1.05rem] leading-none text-ink">{num(Math.round(d.rev / 1000))}K</span>
                <span className="text-[0.62rem] text-subtle">{t('ج.م', 'EGP')}</span>
              </>
            }
          />
        </Panel>

        <Panel i={8} title={t('أعلى المحافظات', 'Top governorates')} sub={t('حسب الإيراد', 'By revenue')}>
          <BarList
            key={range}
            format={money}
            rows={Array.from(d.gov.entries())
              .sort((a, b) => b[1].rev - a[1].rev)
              .slice(0, 6)
              .map(([g, v], i) => ({
                label: (
                  <span>
                    {n(GOVERNORATES[g] ?? GOVERNORATES[0])} <span className="num text-caption text-subtle">· {num(v.n)}</span>
                  </span>
                ),
                value: v.rev,
                color: i === 0 ? undefined : 'rgb(var(--volt) / 0.5)',
              }))}
          />
        </Panel>

        <Panel i={9} title={t('قنوات الطلب', 'Order channels')} sub={t('منين جت الطلبات', 'Where orders came from')}>
          <ul className="space-y-3.5">
            {(Object.keys(CHANNEL) as Channel[]).map((c) => {
              const v = d.ch.get(c) ?? 0;
              return (
                <li key={c}>
                  <div className="mb-1.5 flex items-center justify-between text-small">
                    <span className="text-ink">{n(CHANNEL[c])}</span>
                    <span className="num text-muted" dir="ltr">
                      {num(v)} · {orders ? Math.round((v / orders) * 100) : 0}%
                    </span>
                  </div>
                  <Meter key={range} value={v} max={orders || 1} color={CH_COLORS[c]} className="h-2" />
                </li>
              );
            })}
          </ul>
        </Panel>

        <Panel i={10} title={t('نمو المجتمع', 'Community growth')} sub={t('أعضاء جداد كل أسبوع · آخر ٨ أسابيع', 'New members per week · last 8 weeks')}>
          <Bars
            height={180}
            format={num}
            data={d.weeks.map((w, i) => ({
              key: w.start,
              value: w.joined,
              hi: i === d.weeks.length - 1,
              tick: i % 2 === 1 ? date(w.start, { day: 'numeric', month: 'short' }) : '',
              title: `${date(w.start)} – ${date(w.end)}`,
              lines: [t('أعضاء جداد', 'new members')],
            }))}
          />
        </Panel>

        <Panel i={11} title={t('المشتركين في التحديات', 'Challenge participants')} sub={t(`${num(s.parts.length)} مشاركة إجمالي`, `${num(s.parts.length)} entries total`)}>
          <BarList format={(v) => num(v)} rows={d.chParts.map((x, i) => ({ label: n(x.c.title), value: x.n, color: i === 0 ? undefined : 'rgb(var(--volt) / 0.55)' }))} />
        </Panel>
      </div>

      <motion.p {...fadeUp(12)} className="mt-6 text-center text-caption text-subtle">
        {t('الأرقام محسوبة من بيانات الديمو المحفوظة في المتصفح.', 'Numbers are computed from the demo data stored in your browser.')}
      </motion.p>
    </>
  );
}
