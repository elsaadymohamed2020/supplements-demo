'use client';

import { Suspense, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { CheckCheck, ChevronDown, PackageSearch, ShoppingBag } from 'lucide-react';
import { useLang } from '@/context/LangContext';
import { productById } from '@/data/catalog';
import { CHANNEL, ORDER_STATUS } from '@/lib/labels';
import { cn } from '@/lib/utils';
import { useStore, type Order } from '@/store/store';
import type { Channel, OrderStatus } from '@/store/types';
import { Empty } from '@/components/ui';
import { OrderSheet } from '@/components/admin/OrderSheet';
import { ago } from '@/components/admin/format';
import { ChannelTag, CountTabs, fadeUp, Ltr, MethodTag, NewTag, OrderPill, PageHead, PageSkeleton, PayPill, SearchBox, Thumb } from '@/components/admin/kit';

type F = 'all' | OrderStatus;
const STATUSES: OrderStatus[] = ['pending', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled'];
const PAGE = 30;

export default function OrdersPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Orders />
    </Suspense>
  );
}

function ItemThumbs({ o }: { o: Order }) {
  return (
    <span className="flex shrink-0 items-center">
      {o.items.slice(0, 3).map((it, i) => (
        <Thumb key={i} src={productById(it.pid)?.img} className={cn('h-9 w-9 ring-2 ring-surface', i > 0 && '-ms-3')} rounded="rounded-lg" />
      ))}
      {o.items.length > 3 && <span className="num -ms-2 flex h-9 w-9 items-center justify-center rounded-lg bg-raised text-[0.7rem] text-muted ring-2 ring-surface">+{o.items.length - 3}</span>}
    </span>
  );
}

function Orders() {
  const sp = useSearchParams();
  const router = useRouter();
  const openId = sp.get('id');
  const { ready, s, newOrderIds, markOrdersSeen } = useStore();
  const { t, n, money, num, date, lang } = useLang();
  const initial = sp.get('status');
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<F>(initial && (STATUSES as string[]).includes(initial) ? (initial as OrderStatus) : 'all');
  const [channel, setChannel] = useState<'all' | Channel>('all');
  const [limit, setLimit] = useState(PAGE);

  const searched = useMemo(() => {
    if (!ready) return [];
    const k = q.trim().toLowerCase().replace(/\s+/g, ' ');
    const digits = k.replace(/\D/g, '');
    return s.orders.filter((o) => {
      if (channel !== 'all' && o.channel !== channel) return false;
      if (!k) return true;
      const m = s.members.find((x) => x.id === o.mid);
      return (
        o.id.toLowerCase().includes(k) ||
        o.name.toLowerCase().includes(k) ||
        (m?.nameEn ?? '').toLowerCase().includes(k) ||
        (digits.length >= 3 && o.phone.includes(digits))
      );
    });
  }, [ready, s.orders, s.members, q, channel]);

  if (!ready) return <PageSkeleton />;

  const countOf = (f: F) => (f === 'all' ? searched.length : searched.filter((o) => o.status === f).length);
  const list = status === 'all' ? searched : searched.filter((o) => o.status === status);
  const shown = list.slice(0, limit);
  const open = (id: string) => router.push(`/admin/orders?id=${id}`, { scroll: false });
  const close = () => router.replace('/admin/orders', { scroll: false });
  const dt = (iso: string) => date(iso, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

  return (
    <>
      <PageHead
        eyebrow={
          <>
            <ShoppingBag size={13} /> {t('المتجر', 'Store')}
          </>
        }
        title={t('الطلبات', 'Orders')}
        sub={t(`${num(s.orders.length)} طلب · ${num(newOrderIds.length)} جديد`, `${num(s.orders.length)} orders · ${num(newOrderIds.length)} new`)}
        actions={
          newOrderIds.length > 0 && (
            <button type="button" onClick={markOrdersSeen} className="btn-ghost h-10 py-0 text-[0.82rem]">
              <CheckCheck size={15} /> {t('علّم الجديد كمقروء', 'Mark new as read')}
            </button>
          )
        }
      />

      <motion.div {...fadeUp(1)} className="mb-4 flex flex-col gap-3 sm:flex-row">
        <SearchBox value={q} onChange={(v) => (setQ(v), setLimit(PAGE))} placeholder={t('دوّر برقم الطلب أو الاسم أو الموبايل', 'Search by order id, name or phone')} className="flex-1" />
        <label className="relative sm:w-48">
          <select value={channel} onChange={(e) => setChannel(e.target.value as 'all' | Channel)} className="field h-11 appearance-none py-0 pe-9 text-small">
            <option value="all">{t('كل القنوات', 'All channels')}</option>
            {(Object.keys(CHANNEL) as Channel[]).map((c) => (
              <option key={c} value={c}>
                {n(CHANNEL[c])}
              </option>
            ))}
          </select>
          <ChevronDown size={15} className="pointer-events-none absolute end-3.5 top-1/2 -translate-y-1/2 text-subtle" />
        </label>
      </motion.div>

      <motion.div {...fadeUp(2)} className="mb-4">
        <CountTabs<F>
          id="orders"
          value={status}
          onChange={(v) => (setStatus(v), setLimit(PAGE))}
          items={[{ k: 'all' as F, label: t('الكل', 'All'), count: countOf('all') }, ...STATUSES.map((st) => ({ k: st as F, label: n(ORDER_STATUS[st].label), count: countOf(st) }))]}
        />
      </motion.div>

      {list.length === 0 ? (
        <Empty icon={<PackageSearch size={20} />} title={t('مفيش طلبات بالشكل ده', 'No orders match')} sub={t('جرّب تغيّر البحث أو الفلتر.', 'Try a different search or filter.')} />
      ) : (
        <>
          {/* desktop table */}
          <motion.div {...fadeUp(3)} className="card hidden overflow-hidden md:block">
            <div className="slim-scroll overflow-x-auto">
              <table className="w-full min-w-[860px] text-small">
                <thead>
                  <tr className="border-b border-line text-caption text-subtle">
                    <th className="px-4 py-3 text-start font-semibold">{t('الطلب', 'Order')}</th>
                    <th className="px-3 py-3 text-start font-semibold">{t('العميل', 'Customer')}</th>
                    <th className="px-3 py-3 text-start font-semibold">{t('المنتجات', 'Items')}</th>
                    <th className="px-3 py-3 text-start font-semibold">{t('الإجمالي', 'Total')}</th>
                    <th className="px-3 py-3 text-start font-semibold">{t('الدفع', 'Payment')}</th>
                    <th className="px-3 py-3 text-start font-semibold">{t('الحالة', 'Status')}</th>
                    <th className="px-4 py-3 text-start font-semibold">{t('القناة', 'Channel')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {shown.map((o) => {
                    const fresh = newOrderIds.includes(o.id);
                    return (
                      <tr key={o.id} onClick={() => open(o.id)} className={cn('cursor-pointer transition-colors hover:bg-raised/60', fresh && 'bg-volt/[0.05]', openId === o.id && 'bg-raised')}>
                        <td className="relative px-4 py-3">
                          {fresh && <span className="absolute inset-y-2 start-0 w-[3px] rounded-full bg-volt shadow-volt" />}
                          <div className="flex items-center gap-2">
                            <Ltr className="font-semibold text-ink">{o.id}</Ltr>
                            {fresh && <NewTag />}
                          </div>
                          <div className="mt-0.5 text-caption text-subtle">{dt(o.createdAt)}</div>
                        </td>
                        <td className="px-3 py-3">
                          <div className="max-w-[180px] truncate font-semibold text-ink">{lang === 'en' ? s.members.find((m) => m.id === o.mid)?.nameEn ?? o.name : o.name}</div>
                          <Ltr className="text-caption text-subtle">{o.phone}</Ltr>
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-2">
                            <ItemThumbs o={o} />
                            <span className="num text-caption text-muted">×{o.items.reduce((k, it) => k + it.qty, 0)}</span>
                          </div>
                        </td>
                        <td className="num whitespace-nowrap px-3 py-3 text-ink">{money(o.total)}</td>
                        <td className="px-3 py-3">
                          <MethodTag method={o.pay.method} />
                          <div className="mt-1">
                            <PayPill status={o.pay.status} />
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <OrderPill status={o.status} />
                        </td>
                        <td className="px-4 py-3">
                          <ChannelTag channel={o.channel} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </motion.div>

          {/* mobile cards */}
          <ul className="space-y-2.5 md:hidden">
            {shown.map((o, i) => {
              const fresh = newOrderIds.includes(o.id);
              return (
                <motion.li key={o.id} {...fadeUp(i)}>
                  <button
                    type="button"
                    onClick={() => open(o.id)}
                    className={cn('card relative w-full overflow-hidden p-3.5 text-start transition-colors active:bg-raised', fresh && 'border-volt/60 shadow-volt')}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex min-w-0 items-center gap-2">
                        <Ltr className="font-semibold text-ink">{o.id}</Ltr>
                        {fresh && <NewTag />}
                      </span>
                      <span className="shrink-0 text-caption text-subtle">{ago(o.createdAt, t)}</span>
                    </div>
                    <div className="mt-2.5 flex items-center gap-3">
                      <ItemThumbs o={o} />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-small font-semibold text-ink">{o.name}</div>
                        <div className="flex items-center gap-2">
                          <MethodTag method={o.pay.method} className="text-caption text-muted" />
                          <ChannelTag channel={o.channel} iconOnly />
                        </div>
                      </div>
                      <div className="num shrink-0 text-[1.02rem] text-ink">{money(o.total)}</div>
                    </div>
                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                      <OrderPill status={o.status} />
                      {o.pay.status !== 'paid' && <PayPill status={o.pay.status} />}
                    </div>
                  </button>
                </motion.li>
              );
            })}
          </ul>

          {list.length > limit && (
            <div className="mt-5 text-center">
              <button type="button" onClick={() => setLimit((v) => v + PAGE)} className="btn-ghost">
                {t(`اعرض أكتر (${num(list.length - limit)} فاضلين)`, `Show more (${num(list.length - limit)} left)`)}
              </button>
            </div>
          )}
        </>
      )}

      <OrderSheet id={openId} onClose={close} />
    </>
  );
}
