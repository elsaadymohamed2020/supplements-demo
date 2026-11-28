'use client';

import { useId } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';

/* FORMETAK Coach avatar: a charged "power core". The brand's F-bolt sits in a volt energy orb,
   wrapped in a charging ring and crackling arcs. `thinking` speeds everything up like it's powering up. */

const ARCS = [
  'M50 6 L54 14 L49 16 L55 25',
  'M92 44 L84 49 L86 54 L76 57',
  'M14 70 L22 66 L20 61 L29 58',
  'M78 86 L72 79 L76 75 L68 69',
  'M20 24 L27 30 L23 34 L31 39',
];

export function CoachAvatar({ size = 56, thinking = false, className }: { size?: number; thinking?: boolean; className?: string }) {
  const id = useId().replace(/:/g, '');
  const reduce = useReducedMotion();
  const speed = thinking ? 0.35 : 1;
  const spin = (dur: number, dir = 1) => (reduce ? {} : { animate: { rotate: 360 * dir }, transition: { repeat: Infinity, ease: 'linear' as const, duration: dur * speed } });

  return (
    <span className={cn('relative inline-flex shrink-0', className)} style={{ width: size, height: size }} aria-hidden>
      <svg viewBox="0 0 100 100" className="h-full w-full overflow-visible">
        <defs>
          <radialGradient id={`${id}-core`} cx="50%" cy="45%" r="55%">
            <stop offset="0" stopColor="#2c3310" />
            <stop offset="0.65" stopColor="#0d0f06" />
            <stop offset="1" stopColor="#050505" />
          </radialGradient>
          <radialGradient id={`${id}-glow`} cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor="#d6ec1f" stopOpacity="0.55" />
            <stop offset="1" stopColor="#d6ec1f" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${id}-ring`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f4ff9a" />
            <stop offset="0.5" stopColor="#d6ec1f" />
            <stop offset="1" stopColor="#7d8f00" />
          </linearGradient>
          <linearGradient id={`${id}-bolt`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fbffd0" />
            <stop offset="0.55" stopColor="#d6ec1f" />
            <stop offset="1" stopColor="#a3b800" />
          </linearGradient>
          <filter id={`${id}-blur`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="2.2" />
          </filter>
        </defs>

        {/* aura */}
        <motion.circle cx="50" cy="50" r="50" fill={`url(#${id}-glow)`} animate={reduce ? {} : { scale: thinking ? [0.9, 1.15, 0.9] : [0.92, 1.04, 0.92], opacity: thinking ? [0.7, 1, 0.7] : [0.5, 0.8, 0.5] }} transition={{ repeat: Infinity, duration: thinking ? 0.9 : 2.8, ease: 'easeInOut' }} style={{ transformOrigin: '50px 50px' }} />

        {/* outer dashed orbit */}
        <motion.g style={{ transformOrigin: '50px 50px' }} {...spin(14)}>
          <circle cx="50" cy="50" r="46" fill="none" stroke="#d6ec1f" strokeOpacity="0.35" strokeWidth="1.2" strokeDasharray="2 6" />
          <circle cx="50" cy="4" r="2" fill="#f4ff9a" />
        </motion.g>

        {/* charging ring */}
        <motion.g style={{ transformOrigin: '50px 50px' }} {...spin(3.2, -1)}>
          <circle cx="50" cy="50" r="40" fill="none" stroke={`url(#${id}-ring)`} strokeWidth="3.2" strokeLinecap="round" strokeDasharray="70 181" />
          <circle cx="50" cy="50" r="40" fill="none" stroke="#d6ec1f" strokeOpacity="0.18" strokeWidth="3.2" />
        </motion.g>

        {/* core */}
        <circle cx="50" cy="50" r="34" fill={`url(#${id}-core)`} />
        <circle cx="50" cy="50" r="34" fill="none" stroke="#d6ec1f" strokeOpacity="0.45" strokeWidth="1" />

        {/* crackling arcs */}
        {!reduce &&
          ARCS.map((d, i) => (
            <motion.path
              key={i}
              d={d}
              fill="none"
              stroke="#f4ff9a"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ opacity: 0, pathLength: 0 }}
              animate={{ opacity: [0, 1, 0], pathLength: [0, 1, 1] }}
              transition={{ repeat: Infinity, duration: thinking ? 0.5 : 0.7, delay: i * (thinking ? 0.18 : 1.1), repeatDelay: thinking ? 0.4 : 4.2, ease: 'easeOut' }}
            />
          ))}

        {/* bolt glow + bolt (the brand's F) */}
        <motion.g style={{ transformOrigin: '50px 50px' }} animate={reduce ? {} : thinking ? { scale: [1, 1.12, 0.96, 1.08, 1], rotate: [0, -4, 3, 0] } : { scale: [1, 1.05, 1] }} transition={{ repeat: Infinity, duration: thinking ? 0.8 : 2.6, ease: 'easeInOut' }}>
          <g transform="translate(29 28) scale(2.95)" filter={`url(#${id}-blur)`} opacity="0.8">
            <path d="M2 0h11l-1.6 3H6.7l-.5 1.6h4.7l-1.6 2.9H5.3L3.8 14.5H1.2L5 4.5H2.1z" fill="#d6ec1f" />
          </g>
          <g transform="translate(29 28) scale(2.95)">
            <path d="M2 0h11l-1.6 3H6.7l-.5 1.6h4.7l-1.6 2.9H5.3L3.8 14.5H1.2L5 4.5H2.1z" fill={`url(#${id}-bolt)`} />
          </g>
        </motion.g>

        {/* sparks */}
        {!reduce &&
          [0, 1, 2].map((i) => (
            <motion.circle
              key={i}
              r="1.6"
              fill="#fbffd0"
              initial={{ cx: 50, cy: 50, opacity: 0 }}
              animate={{ cx: [50, 50 + Math.cos(i * 2.1) * 44], cy: [50, 50 + Math.sin(i * 2.1) * 44], opacity: [0, 1, 0] }}
              transition={{ repeat: Infinity, duration: thinking ? 0.7 : 1.4, delay: i * 0.5, repeatDelay: thinking ? 0.2 : 2.5 }}
            />
          ))}
      </svg>
    </span>
  );
}

/** "charging" typing indicator: three bolts powering up in sequence */
export function ChargingDots({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-2 py-1" aria-label={label}>
      <span className="flex items-end gap-0.5">
        {[0, 1, 2].map((i) => (
          <motion.svg key={i} viewBox="0 0 14 15" className="h-3.5 w-3" animate={{ opacity: [0.25, 1, 0.25], y: [0, -2, 0] }} transition={{ repeat: Infinity, duration: 0.9, delay: i * 0.15 }}>
            <path d="M2 0h11l-1.6 3H6.7l-.5 1.6h4.7l-1.6 2.9H5.3L3.8 14.5H1.2L5 4.5H2.1z" fill="#d6ec1f" />
          </motion.svg>
        ))}
      </span>
      <span className="text-caption font-bold text-volt/80">{label}</span>
    </span>
  );
}
