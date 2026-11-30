import type { L } from '@/config/brand';
import type { CustomBox } from '@/lib/box';

export type OrderStatus = 'pending' | 'confirmed' | 'packed' | 'shipped' | 'delivered' | 'cancelled';
export type PayMethod = 'cod' | 'card' | 'instapay' | 'vodafone' | 'fawry';
/** cod = collect on delivery · awaiting = wallet transfer waiting for verification · unpaid = Fawry code not paid yet */
export type PayStatus = 'paid' | 'cod' | 'awaiting' | 'unpaid' | 'refunded';
export type Channel = 'site' | 'whatsapp' | 'tiktok';

/** box: the picks of a build-your-own box (pid box-custom) */
export type OrderItem = { pid: string; size: string; flavor?: string; qty: number; price: number; box?: CustomBox };
export type Order = {
  id: string;
  createdAt: string;
  mid: string;
  name: string;
  phone: string;
  gov: number;
  city: string;
  address: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  coupon?: string;
  pay: { method: PayMethod; status: PayStatus; ref?: string; last4?: string; paidAt?: string };
  status: OrderStatus;
  timeline: { s: OrderStatus; at: string }[];
  channel: Channel;
  points: number;
  gift?: boolean;
  note?: string;
};

export type Member = {
  id: string;
  name: string;
  nameEn?: string;
  phone: string;
  gov: number;
  joinedAt: string;
  points: number;
  lifetime: number;
  hue: number;
  gym?: string;
};

export type ChallengeKind = 'streak' | 'reps' | 'draw' | 'team';
export type Challenge = {
  id: string;
  kind: ChallengeKind;
  title: L;
  sub: L;
  desc: L;
  rules: L[];
  rewards: { place: L; prize: L }[];
  start: string;
  end: string;
  access: 'free' | 'customers';
  cover: string;
  unit?: L;
  target?: number;
  pointsPer: number;
  habits?: L[];
  teams?: L[];
  winners?: string[];
  hidden?: boolean;
};
export type Participation = {
  id: string;
  cid: string;
  mid: string;
  joinedAt: string;
  checkins: string[];
  best: number;
  entries: number;
  team?: number;
  points: number;
};
export type SubStatus = 'pending' | 'approved' | 'rejected';
export type Submission = { id: string; cid: string; mid: string; value: number; note?: string; at: string; status: SubStatus; media: 'video' | 'photo' };

export type PostKind = 'win' | 'progress' | 'review' | 'brand' | 'checkin';
export type Post = {
  id: string;
  mid: string; // 'brand' for the store account
  kind: PostKind;
  text: L;
  img?: string;
  at: string;
  likes: number;
  cid?: string;
  pid?: string;
  pinned?: boolean;
  hidden?: boolean;
};

export type CouponType = 'percent' | 'amount' | 'ship';
export type Coupon = {
  code: string;
  type: CouponType;
  value: number;
  label: L;
  source: 'reward' | 'challenge' | 'promo' | 'verify';
  mid?: string;
  used: boolean;
  createdAt: string;
  min?: number;
};

export type CartLine = { key: string; pid: string; size: string; flavor?: string; qty: number; box?: CustomBox };

export type State = {
  v: number;
  seededOn: string;
  orders: Order[];
  members: Member[];
  challenges: Challenge[];
  parts: Participation[];
  subs: Submission[];
  posts: Post[];
  coupons: Coupon[];
  stock: Record<string, number>;
  prices: Record<string, number>;
  hiddenProducts: string[];
  hiddenContent: string[];
  meId: string | null;
  liked: string[];
  seenOrders: string[];
  usedTubCodes: string[];
  nextOrderNo: number;
};
