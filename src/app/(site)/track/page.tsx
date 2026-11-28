'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { PackageSearch } from 'lucide-react';
import { useLang } from '@/context/LangContext';
import { useStore } from '@/store/store';
import { ORDER_STATUS } from '@/lib/labels';
import { EASE } from '@/lib/utils';
import { Pill } from '@/components/ui';

export default function TrackPage() {
  const { t, n, money, date } = useLang();
  const { orderById, ready, s, me } = useStore();
  const router = useRouter();
  const [id, setId] = useState('');
  const [phone, setPhone] = useState('');
  const [err, setErr] = useState('');
  const mine = ready && me ? s.orders.filter((o) => o.mid === me.id).slice(0, 5) : [];

  const go = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = id.trim().toUpperCase();
    const o = orderById(raw.startsWith('FT-') ? raw : `FT-${raw}`);
    if (!o || (phone.trim() && o.phone !== phone.replace(/\s+/g, ''))) return setErr(t('مش لاقيين طلب بالبيانات دي', 'No order matches those details'));
    router.push(`/order/${o.id}`);
  };

  return (
    <div className="wrap max-w-2xl pb-16 pt-10 lg:pt-16">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE }}>
        <span className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-volt text-on-volt">
          <PackageSearch size={26} />
        </span>
        <h1 className="h-display text-[clamp(2.4rem,7vw,4.2rem)] text-ink">{t('طلبك فين؟', 'Where’s my order?')}</h1>
        <p className="mt-3 text-body text-muted">{t('اكتب رقم الطلب اللي جالك في رسالة التأكيد.', 'Enter the order number from your confirmation message.')}</p>
      </motion.div>
      <form onSubmit={go} className="card mt-8 space-y-4 p-5 sm:p-7">
        <label className="block">
          <span className="label">{t('رقم الطلب', 'Order number')}</span>
          <input value={id} onChange={(e) => setId(e.target.value)} placeholder="FT-24187" dir="ltr" className="field num text-[1.1rem] uppercase" required />
        </label>
        <label className="block">
          <span className="label">{t('رقم الموبايل (اختياري)', 'Mobile (optional)')}</span>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01xxxxxxxxx" dir="ltr" inputMode="tel" className="field" />
        </label>
        {err && <p className="text-small text-red">{err}</p>}
        <button type="submit" className="btn-volt w-full py-3.5">
          {t('تتبع', 'Track')}
        </button>
      </form>

      {mine.length > 0 && (
        <div className="mt-10">
          <p className="mb-3 font-bold">{t('طلباتك الأخيرة', 'Your recent orders')}</p>
          <ul className="space-y-2">
            {mine.map((o) => (
              <li key={o.id}>
                <Link href={`/order/${o.id}`} className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-4 transition-colors hover:border-volt/60">
                  <span>
                    <span className="num block text-[1.05rem]" dir="ltr">
                      {o.id}
                    </span>
                    <span className="text-caption text-muted">
                      {date(o.createdAt)} · {money(o.total)}
                    </span>
                  </span>
                  <Pill tone={ORDER_STATUS[o.status].tone}>{n(ORDER_STATUS[o.status].label)}</Pill>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
