import type { L } from '@/config/brand';
import type { Channel, OrderStatus, PayMethod, PayStatus, SubStatus } from '@/store/types';

const l = (ar: string, en: string): L => ({ ar, en });

export const ORDER_FLOW: OrderStatus[] = ['pending', 'confirmed', 'packed', 'shipped', 'delivered'];

export const ORDER_STATUS: Record<OrderStatus, { label: L; tone: Tone }> = {
  pending: { label: l('جديد', 'New'), tone: 'warn' },
  confirmed: { label: l('اتأكد', 'Confirmed'), tone: 'info' },
  packed: { label: l('اتجهز', 'Packed'), tone: 'info' },
  shipped: { label: l('مع المندوب', 'Out for delivery'), tone: 'volt' },
  delivered: { label: l('اتسلم', 'Delivered'), tone: 'ok' },
  cancelled: { label: l('ملغي', 'Cancelled'), tone: 'mute' },
};

export const ORDER_STEP_COPY: Record<OrderStatus, L> = {
  pending: l('استلمنا طلبك', 'Order received'),
  confirmed: l('اتأكد الطلب', 'Order confirmed'),
  packed: l('بنجهز البوكس', 'Packing your box'),
  shipped: l('مع المندوب في الطريق', 'Out for delivery'),
  delivered: l('اتسلم. بالهنا والشفا 💪', 'Delivered. Enjoy 💪'),
  cancelled: l('الطلب اتلغى', 'Order cancelled'),
};

export const PAY_METHOD: Record<PayMethod, { label: L; short: L; color: string }> = {
  cod: { label: l('كاش عند الاستلام', 'Cash on delivery'), short: l('كاش', 'Cash'), color: '#a3a3a3' },
  card: { label: l('بطاقة بنكية', 'Bank card'), short: l('كارت', 'Card'), color: '#60a5fa' },
  instapay: { label: l('إنستاباي', 'InstaPay'), short: l('إنستاباي', 'InstaPay'), color: '#a855f7' },
  vodafone: { label: l('فودافون كاش', 'Vodafone Cash'), short: l('فودافون', 'Vodafone'), color: '#ef4444' },
  fawry: { label: l('فوري', 'Fawry'), short: l('فوري', 'Fawry'), color: '#f59e0b' },
};

export const PAY_STATUS: Record<PayStatus, { label: L; tone: Tone }> = {
  paid: { label: l('مدفوع', 'Paid'), tone: 'ok' },
  cod: { label: l('تحصيل عند الاستلام', 'Collect on delivery'), tone: 'mute' },
  awaiting: { label: l('مستني تأكيد التحويل', 'Awaiting transfer check'), tone: 'warn' },
  unpaid: { label: l('لم يُدفع', 'Unpaid'), tone: 'red' },
  refunded: { label: l('مسترد', 'Refunded'), tone: 'mute' },
};

export const CHANNEL: Record<Channel, L> = {
  site: l('الموقع', 'Website'),
  whatsapp: l('واتساب', 'WhatsApp'),
  tiktok: l('تيك توك', 'TikTok'),
};

export const SUB_STATUS: Record<SubStatus, { label: L; tone: Tone }> = {
  pending: { label: l('مستني مراجعة', 'Pending review'), tone: 'warn' },
  approved: { label: l('اتقبل', 'Approved'), tone: 'ok' },
  rejected: { label: l('اترفض', 'Rejected'), tone: 'red' },
};

export const CH_STATUS: Record<'live' | 'upcoming' | 'ended', { label: L; tone: Tone }> = {
  live: { label: l('شغال دلوقتي', 'Live now'), tone: 'volt' },
  upcoming: { label: l('قريب', 'Upcoming'), tone: 'info' },
  ended: { label: l('خلص', 'Ended'), tone: 'mute' },
};

export const CH_KIND: Record<'streak' | 'reps' | 'draw' | 'team', L> = {
  streak: l('التزام يومي', 'Daily streak'),
  reps: l('أداء', 'Performance'),
  draw: l('سحب', 'Draw'),
  team: l('فرق', 'Teams'),
};

export type Tone = 'ok' | 'warn' | 'info' | 'red' | 'mute' | 'volt';
export const TONE: Record<Tone, string> = {
  ok: 'bg-ok/10 text-ok ring-ok/25',
  warn: 'bg-warn/10 text-warn ring-warn/25',
  info: 'bg-info/10 text-info ring-info/25',
  red: 'bg-red/10 text-red ring-red/25',
  mute: 'bg-ink/[0.06] text-muted ring-line-strong',
  volt: 'bg-volt/10 text-volt ring-volt/30',
};
export const TONE_DOT: Record<Tone, string> = {
  ok: 'bg-ok',
  warn: 'bg-warn',
  info: 'bg-info',
  red: 'bg-red',
  mute: 'bg-subtle',
  volt: 'bg-volt',
};
