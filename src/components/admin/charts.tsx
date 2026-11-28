'use client';

import { useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { cn, EASE } from '@/lib/utils';

/* ---------------------------------------------------------------
   Bars: vertical bar chart with hover / tap tooltips and an
   optional overlay line (e.g. orders on top of revenue).
   Mirrors naturally in RTL (time flows with the reading direction).
   --------------------------------------------------------------- */
export type BarDatum = {
  key: string;
  value: number;
  /** label under the bar (leave empty to skip) */
  tick?: string;
  /** tooltip heading */
  title: string;
  /** extra tooltip lines */
  lines?: string[];
  /** highlight (e.g. today) */
  hi?: boolean;
  /** optional overlay-line value */
  line?: number;
};

export function Bars({ data, format, height = 220, lineLabel }: { data: BarDatum[]; format: (v: number) => string; height?: number; lineLabel?: string }) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(...data.map((d) => d.value), 1);
  const hasLine = data.some((d) => d.line != null);
  const lineMax = Math.max(...data.map((d) => d.line ?? 0), 1);
  const n = data.length;
  const pts = data.map((d, i) => [((i + 0.5) / n) * 100, 100 - ((d.line ?? 0) / lineMax) * 82 - 6] as const);
  const path = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)},${y.toFixed(2)}`).join(' ');

  return (
    <div className="relative select-none" style={{ height }} onMouseLeave={() => setActive(null)}>
      {/* grid */}
      <div className="pointer-events-none absolute inset-x-0 bottom-6 top-0 flex flex-col justify-between">
        {[0, 1, 2, 3].map((g) => (
          <div key={g} className={cn('border-t', g === 3 ? 'border-line-strong' : 'border-dashed border-line')} />
        ))}
      </div>
      <span className="num pointer-events-none absolute end-0 top-0 -translate-y-1/2 bg-surface ps-1.5 text-[0.62rem] text-subtle" dir="ltr">
        {format(max)}
      </span>

      {/* bars */}
      <div className="absolute inset-x-0 bottom-6 top-0 flex items-end">
        {data.map((d, i) => {
          const h = Math.max(1.5, (d.value / max) * 100);
          const on = active === i;
          const align = i < n / 3 ? 'justify-start' : i >= (2 * n) / 3 ? 'justify-end' : 'justify-center';
          return (
            <div
              key={d.key}
              className="relative flex h-full min-w-0 flex-1 cursor-default items-end px-[1.5px] sm:px-[3px]"
              onMouseEnter={() => setActive(i)}
              onClick={() => setActive(on ? null : i)}
            >
              <motion.div
                className={cn('w-full rounded-t-[5px] transition-colors duration-200', d.hi ? 'bg-volt' : on ? 'bg-volt/75' : 'bg-volt/25')}
                initial={{ height: 0 }}
                animate={{ height: `${h}%` }}
                transition={{ type: 'spring', stiffness: 140, damping: 20, delay: 0.08 + i * 0.018 }}
              />
              <AnimatePresence>
                {on && (
                  <motion.div
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.16 }}
                    className={cn('pointer-events-none absolute inset-x-0 z-20 flex', align)}
                    style={{ bottom: `calc(${h}% + 8px)` }}
                  >
                    <div className="shrink-0 whitespace-nowrap rounded-xl border border-line-strong bg-canvas/95 px-3 py-2 text-start shadow-float backdrop-blur">
                      <div className="text-[0.68rem] text-subtle">{d.title}</div>
                      <div className="num text-[0.95rem] leading-tight text-volt">{format(d.value)}</div>
                      {d.lines?.map((ln) => (
                        <div key={ln} className="text-[0.7rem] text-muted">
                          {ln}
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>

      {/* overlay line */}
      {hasLine && (
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-6 top-0 h-[calc(100%-1.5rem)] w-full overflow-visible rtl:-scale-x-100" aria-hidden>
          <motion.path
            d={path}
            fill="none"
            stroke="rgb(var(--ink))"
            strokeOpacity={0.85}
            strokeWidth={1.6}
            vectorEffect="non-scaling-stroke"
            strokeLinejoin="round"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.2, ease: EASE, delay: 0.3 }}
          />
          {pts.map(([x, y], i) => (
            <path key={i} d={`M${x},${y} l0,0`} stroke={active === i ? 'rgb(var(--volt))' : 'rgb(var(--ink))'} strokeWidth={active === i ? 9 : 5} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          ))}
        </svg>
      )}

      {/* ticks */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex h-5 items-end">
        {data.map((d) => (
          <span key={d.key} className={cn('num min-w-0 flex-1 truncate text-center text-[0.62rem]', d.hi ? 'font-bold text-ink' : 'text-subtle')}>
            {d.tick ?? ''}
          </span>
        ))}
      </div>
      {hasLine && lineLabel && (
        <span className="pointer-events-none absolute start-0 top-0 inline-flex -translate-y-1/2 items-center gap-1.5 bg-surface pe-1.5 text-[0.62rem] text-subtle">
          <span className="h-[2px] w-3 rounded-full bg-ink" /> {lineLabel}
        </span>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------
   Donut with legend
   --------------------------------------------------------------- */
export function Donut({ rows, center, size = 150, format }: { rows: { key: string; label: ReactNode; value: number; color: string }[]; center?: ReactNode; size?: number; format?: (v: number) => string }) {
  const total = rows.reduce((n, r) => n + r.value, 0) || 1;
  let acc = 0;
  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg viewBox="0 0 42 42" className="h-full w-full -rotate-90" aria-hidden>
          <circle cx="21" cy="21" r="15.915" fill="none" stroke="rgb(var(--raised))" strokeWidth="5" />
          {rows.map((r, i) => {
            const p = (r.value / total) * 100;
            const off = acc;
            acc += p;
            return (
              <motion.circle
                key={r.key}
                cx="21"
                cy="21"
                r="15.915"
                fill="none"
                stroke={r.color}
                strokeWidth="5"
                strokeDashoffset={-off}
                initial={{ strokeDasharray: '0 100' }}
                animate={{ strokeDasharray: `${Math.max(0, p - 0.6)} ${100 - Math.max(0, p - 0.6)}` }}
                transition={{ duration: 1, ease: EASE, delay: 0.1 + i * 0.08 }}
              />
            );
          })}
        </svg>
        {center && <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{center}</div>}
      </div>
      <ul className="w-full min-w-0 flex-1 space-y-2">
        {rows.map((r) => (
          <li key={r.key} className="flex items-center gap-2.5 text-small">
            <span className="h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: r.color }} />
            <span className="min-w-0 flex-1 truncate text-ink">{r.label}</span>
            {format && (
              <span className="num shrink-0 text-subtle" dir="ltr">
                {format(r.value)}
              </span>
            )}
            <span className="num w-10 shrink-0 text-end text-muted" dir="ltr">
              {Math.round((r.value / total) * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------------------------------------------------------------
   Funnel
   --------------------------------------------------------------- */
export function Funnel({ steps, format }: { steps: { key: string; label: string; value: number }[]; format: (v: number) => string }) {
  const top = Math.max(steps[0]?.value ?? 1, 1);
  return (
    <ol className="space-y-2.5">
      {steps.map((s, i) => {
        const w = Math.max(6, (s.value / top) * 100);
        const conv = i ? (s.value / Math.max(steps[i - 1].value, 1)) * 100 : 100;
        return (
          <li key={s.key}>
            <div className="mb-1 flex items-center justify-between gap-2 text-small">
              <span className="truncate text-ink">{s.label}</span>
              <span className="flex shrink-0 items-center gap-2">
                <span className="num text-ink" dir="ltr">
                  {format(s.value)}
                </span>
                {i > 0 && (
                  <span className="num rounded-full bg-raised px-1.5 text-[0.66rem] text-muted" dir="ltr">
                    {conv.toFixed(conv < 10 ? 1 : 0)}%
                  </span>
                )}
              </span>
            </div>
            <div className="h-7 overflow-hidden rounded-lg bg-inset">
              <motion.div
                className="h-full rounded-lg"
                style={{ background: `rgb(var(--volt) / ${1 - i * 0.2})` }}
                initial={{ width: 0 }}
                animate={{ width: `${w}%` }}
                transition={{ type: 'spring', stiffness: 90, damping: 18, delay: 0.1 + i * 0.1 }}
              />
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/* ---------------------------------------------------------------
   Progress bar
   --------------------------------------------------------------- */
export function Meter({ value, max = 100, color, className }: { value: number; max?: number; color?: string; className?: string }) {
  const p = Math.max(0, Math.min(100, (value / (max || 1)) * 100));
  return (
    <div className={cn('h-1.5 overflow-hidden rounded-full bg-raised', className)}>
      <motion.div className="h-full rounded-full" style={{ background: color ?? 'rgb(var(--volt))' }} initial={{ width: 0 }} animate={{ width: `${p}%` }} transition={{ duration: 0.9, ease: EASE }} />
    </div>
  );
}
