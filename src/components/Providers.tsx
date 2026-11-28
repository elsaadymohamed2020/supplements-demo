'use client';

import { MotionConfig } from 'framer-motion';
import type { ReactNode } from 'react';
import { LangProvider } from '@/context/LangContext';
import { StoreProvider } from '@/store/store';
import { ToastProvider } from './ui';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <LangProvider>
      <StoreProvider>
        <MotionConfig reducedMotion="user">
          <ToastProvider>{children}</ToastProvider>
        </MotionConfig>
      </StoreProvider>
    </LangProvider>
  );
}
