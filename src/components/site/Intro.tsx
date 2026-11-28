'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BRAND } from '@/config/brand';
import { useLang } from '@/context/LangContext';
import { EASE } from '@/lib/utils';
import { Mark } from '@/components/ui';

/** Brand intro: plays once per browser session, ~1.6s, skipped for reduced motion. */
export function Intro() {
  const { n } = useLang();
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (sessionStorage.getItem('formetak_intro') || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    sessionStorage.setItem('formetak_intro', '1');
    setShow(true);
    document.documentElement.style.overflow = 'hidden';
    // no cleanup on purpose: under StrictMode the effect re-runs and returns early (flag already set),
    // so the first timer must survive to close the intro
    setTimeout(() => {
      setShow(false);
      document.documentElement.style.overflow = '';
    }, 1700);
  }, []);
  const word = n(BRAND.name);
  return (
    <AnimatePresence>
      {show && (
        <motion.div className="fixed inset-0 z-[200] flex items-center justify-center bg-canvas" exit={{ clipPath: 'inset(0 0 100% 0)' }} transition={{ duration: 0.8, ease: EASE }} style={{ clipPath: 'inset(0 0 0% 0)' }}>
          <div className="flex flex-col items-center gap-5">
            <motion.span initial={{ scale: 0.4, rotate: -20, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 16 }} className="flex h-20 w-20 items-center justify-center rounded-3xl bg-volt text-on-volt shadow-volt">
              <Mark className="h-11 w-11" />
            </motion.span>
            <div className="flex overflow-hidden" dir="auto">
              <motion.span initial={{ y: '110%' }} animate={{ y: 0 }} transition={{ delay: 0.25, duration: 0.7, ease: EASE }} className="h-display block text-[clamp(2.6rem,8vw,4.5rem)] text-ink">
                {word}
              </motion.span>
            </div>
            <motion.span className="h-[3px] w-40 origin-left overflow-hidden rounded-full bg-white/10 rtl:origin-right">
              <motion.span className="block h-full bg-volt" initial={{ width: 0 }} animate={{ width: '100%' }} transition={{ duration: 1.3, ease: [0.65, 0, 0.35, 1] }} />
            </motion.span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
