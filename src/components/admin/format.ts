import type { L } from '@/config/brand';
import type { Tone } from '@/lib/labels';
import { addDays, todayISO } from '@/lib/utils';
import type { Coupon, CouponType, Member, Order, OrderStatus, PostKind } from '@/store/types';

type T = (ar: string, en: string) => string;
const l = (ar: string, en: string): L => ({ ar, en });

/* ---------- dates & series ---------- */
export const dayOf = (o: Pick<Order, 'createdAt'>) => o.createdAt.slice(0, 10);
/** cancelled orders never count toward revenue, units or AOV */
export const counts = (o: Order) => o.status !== 'cancelled';
export const sumBy = <X,>(arr: X[], f: (x: X) => number) => arr.reduce((n, x) => n + f(x), 0);

/** the last `n` ISO days ending at `end` (inclusive), oldest first */
export const lastDays = (n: number, end = todayISO()) => Array.from({ length: n }, (_, i) => addDays(end, i - n + 1));

export type DayRow = { iso: string; revenue: number; orders: number };
export function dailySeries(orders: Order[], list: string[]): DayRow[] {
  const map = new Map<string, DayRow>(list.map((iso) => [iso, { iso, revenue: 0, orders: 0 }]));
  orders.forEach((o) => {
    if (!counts(o)) return;
    const r = map.get(dayOf(o));
    if (r) {
      r.revenue += o.total;
      r.orders += 1;
    }
  });
  return list.map((iso) => map.get(iso)!);
}

export const ordersBetween = (orders: Order[], from: string, to: string) =>
  orders.filter((o) => {
    const d = dayOf(o);
    return d >= from && d <= to;
  });

export const pctChange = (cur: number, prev: number) => (prev ? Math.round(((cur - prev) / prev) * 100) : cur ? 100 : 0);

export function unitsByProduct(orders: Order[]) {
  const m = new Map<string, { units: number; revenue: number }>();
  orders.forEach((o) => {
    if (!counts(o)) return;
    o.items.forEach((it) => {
      const r = m.get(it.pid) ?? { units: 0, revenue: 0 };
      r.units += it.qty;
      r.revenue += it.qty * it.price;
      m.set(it.pid, r);
    });
  });
  return m;
}

/** "5m ago" style, short. Only call on the client. */
export function ago(iso: string, t: T) {
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 1) return t('دلوقتي', 'just now');
  if (mins < 60) return t(`من ${mins} د`, `${mins}m ago`);
  const h = Math.round(mins / 60);
  if (h < 24) return t(`من ${h} س`, `${h}h ago`);
  const d = Math.round(h / 24);
  return t(`من ${d} يوم`, `${d}d ago`);
}

/* ---------- people ---------- */
export const memberName = (m: Pick<Member, 'name' | 'nameEn'> | undefined | null, lang: 'ar' | 'en') => (!m ? '—' : lang === 'en' && m.nameEn ? m.nameEn : m.name);

/** wa.me link for an Egyptian mobile (01xxxxxxxxx → 201xxxxxxxxx) */
export function waLink(phone: string, text: string) {
  const d = phone.replace(/\D/g, '');
  const intl = d.startsWith('20') ? d : d.startsWith('0') ? `2${d}` : `20${d}`;
  return `https://wa.me/${intl}?text=${encodeURIComponent(text)}`;
}

/* ---------- orders ---------- */
const FLOW: OrderStatus[] = ['pending', 'confirmed', 'packed', 'shipped', 'delivered'];
export const nextStatus = (s: OrderStatus): OrderStatus | undefined => (s === 'cancelled' ? undefined : FLOW[FLOW.indexOf(s) + 1]);
export const NEXT_ACTION: Partial<Record<OrderStatus, L>> = {
  confirmed: l('أكّد الطلب', 'Confirm order'),
  packed: l('اتجهز للشحن', 'Mark as packed'),
  shipped: l('سلّمه للمندوب', 'Hand to courier'),
  delivered: l('اتسلم للعميل', 'Mark delivered'),
};

/* ---------- community / loyalty labels ---------- */
export const POST_KIND: Record<PostKind, { label: L; tone: Tone }> = {
  brand: { label: l('فورمتك', 'Formetak'), tone: 'volt' },
  win: { label: l('فوز', 'Win'), tone: 'ok' },
  progress: { label: l('تقدّم', 'Progress'), tone: 'info' },
  review: { label: l('ريفيو', 'Review'), tone: 'warn' },
  checkin: { label: l('تسجيل يوم', 'Check-in'), tone: 'mute' },
};

export const COUPON_TYPE: Record<CouponType, L> = {
  percent: l('نسبة خصم', 'Percent off'),
  amount: l('مبلغ ثابت', 'Fixed amount'),
  ship: l('شحن مجاني', 'Free delivery'),
};

export const COUPON_SOURCE: Record<Coupon['source'], { label: L; tone: Tone }> = {
  promo: { label: l('عرض', 'Promo'), tone: 'volt' },
  reward: { label: l('نقاط', 'Points'), tone: 'info' },
  challenge: { label: l('تحدي', 'Challenge'), tone: 'ok' },
  verify: { label: l('تحقق منتج', 'Product check'), tone: 'warn' },
};

export function couponValue(c: Pick<Coupon, 'type' | 'value'>, money: (v: number) => string, t: T) {
  if (c.type === 'ship') return t('شحن مجاني', 'Free delivery');
  if (c.type === 'percent') return `${c.value}%`;
  return c.value ? money(c.value) : t('جايزة', 'Prize');
}

/* ---------- analytics ---------- */
/** mock storefront visits: ~38 per order, deterministic so numbers don't jump between renders */
export const mockVisits = (orders: number) => Math.round(orders * 38 + ((orders * 7919) % 97));

export const escapeHtml = (v: string) => v.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
