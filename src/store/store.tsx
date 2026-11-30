'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { BRAND } from '@/config/brand';
import { PRODUCTS, productById, sizeOf, type Product } from '@/data/catalog';
import { REWARDS, tierOf } from '@/data/content';
import { nowStamp, todayISO, uid } from '@/lib/utils';
import { boxQuote, CUSTOM_BOX_ID, type CustomBox } from '@/lib/box';
import { seedState, STATE_VERSION } from './seed';
import type { CartLine, Challenge, Coupon, Member, Order, OrderStatus, Participation, PayMethod, PayStatus, Post, PostKind, State, Submission } from './types';

export * from './types';

const KEY = 'formetak_demo_v1';
const CART_KEY = 'formetak_cart_v1';

/* ---------- pure helpers usable outside React ---------- */
export const lineKey = (pid: string, size: string, flavor?: string) => `${pid}|${size}|${flavor ?? ''}`;
export const challengeStatus = (c: Challenge, today = todayISO()) => (today < c.start ? 'upcoming' : today > c.end ? 'ended' : 'live');
export const drawEntries = (total: number) => (total >= 2000 ? 2 : 1);
/** stock moves per product: a custom box moves the stock of each pick */
const stockMoves = (items: { pid: string; qty: number; box?: CustomBox }[]) => items.flatMap((it) => (it.box ? it.box.picks.map((p) => ({ pid: p.pid, qty: it.qty })) : [{ pid: it.pid, qty: it.qty }]));

export type Totals = { subtotal: number; discount: number; shipping: number; total: number; freeShip: boolean; coupon?: Coupon; couponError?: string };
export function computeTotals(subtotal: number, hasBox: boolean, coupon?: Coupon, tierFreeShip = false): Totals {
  let discount = 0;
  let freeShip = subtotal >= BRAND.freeShippingOver || hasBox || tierFreeShip;
  let couponError: string | undefined;
  if (coupon) {
    if (coupon.used) couponError = 'used';
    else if (coupon.min && subtotal < coupon.min) couponError = 'min';
    else if (coupon.type === 'percent') discount = Math.round((subtotal * coupon.value) / 100);
    else if (coupon.type === 'amount') discount = Math.min(coupon.value, subtotal);
    else if (coupon.type === 'ship') freeShip = true;
  }
  const shipping = subtotal === 0 || freeShip ? 0 : BRAND.shippingFee;
  return { subtotal, discount, shipping, total: Math.max(0, subtotal - discount + shipping), freeShip, coupon: couponError ? undefined : coupon, couponError };
}

export type CheckoutInput = {
  name: string;
  phone: string;
  gov: number;
  city: string;
  address: string;
  method: PayMethod;
  couponCode?: string;
  note?: string;
  last4?: string;
  ref?: string;
  gift?: boolean;
};

type Store = {
  ready: boolean;
  s: State;
  /* catalog */
  products: Product[];
  visibleProducts: Product[];
  priceOf: (pid: string, size: string) => number;
  stockOf: (pid: string) => number;
  setPrice: (pid: string, size: string, price: number) => void;
  setStock: (pid: string, qty: number) => void;
  toggleProduct: (pid: string) => void;
  /* members */
  me: Member | null;
  memberById: (id: string) => Member | undefined;
  signIn: (p: { name: string; phone: string; gov?: number }) => Member;
  signOut: () => void;
  /* cart */
  cart: CartLine[];
  cartOpen: boolean;
  setCartOpen: (v: boolean) => void;
  addToCart: (pid: string, size: string, flavor?: string, qty?: number, open?: boolean) => void;
  /** adds a build-your-own box as one cart line */
  addBoxToCart: (box: CustomBox, open?: boolean) => void;
  /** unit price of a cart line (custom boxes are priced from their picks) */
  linePrice: (l: { pid: string; size: string; box?: CustomBox }) => number;
  setQty: (key: string, qty: number) => void;
  clearCart: () => void;
  cartCount: number;
  cartSubtotal: number;
  cartHasBox: boolean;
  /* orders */
  findCoupon: (code: string) => Coupon | undefined;
  placeOrder: (input: CheckoutInput) => Order;
  orderById: (id: string) => Order | undefined;
  setOrderStatus: (id: string, status: OrderStatus) => void;
  setPayStatus: (id: string, status: PayStatus) => void;
  markOrdersSeen: () => void;
  markOrderSeen: (id: string) => void;
  newOrderIds: string[];
  /* challenges */
  partsFor: (cid: string) => Participation[];
  myPart: (cid: string) => Participation | undefined;
  joinChallenge: (cid: string, team?: number) => void;
  checkIn: (cid: string) => boolean;
  submitScore: (cid: string, value: number, note?: string) => void;
  reviewSub: (id: string, approve: boolean) => void;
  drawWinner: (cid: string) => string | undefined;
  setWinners: (cid: string, mids: string[]) => void;
  addChallenge: (c: Omit<Challenge, 'id'>) => string;
  updateChallenge: (id: string, patch: Partial<Challenge>) => void;
  /* community */
  addPost: (text: string, kind: PostKind, cid?: string) => void;
  toggleLike: (id: string) => void;
  updatePost: (id: string, patch: Partial<Post>) => void;
  toggleContent: (id: string) => void;
  /* loyalty */
  redeem: (rewardId: string) => Coupon | null;
  verifyTub: (code: string) => 'ok' | 'used' | 'invalid' | 'signin';
  addCoupon: (c: Omit<Coupon, 'createdAt' | 'used'>) => void;
  /* demo */
  reset: () => void;
};

const Ctx = createContext<Store | null>(null);

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as State;
      if (s.v === STATE_VERSION) return s;
    }
  } catch {}
  const s = seedState();
  localStorage.setItem(KEY, JSON.stringify(s));
  return s;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [s, setS] = useState<State>(() => ({ v: 0 }) as unknown as State);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const sRef = useRef(s);
  sRef.current = s;

  useEffect(() => {
    setS(load());
    try {
      setCart(JSON.parse(localStorage.getItem(CART_KEY) || '[]'));
    } catch {}
    setReady(true);
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) {
        const next = e.newValue ? (JSON.parse(e.newValue) as State) : load();
        sRef.current = next;
        setS(next);
      }
      if (e.key === CART_KEY) setCart(JSON.parse(e.newValue || '[]'));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  /** apply a mutation synchronously (so callers can read what it produced) and persist */
  const mut = useCallback((fn: (draft: State) => void) => {
    const next = structuredClone(sRef.current);
    fn(next);
    sRef.current = next;
    localStorage.setItem(KEY, JSON.stringify(next));
    setS(next);
  }, []);

  const saveCart = useCallback((fn: (c: CartLine[]) => CartLine[]) => {
    setCart((prev) => {
      const next = fn(prev);
      localStorage.setItem(CART_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const value = useMemo<Store>(() => {
    const priceOf = (pid: string, size: string) => {
      const o = s.prices?.[`${pid}:${size}`];
      if (o != null) return o;
      const p = productById(pid);
      return p ? sizeOf(p, size).price : 0;
    };
    const stockOf = (pid: string) => s.stock?.[pid] ?? 0;
    const products = PRODUCTS.map((p) => ({ ...p, sizes: p.sizes.map((z) => ({ ...z, price: priceOf(p.id, z.id) })) }));
    const visibleProducts = products.filter((p) => !s.hiddenProducts?.includes(p.id));
    const memberById = (id: string) => s.members?.find((m) => m.id === id);
    const me = s.meId ? memberById(s.meId) ?? null : null;

    const linePrice = (l: { pid: string; size: string; box?: CustomBox }) => (l.box ? boxQuote(l.box.picks, priceOf).price : priceOf(l.pid, l.size));
    const cartSubtotal = cart.reduce((sum, l) => sum + linePrice(l) * l.qty, 0);
    const cartCount = cart.reduce((n, l) => n + l.qty, 0);
    const cartHasBox = cart.some((l) => l.pid.startsWith('box-'));

    const ensureMe = (d: State, p: { name: string; phone: string; gov?: number }) => {
      const phone = p.phone.replace(/\s+/g, '');
      let m = d.members.find((x) => x.phone === phone);
      if (!m) {
        m = { id: uid('m'), name: p.name.trim(), phone, gov: p.gov ?? 0, joinedAt: todayISO(), points: 100, lifetime: 100, hue: Math.floor(Math.random() * 360) };
        d.members.unshift(m);
      } else {
        if (p.name.trim()) m.name = p.name.trim();
        if (p.gov != null) m.gov = p.gov;
      }
      d.meId = m.id;
      return m;
    };
    const pts = (d: State, mid: string, n: number) => {
      const m = d.members.find((x) => x.id === mid);
      if (!m) return;
      m.points += n;
      if (n > 0) m.lifetime += n;
    };

    return {
      ready,
      s,
      products,
      visibleProducts,
      priceOf,
      stockOf,
      setPrice: (pid, size, price) => mut((d) => void (d.prices[`${pid}:${size}`] = price)),
      setStock: (pid, qty) => mut((d) => void (d.stock[pid] = Math.max(0, qty))),
      toggleProduct: (pid) =>
        mut((d) => {
          d.hiddenProducts = d.hiddenProducts.includes(pid) ? d.hiddenProducts.filter((x) => x !== pid) : [...d.hiddenProducts, pid];
        }),

      me,
      memberById,
      signIn: (p) => {
        let out: Member | null = null;
        mut((d) => {
          out = ensureMe(d, p);
        });
        return out!;
      },
      signOut: () => mut((d) => void (d.meId = null)),

      cart,
      cartOpen,
      setCartOpen,
      addToCart: (pid, size, flavor, qty = 1, open = true) => {
        const key = lineKey(pid, size, flavor);
        saveCart((c) => {
          const ex = c.find((l) => l.key === key);
          return ex ? c.map((l) => (l.key === key ? { ...l, qty: Math.min(10, l.qty + qty) } : l)) : [...c, { key, pid, size, flavor, qty }];
        });
        if (open) setCartOpen(true);
      },
      addBoxToCart: (box, open = true) => {
        saveCart((c) => [...c, { key: `${CUSTOM_BOX_ID}|${uid('b')}`, pid: CUSTOM_BOX_ID, size: 'custom', qty: 1, box }]);
        if (open) setCartOpen(true);
      },
      linePrice,
      setQty: (key, qty) => saveCart((c) => (qty <= 0 ? c.filter((l) => l.key !== key) : c.map((l) => (l.key === key ? { ...l, qty: Math.min(10, qty) } : l)))),
      clearCart: () => saveCart(() => []),
      cartCount,
      cartSubtotal,
      cartHasBox,

      findCoupon: (code) => s.coupons.find((c) => c.code.toUpperCase() === code.trim().toUpperCase()),
      placeOrder: (input) => {
        const cur = sRef.current;
        const id = `FT-${cur.nextOrderNo}`;
        const now = new Date();
        const at = `${todayISO()}T${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
        const items = cart.map((l) => ({ pid: l.pid, size: l.size, flavor: l.flavor, qty: l.qty, price: linePrice(l), ...(l.box ? { box: l.box } : {}) }));
        const coupon = input.couponCode ? cur.coupons.find((c) => c.code.toUpperCase() === input.couponCode!.toUpperCase()) : undefined;
        const meNow = cur.meId ? cur.members.find((m) => m.id === cur.meId) : undefined;
        const tierShip = meNow ? tierOf(meNow.lifetime).id !== 'bronze' : false;
        const tot = computeTotals(cartSubtotal, cartHasBox, coupon, tierShip);
        const payStatus: PayStatus = input.method === 'card' ? 'paid' : input.method === 'cod' ? 'cod' : input.method === 'fawry' ? 'unpaid' : 'awaiting';
        const points = Math.floor(tot.total * BRAND.pointsPerEGP);
        let order: Order | null = null;
        mut((d) => {
          const m = ensureMe(d, { name: input.name, phone: input.phone, gov: input.gov });
          order = {
            id,
            createdAt: at,
            mid: m.id,
            name: input.name.trim(),
            phone: input.phone.replace(/\s+/g, ''),
            gov: input.gov,
            city: input.city.trim(),
            address: input.address.trim(),
            items,
            subtotal: tot.subtotal,
            discount: tot.discount,
            shipping: tot.shipping,
            total: tot.total,
            coupon: tot.coupon?.code,
            pay: {
              method: input.method,
              status: payStatus,
              last4: input.last4,
              ref: input.ref ?? (input.method === 'fawry' ? String(Math.floor(1e8 + Math.random() * 9e8)) : undefined),
              paidAt: payStatus === 'paid' ? at : undefined,
            },
            status: 'pending',
            timeline: [{ s: 'pending', at }],
            channel: 'site',
            points,
            gift: input.gift,
            note: input.note?.trim() || undefined,
          };
          d.orders.unshift(order);
          d.nextOrderNo += 1;
          stockMoves(items).forEach((it) => (d.stock[it.pid] = Math.max(0, (d.stock[it.pid] ?? 0) - it.qty)));
          if (tot.coupon) {
            const c = d.coupons.find((x) => x.code === tot.coupon!.code);
            if (c && c.source !== 'promo') c.used = true;
          }
          pts(d, m.id, points);
          // every order is an entry in a live customers-only draw
          d.challenges
            .filter((c) => c.kind === 'draw' && challengeStatus(c) === 'live')
            .forEach((c) => {
              const p = d.parts.find((x) => x.cid === c.id && x.mid === m.id);
              if (p) p.entries += drawEntries(tot.total);
              else d.parts.push({ id: uid('p'), cid: c.id, mid: m.id, joinedAt: todayISO(), checkins: [], best: 0, entries: drawEntries(tot.total), points: 0 });
            });
        });
        saveCart(() => []);
        setCartOpen(false);
        return order ?? ({ id } as Order);
      },
      orderById: (id) => s.orders.find((o) => o.id.toUpperCase() === id.trim().toUpperCase()),
      setOrderStatus: (id, status) =>
        mut((d) => {
          const o = d.orders.find((x) => x.id === id);
          if (!o || o.status === status) return;
          const at = nowStamp();
          o.status = status;
          o.timeline.push({ s: status, at });
          if (status === 'delivered' && o.pay.status === 'cod') {
            o.pay.status = 'paid';
            o.pay.paidAt = at;
          }
          if (status === 'cancelled') {
            if (o.pay.status === 'paid' || o.pay.status === 'awaiting') o.pay.status = 'refunded';
            pts(d, o.mid, -o.points);
            stockMoves(o.items).forEach((it) => (d.stock[it.pid] = (d.stock[it.pid] ?? 0) + it.qty));
          }
          if (!d.seenOrders.includes(id)) d.seenOrders.push(id);
        }),
      setPayStatus: (id, status) =>
        mut((d) => {
          const o = d.orders.find((x) => x.id === id);
          if (!o) return;
          o.pay.status = status;
          if (status === 'paid') o.pay.paidAt = nowStamp();
          if (status === 'paid' && o.status === 'pending') {
            o.status = 'confirmed';
            o.timeline.push({ s: 'confirmed', at: nowStamp() });
          }
        }),
      markOrdersSeen: () => mut((d) => void (d.seenOrders = d.orders.map((o) => o.id))),
      markOrderSeen: (id) =>
        mut((d) => {
          if (!d.seenOrders.includes(id)) d.seenOrders.push(id);
        }),
      newOrderIds: (s.orders ?? []).filter((o) => !s.seenOrders?.includes(o.id)).map((o) => o.id),

      partsFor: (cid) => (s.parts ?? []).filter((p) => p.cid === cid),
      myPart: (cid) => (s.meId ? s.parts.find((p) => p.cid === cid && p.mid === s.meId) : undefined),
      joinChallenge: (cid, team) =>
        mut((d) => {
          if (!d.meId || d.parts.some((p) => p.cid === cid && p.mid === d.meId)) return;
          d.parts.push({ id: uid('p'), cid, mid: d.meId, joinedAt: todayISO(), checkins: [], best: 0, entries: 0, team, points: 0 });
          pts(d, d.meId, 20);
        }),
      checkIn: (cid) => {
        const today = todayISO();
        const p = s.parts.find((x) => x.cid === cid && x.mid === s.meId);
        if (!p || p.checkins.includes(today)) return false;
        mut((d) => {
          const q = d.parts.find((x) => x.id === p.id)!;
          const c = d.challenges.find((x) => x.id === cid)!;
          q.checkins.push(today);
          q.best = q.checkins.length;
          q.points += c.pointsPer;
          pts(d, q.mid, c.pointsPer);
        });
        return true;
      },
      submitScore: (cid, value, note) =>
        mut((d) => {
          if (!d.meId) return;
          d.subs.unshift({ id: uid('s'), cid, mid: d.meId, value, note, at: nowStamp(), status: 'pending', media: 'video' });
        }),
      reviewSub: (id, approve) =>
        mut((d) => {
          const sub = d.subs.find((x) => x.id === id);
          if (!sub || sub.status !== 'pending') return;
          sub.status = approve ? 'approved' : 'rejected';
          if (!approve) return;
          const c = d.challenges.find((x) => x.id === sub.cid);
          let p = d.parts.find((x) => x.cid === sub.cid && x.mid === sub.mid);
          if (!p) {
            p = { id: uid('p'), cid: sub.cid, mid: sub.mid, joinedAt: sub.at.slice(0, 10), checkins: [], best: 0, entries: 0, points: 0 };
            d.parts.push(p);
          }
          p.best = Math.max(p.best, sub.value);
          const gain = c?.pointsPer ?? 0;
          p.points += gain;
          pts(d, sub.mid, gain);
        }),
      drawWinner: (cid) => {
        const pool = s.parts.filter((p) => p.cid === cid && p.entries > 0);
        const total = pool.reduce((n, p) => n + p.entries, 0);
        if (!total) return undefined;
        let x = Math.random() * total;
        const win = pool.find((p) => (x -= p.entries) <= 0) ?? pool[0];
        mut((d) => {
          const c = d.challenges.find((y) => y.id === cid);
          if (c) c.winners = [win.mid];
        });
        return win.mid;
      },
      setWinners: (cid, mids) =>
        mut((d) => {
          const c = d.challenges.find((y) => y.id === cid);
          if (c) c.winners = mids;
        }),
      addChallenge: (c) => {
        const id = uid('ch-');
        mut((d) => void d.challenges.unshift({ ...c, id }));
        return id;
      },
      updateChallenge: (id, patch) =>
        mut((d) => {
          const c = d.challenges.find((x) => x.id === id);
          if (c) Object.assign(c, patch);
        }),

      addPost: (text, kind, cid) =>
        mut((d) => {
          if (!d.meId) return;
          d.posts.unshift({ id: uid('post-'), mid: d.meId, kind, text: { ar: text, en: text }, at: nowStamp(), likes: 0, cid });
          pts(d, d.meId, 5);
        }),
      toggleLike: (id) =>
        mut((d) => {
          const p = d.posts.find((x) => x.id === id);
          if (!p) return;
          const on = d.liked.includes(id);
          d.liked = on ? d.liked.filter((x) => x !== id) : [...d.liked, id];
          p.likes += on ? -1 : 1;
        }),
      updatePost: (id, patch) =>
        mut((d) => {
          const p = d.posts.find((x) => x.id === id);
          if (p) Object.assign(p, patch);
        }),
      toggleContent: (id) =>
        mut((d) => {
          d.hiddenContent = d.hiddenContent.includes(id) ? d.hiddenContent.filter((x) => x !== id) : [...d.hiddenContent, id];
        }),

      redeem: (rewardId) => {
        const rw = REWARDS.find((x) => x.id === rewardId);
        if (!rw || !me || me.points < rw.cost) return null;
        const coupon: Coupon = {
          code: `FT-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
          type: rw.type,
          value: rw.value,
          label: rw.title,
          source: 'reward',
          mid: me.id,
          used: false,
          createdAt: todayISO(),
        };
        mut((d) => {
          d.coupons.unshift(coupon);
          pts(d, me.id, -rw.cost);
        });
        return coupon;
      },
      verifyTub: (code) => {
        const c = code.trim().toUpperCase();
        if (!/^FT-?[A-Z0-9]{4}-?[A-Z0-9]{4}$/.test(c)) return 'invalid';
        if (s.usedTubCodes.includes(c)) return 'used';
        if (!s.meId) return 'signin';
        mut((d) => {
          d.usedTubCodes.push(c);
          pts(d, d.meId!, 50);
        });
        return 'ok';
      },
      addCoupon: (c) => mut((d) => void d.coupons.unshift({ ...c, used: false, createdAt: todayISO() })),

      reset: () => {
        const fresh = seedState();
        localStorage.setItem(KEY, JSON.stringify(fresh));
        localStorage.removeItem(CART_KEY);
        setS(fresh);
        setCart([]);
      },
    };
  }, [s, cart, cartOpen, ready, mut, saveCart]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useStore outside StoreProvider');
  return c;
}

/* ---------- derived helpers ---------- */
export function leaderboard(c: Challenge, parts: Participation[]) {
  const rows = parts.filter((p) => p.cid === c.id);
  if (c.kind === 'streak') return [...rows].sort((a, b) => b.checkins.length - a.checkins.length || a.joinedAt.localeCompare(b.joinedAt));
  if (c.kind === 'draw') return [...rows].sort((a, b) => b.entries - a.entries);
  return [...rows].filter((p) => p.best > 0 || c.kind === 'team').sort((a, b) => b.best - a.best);
}
export function teamTotals(c: Challenge, parts: Participation[]) {
  return (c.teams ?? []).map((name, i) => {
    const members = parts.filter((p) => p.cid === c.id && p.team === i);
    return { i, name, members: members.length, score: members.reduce((n, p) => n + p.checkins.length, 0) };
  });
}
export const scoreOf = (c: Challenge, p: Participation) => (c.kind === 'streak' ? p.checkins.length : c.kind === 'draw' ? p.entries : c.kind === 'team' ? p.checkins.length : p.best);
export type { Submission };
