'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpLeft, ArrowUpRight, Check, ChevronDown, Droplets, Dumbbell, MessageCircle, Package, Plus, ShoppingBag, Trophy, Users } from 'lucide-react';
import { BRAND } from '@/config/brand';
import { productById } from '@/data/catalog';
import { accentOf } from '@/data/art';
import { useLang } from '@/context/LangContext';
import { challengeStatus, useStore } from '@/store/store';
import { ORDER_FLOW, ORDER_STATUS, PAY_STATUS } from '@/lib/labels';
import { cn, EASE } from '@/lib/utils';
import { Pill, useToast } from '@/components/ui';
import { ProductStage } from '@/components/site/ProductCard';
import { flyToCart } from '@/components/site/FlyToCart';
import type { Card, NutritionPlan, TrainingPlan } from './types';

const shell = 'mt-2 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04]';

function ProductsCard({ ids, title, stack }: { ids: string[]; title?: string; stack?: boolean }) {
  const { n, t, money } = useLang();
  const { addToCart, priceOf, stockOf } = useStore();
  const toast = useToast();
  const btns = useRef<Record<string, HTMLButtonElement | null>>({});
  const items = ids.map((id) => productById(id)).filter(Boolean) as NonNullable<ReturnType<typeof productById>>[];
  const total = items.reduce((s, p) => s + priceOf(p.id, p.sizes[0].id), 0);
  const [added, setAdded] = useState(false);
  const add = (pid: string) => {
    const p = productById(pid)!;
    addToCart(p.id, p.sizes[0].id, p.flavors?.[0]?.id, 1, false);
    const b = btns.current[pid];
    if (b) flyToCart(b, accentOf(p));
  };
  if (!items.length) return null;
  return (
    <div className={shell}>
      {title && <p className="px-3 pt-3 text-caption font-extrabold text-volt">{title}</p>}
      <div data-lenis-prevent className="no-scrollbar flex snap-x gap-2 overflow-x-auto p-3">
        {items.map((p) => {
          const out = stockOf(p.id) <= 0;
          return (
            <div key={p.id} className="w-[148px] shrink-0 snap-start overflow-hidden rounded-xl bg-black/30">
              <Link href={`/product/${p.id}`} className="block">
                <ProductStage p={p} className="aspect-square" />
              </Link>
              <div className="p-2">
                <p className="line-clamp-1 text-[0.78rem] font-bold text-ink">{n(p.name)}</p>
                <div className="mt-1.5 flex items-center justify-between gap-1">
                  <span className="text-[0.78rem] font-extrabold text-ink">{money(priceOf(p.id, p.sizes[0].id))}</span>
                  <button
                    ref={(el) => {
                      btns.current[p.id] = el;
                    }}
                    type="button"
                    disabled={out}
                    onClick={() => {
                      add(p.id);
                      toast(t('اتضاف للسلة 💪', 'Added to cart 💪'));
                    }}
                    aria-label={t('ضيف للسلة', 'Add to cart')}
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-volt text-on-volt transition-transform hover:scale-110 disabled:bg-raised disabled:text-subtle"
                  >
                    <Plus size={14} strokeWidth={2.8} />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {stack && items.length > 1 && (
        <div className="flex items-center justify-between gap-3 border-t border-white/10 px-3 py-2.5">
          <span className="text-caption text-muted">
            {t('الستاك كله', 'Whole stack')} · <b className="text-ink">{money(total)}</b>
          </span>
          <button
            type="button"
            disabled={added}
            onClick={() => {
              items.forEach((p) => add(p.id));
              setAdded(true);
              toast(t('الستاك اتضاف للسلة ⚡', 'Stack added to cart ⚡'));
            }}
            className="flex items-center gap-1.5 rounded-full bg-volt px-3 py-1.5 text-caption font-extrabold text-on-volt disabled:opacity-60"
          >
            {added ? <Check size={13} /> : <ShoppingBag size={13} />} {added ? t('اتضاف', 'Added') : t('ضيف الكل', 'Add all')}
          </button>
        </div>
      )}
    </div>
  );
}

function TrainingCard({ plan }: { plan: TrainingPlan }) {
  const [open, setOpen] = useState(0);
  return (
    <div className={shell}>
      <div className="flex items-center gap-2 border-b border-white/10 px-3 py-2.5">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-volt text-on-volt">
          <Dumbbell size={15} />
        </span>
        <p className="text-small font-extrabold text-ink">{plan.title}</p>
      </div>
      <ul className="divide-y divide-white/5">
        {plan.days.map((d, i) => (
          <li key={i}>
            <button type="button" onClick={() => setOpen(open === i ? -1 : i)} className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-start">
              <span className="min-w-0">
                <span className="block text-[0.78rem] font-extrabold text-volt">{d.day}</span>
                <span className="block truncate text-small font-bold text-ink">{d.focus}</span>
              </span>
              <ChevronDown size={16} className={cn('shrink-0 text-muted transition-transform', open === i && 'rotate-180')} />
            </button>
            <AnimatePresence initial={false}>
              {open === i && (
                <motion.ul initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3, ease: EASE }} className="overflow-hidden px-3 pb-3">
                  {d.items.map((it, k) => (
                    <li key={k} className="flex gap-2 py-0.5 text-[0.8rem] text-muted">
                      <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-volt" />
                      {it}
                    </li>
                  ))}
                </motion.ul>
              )}
            </AnimatePresence>
          </li>
        ))}
      </ul>
      {plan.notes.length > 0 && (
        <ul className="space-y-1 border-t border-white/10 bg-black/20 px-3 py-2.5">
          {plan.notes.map((x, i) => (
            <li key={i} className="text-caption text-subtle">
              • {x}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function NutritionCard({ plan }: { plan: NutritionPlan }) {
  const { t, num } = useLang();
  const macros = [
    { k: t('بروتين', 'Protein'), v: plan.protein, kcal: plan.protein * 4, c: '#d6ec1f' },
    { k: t('كارب', 'Carbs'), v: plan.carbs, kcal: plan.carbs * 4, c: '#60a5fa' },
    { k: t('دهون', 'Fat'), v: plan.fat, kcal: plan.fat * 9, c: '#f59e0b' },
  ];
  const sum = macros.reduce((s, m) => s + m.kcal, 0) || 1;
  return (
    <div className={shell}>
      <div className="border-b border-white/10 px-3 py-2.5">
        <p className="text-small font-extrabold text-ink">{plan.title}</p>
        <div className="mt-2 flex items-end justify-between">
          <p>
            <span className="num text-[2rem] leading-none text-volt" dir="ltr">
              {num(plan.calories)}
            </span>
            <span className="ms-1 text-caption text-muted">{t('سعر/يوم', 'kcal/day')}</span>
          </p>
          <p className="flex items-center gap-1 text-caption text-info">
            <Droplets size={13} /> {plan.water} {t('لتر مية', 'L water')}
          </p>
        </div>
        <div className="mt-2.5 flex h-2 overflow-hidden rounded-full">
          {macros.map((m) => (
            <motion.span key={m.k} initial={{ width: 0 }} animate={{ width: `${(m.kcal / sum) * 100}%` }} transition={{ duration: 0.9, ease: EASE }} style={{ background: m.c }} />
          ))}
        </div>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {macros.map((m) => (
            <div key={m.k} className="rounded-lg bg-black/25 px-2 py-1.5">
              <span className="block text-[0.68rem] font-bold" style={{ color: m.c }}>
                {m.k}
              </span>
              <span className="num text-[1.05rem] text-ink" dir="ltr">
                {m.v}g
              </span>
            </div>
          ))}
        </div>
      </div>
      <ul className="divide-y divide-white/5">
        {plan.meals.map((m, i) => (
          <li key={i} className="px-3 py-2">
            <span className="block text-[0.75rem] font-extrabold text-volt">{m.name}</span>
            <span className="block text-[0.8rem] text-muted">{m.items}</span>
          </li>
        ))}
      </ul>
      {plan.notes.length > 0 && (
        <ul className="space-y-1 border-t border-white/10 bg-black/20 px-3 py-2.5">
          {plan.notes.map((x, i) => (
            <li key={i} className="text-caption text-subtle">
              • {x}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function OrderCard({ id }: { id: string }) {
  const { t, n, money, lang } = useLang();
  const { orderById } = useStore();
  const o = orderById(id);
  const Arrow = lang === 'ar' ? ArrowUpLeft : ArrowUpRight;
  if (!o) return null;
  const idx = ORDER_FLOW.indexOf(o.status);
  return (
    <Link href={`/order/${o.id}`} className={cn(shell, 'block p-3 transition-colors hover:border-volt/40')}>
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2">
          <Package size={16} className="text-volt" />
          <span className="num text-[1.05rem] text-ink" dir="ltr">
            {o.id}
          </span>
        </span>
        <Pill tone={ORDER_STATUS[o.status].tone}>{n(ORDER_STATUS[o.status].label)}</Pill>
      </div>
      {o.status !== 'cancelled' && (
        <div className="mt-3 flex gap-1">
          {ORDER_FLOW.map((s, i) => (
            <span key={s} className={cn('h-1.5 flex-1 rounded-full', i <= idx ? 'bg-volt' : 'bg-white/10')} />
          ))}
        </div>
      )}
      <div className="mt-2.5 flex items-center justify-between text-caption text-muted">
        <span>
          {money(o.total)} · {n(PAY_STATUS[o.pay.status].label)}
        </span>
        <span className="flex items-center gap-1 font-bold text-volt">
          {t('تفاصيل', 'Details')} <Arrow size={12} />
        </span>
      </div>
    </Link>
  );
}

function ChallengeCardMini({ id }: { id: string }) {
  const { t, n, num, lang } = useLang();
  const { s, partsFor } = useStore();
  const c = s.challenges.find((x) => x.id === id);
  const Arrow = lang === 'ar' ? ArrowUpLeft : ArrowUpRight;
  if (!c) return null;
  const st = challengeStatus(c);
  return (
    <Link href={`/challenges/${c.id}`} className={cn(shell, 'group flex items-center gap-3 p-2.5 transition-colors hover:border-volt/40')}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={c.cover} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5 text-[0.7rem] font-bold text-volt">
          <Trophy size={11} /> {st === 'live' ? t('شغال دلوقتي', 'Live now') : st === 'upcoming' ? t('قريب', 'Upcoming') : t('خلص', 'Ended')}
        </span>
        <span className="block truncate text-small font-extrabold text-ink">{n(c.title)}</span>
        <span className="flex items-center gap-1 text-caption text-muted">
          <Users size={11} /> {num(partsFor(c.id).length)} {t('مشترك', 'joined')}
        </span>
      </span>
      <Arrow size={16} className="shrink-0 text-muted transition-colors group-hover:text-volt" />
    </Link>
  );
}

export function CardView({ card }: { card: Card }) {
  const { lang } = useLang();
  const Arrow = lang === 'ar' ? ArrowUpLeft : ArrowUpRight;
  switch (card.type) {
    case 'products':
      return <ProductsCard ids={card.ids} title={card.title} stack={card.stack} />;
    case 'training':
      return <TrainingCard plan={card.plan} />;
    case 'nutrition':
      return <NutritionCard plan={card.plan} />;
    case 'order':
      return <OrderCard id={card.id} />;
    case 'challenge':
      return <ChallengeCardMini id={card.id} />;
    case 'link':
      return (
        <Link href={card.href} className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-volt/40 bg-volt/10 px-3 py-1.5 text-caption font-extrabold text-volt transition-colors hover:bg-volt hover:text-on-volt">
          {card.label} <Arrow size={13} />
        </Link>
      );
    case 'whatsapp':
      return (
        <a href={`https://wa.me/${BRAND.whatsapp}?text=${encodeURIComponent(card.text)}`} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-2 rounded-full bg-wa px-3.5 py-2 text-caption font-extrabold text-white">
          <MessageCircle size={14} /> {lang === 'ar' ? 'كمّل مع الفريق على واتساب' : 'Continue on WhatsApp'}
        </a>
      );
  }
}
