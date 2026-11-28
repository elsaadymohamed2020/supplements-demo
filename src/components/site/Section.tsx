'use client';

import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { cn, EASE } from '@/lib/utils';

export function Reveal({ children, className, delay = 0, y = 24 }: { children: ReactNode; className?: string; delay?: number; y?: number }) {
  return (
    <motion.div initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.7, ease: EASE, delay }} className={className}>
      {children}
    </motion.div>
  );
}

export function SectionHead({ eyebrow, title, sub, action, className }: { eyebrow?: ReactNode; title: ReactNode; sub?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn('mb-8 flex flex-wrap items-end justify-between gap-4 md:mb-10', className)}>
      <Reveal className="max-w-2xl">
        {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
        <h2 className="h-display text-[clamp(2rem,5vw,3.6rem)] text-ink">{title}</h2>
        {sub && <p className="mt-3 max-w-xl text-body text-muted">{sub}</p>}
      </Reveal>
      {action && <Reveal delay={0.1}>{action}</Reveal>}
    </div>
  );
}
