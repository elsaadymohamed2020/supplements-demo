'use client';

import { useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { Globe, ImageOff, MessageCircle, Music2, Search, TrendingDown, TrendingUp, X, type LucideIcon } from 'lucide-react';
import { useLang } from '@/context/LangContext';
import { CHANNEL, ORDER_STATUS, PAY_METHOD, PAY_STATUS } from '@/lib/labels';
import { cn, EASE } from '@/lib/utils';
import type { Channel, OrderStatus, PayMethod, PayStatus } from '@/store/types';
import { CountUp, Modal, Pill, Skeleton, Sparkline } from '@/components/ui';

/* ---------- motion presets ---------- */
export const SPRING = { type: 'spring', stiffness: 320, damping: 32 } as const;
export const fadeUp = (i = 0) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.55, ease: EASE, delay: Math.min(i, 12) * 0.045 },
});

/* ---------- layout ---------- */
export function PageHead({ eyebrow, title, sub, actions }: { eyebrow?: ReactNode; title: ReactNode; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <motion.div {...fadeUp(0)} className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <div className="eyebrow mb-2">{eyebrow}</div>}
        <h1 className="h-display text-[1.9rem] text-ink sm:text-[2.3rem]">{title}</h1>
        {sub && <p className="mt-1.5 text-small text-muted">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </motion.div>
  );
}

export function Panel({
  title,
  sub,
  action,
  children,
  className,
  i = 0,
  bodyClass,
}: {
  title?: ReactNode;
  sub?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  i?: number;
  bodyClass?: string;
}) {
  return (
    <motion.section {...fadeUp(i)} className={cn('card min-w-0 p-4 sm:p-5', className)}>
      {(title || action) && (
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            {title && <h2 className="truncate text-[1rem] font-bold text-ink">{title}</h2>}
            {sub && <p className="mt-0.5 text-caption text-subtle">{sub}</p>}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      <div className={bodyClass}>{children}</div>
    </motion.section>
  );
}

export function PageSkeleton({ cards = 4 }: { cards?: number }) {
  return (
    <div className="space-y-5">
      <Skeleton className="h-12 w-56" />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {Array.from({ length: cards }).map((_, i) => (
          <Skeleton key={i} className="h-32" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Skeleton className="h-72 xl:col-span-2" />
        <Skeleton className="h-72" />
      </div>
    </div>
  );
}

/* ---------- numbers ---------- */
export function Delta({ value, label, invert }: { value: number; label?: string; invert?: boolean }) {
  const up = value >= 0;
  const good = invert ? !up : up;
  const Icon = up ? TrendingUp : TrendingDown;
  return (
    <span className={cn('inline-flex items-center gap-1 whitespace-nowrap rounded-full px-1.5 py-0.5 text-[0.7rem] font-bold', good ? 'bg-ok/10 text-ok' : 'bg-red/10 text-red')}>
      <Icon size={12} strokeWidth={2.4} />
      <span className="num" dir="ltr">
        {up ? '+' : ''}
        {value}%
      </span>
      {label && <span className="font-medium text-subtle">{label}</span>}
    </span>
  );
}

export function Kpi({
  i = 0,
  label,
  value,
  format,
  delta,
  deltaLabel,
  series,
  Icon,
  hint,
  className,
  hero,
}: {
  i?: number;
  label: string;
  value: number;
  format?: (v: number) => string;
  delta?: number;
  deltaLabel?: string;
  series?: number[];
  Icon: LucideIcon;
  hint?: ReactNode;
  className?: string;
  hero?: boolean;
}) {
  return (
    <motion.div
      {...fadeUp(i)}
      className={cn(
        'card relative min-w-0 overflow-hidden p-4 sm:p-5',
        hero && 'border-volt/30 bg-[radial-gradient(120%_120%_at_100%_0%,rgb(var(--volt)/0.10),transparent_55%)]',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-small font-semibold text-muted">{label}</span>
        <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-xl', hero ? 'bg-volt text-on-volt' : 'bg-raised text-volt')}>
          <Icon size={15} strokeWidth={2.2} />
        </span>
      </div>
      <div className="num mt-3 truncate text-[clamp(1.45rem,2.3vw,2.05rem)] leading-none text-ink">
        <CountUp value={value} format={format} />
      </div>
      {(delta != null || hint) && (
        <div className="mt-3 min-w-0">
          {delta != null ? (
            <div className="max-w-full overflow-hidden">
              <Delta value={delta} label={deltaLabel} />
            </div>
          ) : null}
          {hint && <div className="mt-1 truncate text-caption text-subtle">{hint}</div>}
        </div>
      )}
      {series && series.length > 1 && <Sparkline values={series} className="mt-3 h-9 w-full" />}
    </motion.div>
  );
}

/** Small inline stat used in strips */
export function Stat({ label, value, tone, Icon }: { label: string; value: ReactNode; tone?: 'volt' | 'warn' | 'red' | 'ok' | 'info'; Icon?: LucideIcon }) {
  const toneCls = { volt: 'text-volt', warn: 'text-warn', red: 'text-red', ok: 'text-ok', info: 'text-info' } as const;
  return (
    <div className="min-w-0 rounded-2xl border border-line bg-inset px-3.5 py-3">
      <div className="flex items-center gap-1.5 text-caption text-subtle">
        {Icon && <Icon size={13} className={tone ? toneCls[tone] : 'text-muted'} />}
        <span className="truncate">{label}</span>
      </div>
      <div className={cn('num mt-1 truncate text-[1.35rem] leading-tight', tone ? toneCls[tone] : 'text-ink')}>{value}</div>
    </div>
  );
}

/* ---------- media ---------- */
export function Thumb({ src, className, alt = '', rounded = 'rounded-xl' }: { src?: string; className?: string; alt?: string; rounded?: string }) {
  const [err, setErr] = useState(false);
  return (
    <span className={cn('relative flex shrink-0 items-center justify-center overflow-hidden bg-raised text-subtle', rounded, className)}>
      {src && !err ? <img src={src} alt={alt} loading="lazy" onError={() => setErr(true)} className="h-full w-full object-cover" /> : <ImageOff size={14} />}
    </span>
  );
}

/* ---------- tags ---------- */
export function OrderPill({ status, className }: { status: OrderStatus; className?: string }) {
  const { n } = useLang();
  return (
    <Pill tone={ORDER_STATUS[status].tone} className={className}>
      {n(ORDER_STATUS[status].label)}
    </Pill>
  );
}
export function PayPill({ status, className }: { status: PayStatus; className?: string }) {
  const { n } = useLang();
  return (
    <Pill tone={PAY_STATUS[status].tone} className={className}>
      {n(PAY_STATUS[status].label)}
    </Pill>
  );
}
export function MethodTag({ method, full, className }: { method: PayMethod; full?: boolean; className?: string }) {
  const { n } = useLang();
  const m = PAY_METHOD[method];
  return (
    <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap text-small text-ink', className)}>
      <span className="h-2 w-2 shrink-0 rounded-[3px]" style={{ background: m.color }} />
      {n(full ? m.label : m.short)}
    </span>
  );
}
const CH_ICON: Record<Channel, { Icon: LucideIcon; cls: string }> = {
  site: { Icon: Globe, cls: 'text-volt' },
  whatsapp: { Icon: MessageCircle, cls: 'text-wa' },
  tiktok: { Icon: Music2, cls: 'text-ink' },
};
export function ChannelTag({ channel, iconOnly }: { channel: Channel; iconOnly?: boolean }) {
  const { n } = useLang();
  const c = CH_ICON[channel];
  return (
    <span title={n(CHANNEL[channel])} className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-raised px-2 py-0.5 text-[0.7rem] font-semibold text-muted">
      <c.Icon size={11} className={c.cls} strokeWidth={2.4} />
      {!iconOnly && n(CHANNEL[channel])}
    </span>
  );
}
export function NewTag() {
  const { t } = useLang();
  return <span className="caps shrink-0 rounded-full bg-volt px-1.5 py-px text-[0.6rem] font-black leading-4 text-on-volt shadow-volt">{t('جديد', 'NEW')}</span>;
}
/** Order ids, refs, phones: always LTR */
export function Ltr({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span dir="ltr" className={cn('num inline-block', className)}>
      {children}
    </span>
  );
}

/* ---------- inputs ---------- */
export function SearchBox({ value, onChange, placeholder, className }: { value: string; onChange: (v: string) => void; placeholder: string; className?: string }) {
  const { t } = useLang();
  return (
    <label className={cn('relative block min-w-0', className)}>
      <Search size={16} className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-subtle" />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="field h-11 py-0 pe-10 ps-11 text-small" />
      {value && (
        <button type="button" onClick={() => onChange('')} aria-label={t('امسح', 'Clear')} className="absolute end-3 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full bg-raised text-muted hover:text-ink">
          <X size={12} />
        </button>
      )}
    </label>
  );
}

/** Pill tabs with a count, animated with a shared layoutId */
export function CountTabs<K extends string>({ id, value, onChange, items }: { id: string; value: K; onChange: (k: K) => void; items: { k: K; label: string; count?: number }[] }) {
  return (
    <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
      {items.map((it) => {
        const on = it.k === value;
        return (
          <button
            key={it.k}
            type="button"
            onClick={() => onChange(it.k)}
            className={cn('relative inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-small font-semibold transition-colors', on ? 'border-transparent text-on-volt' : 'border-line-strong text-muted hover:border-ink hover:text-ink')}
          >
            {on && <motion.span layoutId={`ct-${id}`} className="absolute inset-0 rounded-full bg-volt" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
            <span className="relative">{it.label}</span>
            {it.count != null && <span className={cn('num relative rounded-full px-1.5 text-[0.68rem] leading-[18px]', on ? 'bg-on-volt/15' : 'bg-raised text-subtle')}>{it.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

/* ---------- confirm ---------- */
export function Confirm({
  open,
  onClose,
  title,
  body,
  confirmLabel,
  onConfirm,
  danger,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  body?: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  danger?: boolean;
}) {
  const { t } = useLang();
  return (
    <Modal open={open} onClose={onClose} title={title} size="sm">
      {body && <p className="text-small leading-6 text-muted">{body}</p>}
      <div className="mt-5 flex gap-2">
        <button
          type="button"
          onClick={() => {
            onConfirm();
            onClose();
          }}
          className={cn('btn flex-1', danger ? 'bg-red text-white hover:bg-red/90' : 'btn-volt')}
        >
          {confirmLabel}
        </button>
        <button type="button" onClick={onClose} className="btn-ghost flex-1">
          {t('رجوع', 'Back')}
        </button>
      </div>
    </Modal>
  );
}

export const Skel = Skeleton;
