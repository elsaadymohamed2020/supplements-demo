'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Star, X } from 'lucide-react';
import { useLang } from '@/context/LangContext';
import { TONE, TONE_DOT, type Tone } from '@/lib/labels';
import { cn, EASE } from '@/lib/utils';
import type { Member } from '@/store/types';

/* ---------- pills & badges ---------- */
export function Pill({ tone, children, className, dot = true }: { tone: Tone; children: ReactNode; className?: string; dot?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[0.72rem] font-semibold ring-1 ring-inset', TONE[tone], className)}>
      {dot && <span className={cn('h-1.5 w-1.5 rounded-full', TONE_DOT[tone])} />}
      {children}
    </span>
  );
}

export function Stars({ value, size = 13, className }: { value: number; size?: number; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-0.5', className)} aria-label={`${value} / 5`}>
      {[0, 1, 2, 3, 4].map((i) => (
        <Star key={i} size={size} className={i < Math.round(value) ? 'fill-volt text-volt' : 'text-line-strong'} strokeWidth={1.5} />
      ))}
    </span>
  );
}

export function Avatar({ m, size = 36, className }: { m?: Pick<Member, 'name' | 'hue'> | null; size?: number; className?: string }) {
  if (!m) return null;
  const parts = m.name.trim().split(/\s+/);
  const txt = (parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '');
  return (
    <span
      className={cn('flex shrink-0 items-center justify-center rounded-full font-bold text-black', className)}
      style={{ width: size, height: size, fontSize: size * 0.36, background: `hsl(${m.hue} 70% 72%)` }}
      aria-hidden
    >
      {txt}
    </span>
  );
}

export function BrandAvatar({ size = 36 }: { size?: number }) {
  return (
    <span className="flex shrink-0 items-center justify-center rounded-full bg-volt text-on-volt" style={{ width: size, height: size }} aria-hidden>
      <Mark className="h-[55%] w-[55%]" />
    </span>
  );
}

/** The "F" bolt mark — a simple original glyph in the brand's spirit; drop the real logo into /public/brand if needed. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden fill="currentColor">
      <path d="M6 3h22l-3.2 6H13.4l-1 3.2h9.4l-3.1 5.8h-8.1L7.6 29H2.4L10 9H4.2z" />
    </svg>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-2xl bg-raised', className)} />;
}

/* ---------- segmented / switch ---------- */
export function Segmented<T extends string>({ value, options, onChange, id, className }: { value: T; options: { value: T; label: ReactNode }[]; onChange: (v: T) => void; id: string; className?: string }) {
  return (
    <div className={cn('no-scrollbar flex max-w-full gap-1 overflow-x-auto rounded-full border border-line bg-inset p-1', className)}>
      {options.map((o) => (
        <button key={o.value} type="button" onClick={() => onChange(o.value)} className="relative whitespace-nowrap rounded-full px-3.5 py-1.5 text-small font-semibold">
          {value === o.value && <motion.span layoutId={`seg-${id}`} className="absolute inset-0 rounded-full bg-volt" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
          <span className={cn('relative z-10', value === o.value ? 'text-on-volt' : 'text-muted hover:text-ink')}>{o.label}</span>
        </button>
      ))}
    </div>
  );
}

export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={cn('relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-300', on ? 'bg-volt' : 'bg-line-strong')}
    >
      <motion.span layout transition={{ type: 'spring', stiffness: 500, damping: 32 }} className={cn('absolute h-5 w-5 rounded-full shadow', on ? 'end-0.5 bg-on-volt' : 'start-0.5 bg-ink')} />
    </button>
  );
}

/* ---------- overlays ---------- */
/* count open overlays so closing a modal stacked on a sheet doesn't unlock page scroll */
let openOverlays = 0;
function useOverlay(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const root = document.documentElement;
    openOverlays += 1;
    root.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    setTimeout(() => ref.current?.querySelector<HTMLElement>('[data-autofocus], button')?.focus(), 60);
    return () => {
      openOverlays = Math.max(0, openOverlays - 1);
      if (openOverlays === 0) root.style.overflow = '';
      window.removeEventListener('keydown', onKey);
      prev?.focus?.();
    };
  }, [open, onClose]);
  return ref;
}

export function Sheet({ open, onClose, title, children, footer, wide }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  const { dir, t } = useLang();
  const ref = useOverlay(open, onClose);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[90] flex justify-end" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div aria-hidden className="absolute inset-0 bg-black/60 backdrop-blur-[3px]" onClick={onClose} />
          <motion.div
            ref={ref}
            role="dialog"
            aria-modal="true"
            className={cn('relative flex h-full w-full flex-col bg-canvas shadow-float ring-1 ring-line', wide ? 'max-w-[560px]' : 'max-w-[440px]')}
            initial={{ x: dir === 'rtl' ? '-100%' : '100%' }}
            animate={{ x: 0 }}
            exit={{ x: dir === 'rtl' ? '-100%' : '100%' }}
            transition={{ duration: 0.45, ease: EASE }}
          >
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <h2 className="text-[1.1rem] font-bold text-ink">{title}</h2>
              <button type="button" onClick={onClose} aria-label={t('إغلاق', 'Close')} className="flex h-9 w-9 items-center justify-center rounded-full border border-line-strong text-ink hover:border-ink">
                <X size={16} />
              </button>
            </div>
            <div data-lenis-prevent className="slim-scroll flex-1 overflow-y-auto p-5">
              {children}
            </div>
            {footer && <div className="border-t border-line p-5">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Modal({ open, onClose, title, children, size = 'md' }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; size?: 'sm' | 'md' | 'lg' }) {
  const { t } = useLang();
  const ref = useOverlay(open, onClose);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[95] flex items-end justify-center sm:items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div aria-hidden className="absolute inset-0 bg-black/60 backdrop-blur-[3px]" onClick={onClose} />
          <motion.div
            ref={ref}
            role="dialog"
            aria-modal="true"
            data-lenis-prevent
            className={cn('slim-scroll relative max-h-[92svh] w-full overflow-y-auto rounded-t-3xl bg-canvas shadow-float ring-1 ring-line sm:rounded-3xl', size === 'sm' ? 'max-w-[420px]' : size === 'lg' ? 'max-w-[720px]' : 'max-w-[560px]')}
            initial={{ y: 40, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 30, opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.4, ease: EASE }}
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-canvas/90 px-5 py-4 backdrop-blur-md sm:px-6">
              <h2 className="text-[1.1rem] font-bold text-ink">{title}</h2>
              <button type="button" onClick={onClose} aria-label={t('إغلاق', 'Close')} className="flex h-9 w-9 items-center justify-center rounded-full border border-line-strong text-ink hover:border-ink">
                <X size={16} />
              </button>
            </div>
            <div className="p-5 sm:p-6">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------- toasts ---------- */
type ToastFn = (msg: string) => void;
const Toasts = createContext<ToastFn>(() => {});
export const useToast = () => useContext(Toasts);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<{ id: number; msg: string }[]>([]);
  const push = useCallback((msg: string) => {
    const id = Date.now() + Math.random();
    setItems((x) => [...x.slice(-2), { id, msg }]);
    setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), 2800);
  }, []);
  return (
    <Toasts.Provider value={push}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-[120] flex flex-col items-center gap-2 px-4 sm:bottom-8">
        <AnimatePresence>
          {items.map((i) => (
            <motion.div
              key={i.id}
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.35, ease: EASE }}
              className="flex items-center gap-2.5 rounded-full bg-volt py-2.5 pe-5 ps-3 text-small font-bold text-on-volt shadow-float"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-black/15">
                <Check size={13} strokeWidth={3} />
              </span>
              {i.msg}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </Toasts.Provider>
  );
}

/* ---------- charts ---------- */
export function Sparkline({ values, className }: { values: number[]; className?: string }) {
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const w = 100;
  const h = 32;
  const pts = values.map((v, i) => [(i / Math.max(values.length - 1, 1)) * w, h - ((v - min) / (max - min || 1)) * (h - 4) - 2]);
  const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className={cn('h-8 w-24 overflow-visible text-volt', className)} aria-hidden>
      <path d={`${d} L${w},${h} L0,${h} Z`} className="fill-current opacity-[0.1]" />
      <motion.path d={d} fill="none" stroke="currentColor" strokeWidth="1.6" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.2, ease: EASE }} />
    </svg>
  );
}

/** Horizontal bar list — used for breakdowns (payment split, governorates, categories). */
export function BarList({ rows, format }: { rows: { label: ReactNode; value: number; color?: string }[]; format?: (v: number) => string }) {
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <ul className="space-y-3">
      {rows.map((r, i) => (
        <li key={i}>
          <div className="mb-1 flex items-center justify-between gap-3 text-small">
            <span className="truncate text-ink">{r.label}</span>
            <span className="num shrink-0 text-muted" dir="ltr">
              {format ? format(r.value) : r.value}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-raised">
            <motion.div className="h-full rounded-full" style={{ background: r.color ?? 'rgb(var(--volt))' }} initial={{ width: 0 }} animate={{ width: `${(r.value / max) * 100}%` }} transition={{ duration: 0.9, ease: EASE, delay: i * 0.05 }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function Empty({ icon, title, sub, action }: { icon?: ReactNode; title: ReactNode; sub?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-dashed border-line-strong px-6 py-12 text-center">
      {icon && <div className="flex h-12 w-12 items-center justify-center rounded-full bg-raised text-volt">{icon}</div>}
      <p className="font-bold text-ink">{title}</p>
      {sub && <p className="max-w-sm text-small text-muted">{sub}</p>}
      {action}
    </div>
  );
}

/** Animated number that counts up when it first renders */
export function CountUp({ value, format, className }: { value: number; format?: (v: number) => string; className?: string }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const from = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / 900);
      const e = 1 - Math.pow(1 - p, 3);
      setV(from + (value - from) * e);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <span className={className}>{format ? format(Math.round(v)) : Math.round(v)}</span>;
}
