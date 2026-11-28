'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Globe, LayoutDashboard } from 'lucide-react';
import { useLang } from '@/context/LangContext';
import { cn } from '@/lib/utils';

/* Website ↔ Dashboard switch, shown in both the storefront header and the admin shell. */
export function SideSwitch({ active, className, compact }: { active: 'site' | 'dash'; className?: string; compact?: boolean }) {
  const { t } = useLang();
  const items = [
    { k: 'site' as const, href: '/', label: t('المتجر', 'Store'), Icon: Globe },
    { k: 'dash' as const, href: '/admin', label: t('لوحة التحكم', 'Dashboard'), Icon: LayoutDashboard },
  ];
  return (
    <div className={cn('flex gap-1 rounded-full border border-line bg-inset p-1', className)}>
      {items.map((i) => (
        <Link key={i.k} href={i.href} className="relative flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[0.78rem] font-bold">
          {active === i.k && <motion.span layoutId={`side-${active}`} className="absolute inset-0 rounded-full bg-volt" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
          <i.Icon size={14} className={cn('relative z-10', active === i.k ? 'text-on-volt' : 'text-muted')} />
          {!compact && <span className={cn('relative z-10', active === i.k ? 'text-on-volt' : 'text-muted')}>{i.label}</span>}
        </Link>
      ))}
    </div>
  );
}
