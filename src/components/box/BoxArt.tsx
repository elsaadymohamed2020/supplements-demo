'use client';

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { productById } from '@/data/catalog';
import { isLight } from '@/data/art';
import { boxHex, type BoxPick } from '@/lib/box';
import { cn } from '@/lib/utils';
import { stageStyle } from '@/components/art/ProductArt';
import { renderKey } from '@/components/art/three/spec';

type Pick = BoxPick & { id?: string };

/** "Creatine · Iso Whey · Shaker" for cart lines, orders and WhatsApp messages */
export const boxNames = (picks: BoxPick[], n: (l: { ar: string; en: string }) => string) =>
  picks.map((pk) => {
    const p = productById(pk.pid);
    if (!p) return pk.pid;
    const fl = p.flavors?.find((f) => f.id === pk.flavor);
    const size = p.sizes.length > 1 ? p.sizes.find((z) => z.id === pk.size) : undefined;
    const extra = [fl && p.flavors!.length > 1 ? n(fl.name) : '', size ? n(size.label) : ''].filter(Boolean).join(' ');
    return extra ? `${n(p.name)} (${extra})` : n(p.name);
  });
const TILT = [-5, 4, -3, 6, -6, 3];

/** where each item stands: one row up to 3 items, then a raised back row + a front row */
function layout(n: number) {
  const rows = n <= 3 ? [n] : [Math.ceil(n / 2), Math.floor(n / 2)];
  const out: { left: number; bottom: number; w: number; z: number }[] = [];
  rows.forEach((k, r) => {
    const w = n <= 3 ? 36 : r === 0 ? 28 : 31;
    const gap = k > 1 ? Math.min(n <= 3 ? 25 : 27, 58 / (k - 1)) : 0;
    const shift = rows.length > 1 && r === 1 ? (k < rows[0] ? 0 : 6) : 0;
    for (let i = 0; i < k; i++) {
      const centre = 50 - ((k - 1) * gap) / 2 + i * gap + shift;
      out.push({ left: centre - w / 2, bottom: n <= 3 ? 23 : r === 0 ? 36 : 25, w, z: r + 1 });
    }
  });
  return out;
}

/**
 * The customer's box: their picks standing in an open FORMETAK box, printed with their name.
 * Pure DOM over the baked product renders, so it is cheap enough for cart thumbnails too.
 */
export function BoxArt({ picks, color, name, className, small, hint }: { picks: Pick[]; color: string; name?: string; className?: string; small?: boolean; hint?: string }) {
  const reduce = useReducedMotion();
  const hex = boxHex(color);
  const ink = isLight(hex) ? '#0b0b0b' : '#ffffff';
  const label = (name ?? '').trim() || 'FORMETAK';
  const slots = layout(Math.max(1, picks.length));
  const animate = !small && !reduce;
  return (
    <div className={cn('relative isolate overflow-hidden', className)} style={{ ...stageStyle(hex), containerType: 'inline-size' }}>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/25 to-transparent" />
      {/* lid leaning against the back */}
      <div className="absolute inset-x-[21%] top-[15%] h-[31%] rounded-[5%] bg-gradient-to-b from-[#202020] to-[#0d0d0d] shadow-[0_20px_40px_-18px_rgba(0,0,0,0.7)]" style={{ transform: 'perspective(700px) rotateX(16deg) rotate(-6deg)' }}>
        <span className="absolute inset-y-0 left-1/2 w-[11%] -translate-x-1/2" style={{ background: hex }} />
        <span className="absolute inset-x-0 top-[42%] h-[16%]" style={{ background: hex }} />
        <span className="absolute left-1/2 top-[50%] flex -translate-x-1/2 -translate-y-1/2 gap-[1cqw]">
          <span className="block h-[5cqw] w-[7cqw] -rotate-[24deg] rounded-full border-[1.4cqw]" style={{ borderColor: hex }} />
          <span className="block h-[5cqw] w-[7cqw] rotate-[24deg] rounded-full border-[1.4cqw]" style={{ borderColor: hex }} />
        </span>
      </div>
      {/* inside back wall */}
      <div className="absolute inset-x-[10.5%] top-[49%] h-[13%] bg-gradient-to-b from-[#050505] to-[#151515]" style={{ clipPath: 'polygon(3% 0, 97% 0, 100% 100%, 0 100%)' }} />

      {/* products */}
      <AnimatePresence initial={false}>
        {picks.map((pk, i) => {
          const p = productById(pk.pid);
          const s = slots[i];
          if (!p || !s) return null;
          return (
            <motion.div
              key={pk.id ?? `${pk.pid}-${i}`}
              layout={animate ? 'position' : false}
              initial={animate ? { y: '-70%', opacity: 0, rotate: 0 } : false}
              animate={{ y: 0, opacity: 1, rotate: TILT[i % TILT.length] }}
              exit={animate ? { y: '-30%', opacity: 0, scale: 0.8, transition: { duration: 0.25 } } : undefined}
              transition={{ type: 'spring', stiffness: 260, damping: 20 }}
              className="absolute aspect-[4/5]"
              style={{ left: `${s.left}%`, bottom: `${s.bottom}%`, width: `${s.w}%`, zIndex: s.z }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/renders/${renderKey(p, pk.flavor)}.webp`} alt="" draggable={false} className="h-full w-full object-contain drop-shadow-[0_10px_14px_rgba(0,0,0,0.35)]" />
            </motion.div>
          );
        })}
      </AnimatePresence>

      {/* empty slots */}
      {picks.length === 0 &&
        [0, 1, 2].map((i) => (
          <span
            key={i}
            className="absolute bottom-[38%] flex aspect-square w-[18%] items-center justify-center rounded-2xl border-2 border-dashed border-black/25 text-[6cqw] font-bold text-black/30"
            style={{ left: `${23 + i * 18.5}%`, zIndex: 1 }}
          >
            +
          </span>
        ))}

      {/* front panel with the printed name */}
      <div className="absolute inset-x-[8%] bottom-[7%] top-[60%] z-10 overflow-hidden rounded-b-[7%] rounded-t-[2%] bg-gradient-to-b from-[#1f1f1f] via-[#141414] to-[#0b0b0b] shadow-[0_34px_40px_-22px_rgba(0,0,0,0.75)]">
        <span className="absolute inset-x-0 top-0 h-[3%] bg-white/10" />
        <span className="absolute inset-y-0 left-1/2 w-[9%] -translate-x-1/2 opacity-90" style={{ background: hex }} />
        <div className="absolute inset-x-0 top-[22%] flex h-[42%] items-center justify-center px-[6%]" style={{ background: hex }}>
          <span
            className="truncate font-display uppercase leading-none"
            dir="auto"
            style={{ color: ink, fontSize: `${Math.min(12, 66 / Math.max(5, label.length))}cqw` }}
          >
            {label}
          </span>
        </div>
        {!small && (
          <span className="caps absolute inset-x-0 bottom-[11%] text-center text-[2.6cqw] font-bold tracking-[0.3em] text-white/55" dir="ltr">
            FORMETAK BOX
          </span>
        )}
      </div>

      {hint && picks.length === 0 && (
        <p className="absolute inset-x-6 top-[7%] z-20 text-center text-[3.4cqw] font-bold text-black/60">{hint}</p>
      )}
    </div>
  );
}
