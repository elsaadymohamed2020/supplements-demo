'use client';

import { useEffect, useState, type PointerEvent, type ReactNode } from 'react';
import { AnimatePresence, motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion';
import { isKit, type Product } from '@/data/catalog';
import { accentOf, stageAccentOf, artOf } from '@/data/art';
import { useLang } from '@/context/LangContext';
import { ProductArt, stageStyle } from '@/components/art/ProductArt';
import { Mark } from '@/components/ui';
import { cn, EASE } from '@/lib/utils';

/** Gradient layers stacked on top of each other, so a new accent cross-fades in instead of snapping. */
export function StageBackdrop({ accent, className }: { accent: string; className?: string }) {
  const [layers, setLayers] = useState([{ id: 0, accent }]);
  useEffect(() => {
    setLayers((l) => (l[l.length - 1].accent === accent ? l : [...l.slice(-2), { id: l[l.length - 1].id + 1, accent }]));
  }, [accent]);
  return (
    <div aria-hidden className={cn('absolute inset-0', className)}>
      {layers.map((layer, i) => (
        <motion.div
          key={layer.id}
          className="absolute inset-0"
          style={stageStyle(layer.accent)}
          initial={layer.id === 0 ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.75, ease: EASE }}
          onAnimationComplete={() => {
            if (i === layers.length - 1 && layers.length > 1) setLayers((l) => l.slice(-1));
          }}
        />
      ))}
    </div>
  );
}

/** Circular "100% original" seal that slowly spins (CSS animation, so reduced-motion stops it). */
function Seal() {
  const { t, lang } = useLang();
  const txt = t('أصلي ١٠٠٪ • كود تحقق على كل علبة • ', '100% ORIGINAL • VERIFIED • FORMETAK • ');
  return (
    <div className="relative h-[76px] w-[76px] shrink-0 rounded-full bg-black/85 text-volt shadow-float backdrop-blur sm:h-[88px] sm:w-[88px]">
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full animate-spin-slow" aria-hidden>
        <defs>
          <path id="pdp-seal" d="M50,50 m-37,0 a37,37 0 1,1 74,0 a37,37 0 1,1 -74,0" />
        </defs>
        <text fontSize={lang === 'ar' ? 10 : 9.2} fontWeight={800} fill="currentColor" letterSpacing={lang === 'ar' ? 0 : 1.6} style={{ fontFamily: 'var(--font-body), sans-serif' }}>
          <textPath href="#pdp-seal">{txt}</textPath>
        </text>
      </svg>
      <span className="absolute inset-0 m-auto flex h-8 w-8 items-center justify-center rounded-full bg-volt text-on-volt">
        <Mark className="h-4 w-4" />
      </span>
    </div>
  );
}

type StageProps = {
  p: Product;
  flavor?: string;
  onFlavor?: (id: string) => void;
  top?: ReactNode;
  className?: string;
};

/** Immersive product stage: cross-fading colour field, giant ghost word, packaging that spins in on flavour change,
    and a light mouse-tilt parallax on desktop. */
export function PdpStage({ p, flavor, onFlavor, top, className }: StageProps) {
  const { t, n } = useLang();
  const reduce = useReducedMotion();
  const art = artOf(p);
  const accent = stageAccentOf(p, flavor);
  const fl = p.flavors?.find((f) => f.id === flavor);

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 110, damping: 18, mass: 0.6 });
  const sy = useSpring(my, { stiffness: 110, damping: 18, mass: 0.6 });
  const rotY = useTransform(sx, [-0.5, 0.5], [-11, 11]);
  const rotX = useTransform(sy, [-0.5, 0.5], [8, -8]);
  const artX = useTransform(sx, [-0.5, 0.5], [-16, 16]);
  const artY = useTransform(sy, [-0.5, 0.5], [-10, 10]);
  const wordX = useTransform(sx, [-0.5, 0.5], [34, -34]);
  const wordY = useTransform(sy, [-0.5, 0.5], [18, -18]);
  const gx = useTransform(sx, [-0.5, 0.5], [20, 80]);
  const gy = useTransform(sy, [-0.5, 0.5], [10, 70]);
  const glare = useMotionTemplate`radial-gradient(520px circle at ${gx}% ${gy}%, rgb(255 255 255 / 0.22), transparent 62%)`;

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reduce || e.pointerType !== 'mouse') return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  };
  const onLeave = () => {
    mx.set(0);
    my.set(0);
  };

  const word = art.word;
  const fs = Math.min(250, 1000 / (word.length * 0.5));

  return (
    <div onPointerMove={onMove} onPointerLeave={onLeave} className={cn('relative isolate overflow-hidden', className)}>
      <StageBackdrop accent={accent} />
      {/* studio light + floor vignette */}
      <motion.div aria-hidden className="pointer-events-none absolute inset-0 hidden lg:block" style={{ background: glare }} />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/30 via-black/5 to-transparent" />
      <div aria-hidden className="pointer-events-none absolute inset-x-[12%] bottom-[9%] h-[14%] rounded-[50%] bg-black/25 blur-2xl" />

      {/* ghost word */}
      <motion.div aria-hidden className="pointer-events-none absolute inset-x-0 top-[16%] flex justify-center" style={reduce ? undefined : { x: wordX, y: wordY }}>
        <svg viewBox="0 0 1000 260" className="w-[94%]">
          <text x="500" y={130 + fs * 0.36} textAnchor="middle" direction="ltr" fontSize={fs} fill="#000" fillOpacity="0.1" style={{ fontFamily: 'var(--font-anton), Impact, sans-serif' }}>
            {word}
          </text>
        </svg>
      </motion.div>

      {/* packaging */}
      <div className="absolute inset-0 flex items-center justify-center pb-[6%] pt-[10%]">
        <motion.div className="relative aspect-[4/5] h-[82%] max-w-[88%]" style={reduce ? undefined : { rotateX: rotX, rotateY: rotY, x: artX, y: artY, transformPerspective: 1100 }}>
          <div className="absolute inset-0 animate-float">
            <AnimatePresence initial={false}>
              <motion.div
                key={flavor ?? 'base'}
                className="absolute inset-0"
                initial={{ opacity: 0, rotateY: -75, y: 36, scale: 0.9 }}
                animate={{ opacity: 1, rotateY: 0, y: 0, scale: 1 }}
                exit={{ opacity: 0, rotateY: 75, y: -24, scale: 0.94 }}
                transition={{ duration: 0.6, ease: EASE }}
                style={{ transformPerspective: 900 }}
              >
                <ProductArt p={p} flavor={flavor} className="h-full w-full" />
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>
      </div>

      {/* overlays */}
      <div className="absolute inset-x-4 top-4 flex items-start justify-between gap-3 sm:inset-x-6 sm:top-6">
        <div className="flex min-w-0 flex-wrap items-center gap-2">{top}</div>
        <Seal />
      </div>

      <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3 sm:inset-x-6 sm:bottom-6">
        <div className="min-w-0 text-black">
          <p className="caps text-[0.68rem] opacity-60">{fl ? (isKit(p) ? t('اللون', 'Colour') : t('الطعم', 'Flavour')) : t('العبوة', 'Pack')}</p>
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={fl?.id ?? 'spec'}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3, ease: EASE }}
              className="h-display truncate text-[1.35rem] sm:text-[1.7rem]"
            >
              {fl ? n(fl.name) : <span dir="ltr">{art.spec || art.sub}</span>}
            </motion.p>
          </AnimatePresence>
        </div>
        {p.flavors && p.flavors.length > 1 && onFlavor && (
          <div className="flex shrink-0 items-center gap-1.5 rounded-full bg-black/80 p-1.5 backdrop-blur" role="radiogroup" aria-label={isKit(p) ? t('اختار اللون', 'Choose colour') : t('اختار الطعم', 'Choose flavour')}>
            {p.flavors.map((f) => (
              <button
                key={f.id}
                type="button"
                role="radio"
                aria-checked={flavor === f.id}
                aria-label={n(f.name)}
                title={n(f.name)}
                onClick={() => onFlavor(f.id)}
                className={cn('h-7 w-7 rounded-full ring-2 ring-offset-2 ring-offset-black transition-transform hover:scale-110', flavor === f.id ? 'ring-volt' : 'ring-transparent')}
                style={{ background: `radial-gradient(circle at 32% 30%, rgb(255 255 255 / 0.45), transparent 46%), ${f.hex}` }}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
