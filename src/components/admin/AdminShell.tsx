'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';
import {
  Bell,
  ChartColumn,
  Ellipsis,
  ExternalLink,
  Gift,
  LayoutDashboard,
  MessagesSquare,
  Package,
  RotateCcw,
  ShoppingBag,
  Trophy,
  Users,
  Wallet,
  X,
  type LucideIcon,
} from 'lucide-react';
import { BRAND, type L } from '@/config/brand';
import { useLang } from '@/context/LangContext';
import { cn, EASE } from '@/lib/utils';
import { useStore } from '@/store/store';
import { Mark, useToast } from '@/components/ui';
import { SideSwitch } from '@/components/SideSwitch';
import { ago } from './format';
import { Confirm, Ltr, MethodTag } from './kit';

type NavKey = 'overview' | 'orders' | 'payments' | 'products' | 'customers' | 'challenges' | 'community' | 'rewards' | 'analytics';
type Group = 'store' | 'community' | 'insights';
const l = (ar: string, en: string): L => ({ ar, en });

const NAV: { key: NavKey; href: string; group: Group; Icon: LucideIcon; label: L; short?: L; tab?: boolean }[] = [
  { key: 'overview', href: '/admin', group: 'store', Icon: LayoutDashboard, label: l('نظرة عامة', 'Overview'), short: l('الرئيسية', 'Home'), tab: true },
  { key: 'orders', href: '/admin/orders', group: 'store', Icon: ShoppingBag, label: l('الطلبات', 'Orders'), tab: true },
  { key: 'payments', href: '/admin/payments', group: 'store', Icon: Wallet, label: l('المدفوعات', 'Payments'), short: l('الدفع', 'Payments'), tab: true },
  { key: 'products', href: '/admin/products', group: 'store', Icon: Package, label: l('المنتجات', 'Products') },
  { key: 'customers', href: '/admin/customers', group: 'store', Icon: Users, label: l('العملاء', 'Customers') },
  { key: 'challenges', href: '/admin/challenges', group: 'community', Icon: Trophy, label: l('التحديات', 'Challenges'), tab: true },
  { key: 'community', href: '/admin/community', group: 'community', Icon: MessagesSquare, label: l('المجتمع', 'Community') },
  { key: 'rewards', href: '/admin/rewards', group: 'community', Icon: Gift, label: l('المكافآت', 'Rewards') },
  { key: 'analytics', href: '/admin/analytics', group: 'insights', Icon: ChartColumn, label: l('التحليلات', 'Analytics') },
];
const GROUPS: { id: Group; label: L }[] = [
  { id: 'store', label: l('المتجر', 'Store') },
  { id: 'community', label: l('المجتمع', 'Community') },
  { id: 'insights', label: l('تقارير', 'Insights') },
];

const isOn = (pathname: string, href: string) => (href === '/admin' ? pathname === '/admin' : pathname === href || pathname.startsWith(href + '/'));

function useBadges(): Partial<Record<NavKey, number>> {
  const { ready, s } = useStore();
  if (!ready) return {};
  return {
    orders: s.orders.filter((o) => o.status === 'pending').length,
    payments: s.orders.filter((o) => o.pay.status === 'awaiting' && (o.pay.method === 'instapay' || o.pay.method === 'vodafone')).length,
    challenges: s.subs.filter((x) => x.status === 'pending').length,
  };
}

/* ---------------- sidebar ---------------- */
function Brand({ compact }: { compact?: boolean }) {
  const { t, n } = useLang();
  return (
    <Link href="/admin" className="flex min-w-0 items-center gap-2.5">
      <span className={cn('flex shrink-0 items-center justify-center rounded-xl bg-volt text-on-volt', compact ? 'h-9 w-9' : 'h-10 w-10 shadow-volt')}>
        <Mark className="h-[55%] w-[55%]" />
      </span>
      <span className="min-w-0">
        <span className={cn('h-display block truncate text-ink', compact ? 'text-[1.15rem]' : 'text-[1.35rem]')}>{n(BRAND.name)}</span>
        {!compact && <span className="block text-caption text-subtle">{t('لوحة التحكم', 'Admin dashboard')}</span>}
      </span>
    </Link>
  );
}

function DemoCard({ onReset }: { onReset: () => void }) {
  const { t } = useLang();
  return (
    <div className="rounded-2xl border border-dashed border-line-strong p-3.5">
      <div className="flex items-center gap-2 text-caption font-bold text-ink">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-volt" /> {t('بيانات تجريبية', 'Demo data')}
      </div>
      <p className="mt-1 text-[0.72rem] leading-5 text-subtle">
        {t('كل حاجة محفوظة في المتصفح. اطلب من المتجر في تاب تاني وهتلاقي الطلب هنا على طول.', 'Everything lives in your browser. Place an order in another tab and watch it land here.')}
      </p>
      <button type="button" onClick={onReset} className="mt-2.5 inline-flex items-center gap-1.5 text-caption font-semibold text-muted transition-colors hover:text-volt">
        <RotateCcw size={13} /> {t('رجّع البيانات من الأول', 'Reset demo data')}
      </button>
    </div>
  );
}

function LangButton({ className }: { className?: string }) {
  const { lang, toggleLang } = useLang();
  return (
    <button type="button" onClick={toggleLang} className={cn('h-9 shrink-0 rounded-full border border-line-strong px-3.5 text-caption font-bold text-ink transition-colors hover:border-ink', className)}>
      {lang === 'ar' ? 'English' : 'عربي'}
    </button>
  );
}

function Sidebar({ pathname, onReset }: { pathname: string; onReset: () => void }) {
  const { n } = useLang();
  const badges = useBadges();
  return (
    <div className="flex h-full flex-col">
      <div className="px-5 pb-6 pt-6">
        <Brand />
      </div>
      <nav className="slim-scroll flex-1 space-y-6 overflow-y-auto px-3 pb-4">
        {GROUPS.map((g) => (
          <div key={g.id}>
            <div className="eyebrow mb-1.5 px-3 text-subtle">{n(g.label)}</div>
            <div className="space-y-0.5">
              {NAV.filter((x) => x.group === g.id).map((x) => {
                const on = isOn(pathname, x.href);
                const b = badges[x.key] ?? 0;
                return (
                  <Link
                    key={x.key}
                    href={x.href}
                    className={cn('relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-small font-semibold transition-colors', on ? 'text-on-volt' : 'text-muted hover:bg-raised hover:text-ink')}
                  >
                    {on && <motion.span layoutId="admin-nav" className="absolute inset-0 rounded-xl bg-volt" transition={{ type: 'spring', stiffness: 420, damping: 36 }} />}
                    <x.Icon size={18} strokeWidth={on ? 2.4 : 2} className="relative shrink-0" />
                    <span className="relative flex-1 truncate">{n(x.label)}</span>
                    {b > 0 && (
                      <motion.span
                        key={b}
                        initial={{ scale: 0.6 }}
                        animate={{ scale: 1 }}
                        className={cn('num relative min-w-[22px] rounded-full px-1.5 text-center text-[0.7rem] leading-5', on ? 'bg-on-volt text-volt' : 'bg-volt/15 text-volt')}
                      >
                        {b}
                      </motion.span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
      <div className="space-y-3 border-t border-line p-4">
        <DemoCard onReset={onReset} />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <SideSwitch active="dash" />
          <LangButton />
        </div>
      </div>
    </div>
  );
}

/* ---------------- notifications ---------------- */
function Notifications() {
  const { t, money } = useLang();
  const { ready, s, newOrderIds, markOrdersSeen } = useStore();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const count = ready ? newOrderIds.length : 0;
  const fresh = ready ? s.orders.filter((o) => newOrderIds.includes(o.id)).slice(0, 8) : [];
  const recent = ready && !fresh.length ? s.orders.slice(0, 4) : [];

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    window.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      window.removeEventListener('keydown', esc);
    };
  }, [open]);

  const go = (id: string) => {
    setOpen(false);
    router.push(`/admin/orders?id=${id}`);
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={t('الإشعارات', 'Notifications')}
        aria-expanded={open}
        className={cn('relative flex h-10 w-10 items-center justify-center rounded-full border bg-surface text-ink transition-colors hover:border-ink', open ? 'border-ink' : 'border-line-strong')}
      >
        <motion.span key={count} animate={count ? { rotate: [0, -16, 13, -8, 5, 0] } : {}} transition={{ duration: 0.7 }}>
          <Bell size={17} />
        </motion.span>
        <AnimatePresence>
          {count > 0 && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              className="num absolute -end-1 -top-1 flex h-[19px] min-w-[19px] items-center justify-center rounded-full bg-red px-1 text-[0.64rem] text-white ring-2 ring-canvas"
            >
              {count}
            </motion.span>
          )}
        </AnimatePresence>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: EASE }}
            className="fixed inset-x-4 top-[4.5rem] z-50 overflow-hidden rounded-2xl border border-line-strong bg-surface shadow-float sm:absolute sm:inset-x-auto sm:end-0 sm:top-12 sm:w-[360px]"
          >
            <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
              <b className="text-small text-ink">
                {t('طلبات جديدة', 'New orders')} {count > 0 && <span className="num text-volt">({count})</span>}
              </b>
              {count > 0 && (
                <button type="button" onClick={() => markOrdersSeen()} className="text-caption font-semibold text-muted hover:text-volt">
                  {t('علّم الكل كمقروء', 'Mark all read')}
                </button>
              )}
            </div>
            {fresh.length ? (
              <ul className="slim-scroll max-h-[360px] divide-y divide-line overflow-y-auto">
                {fresh.map((o) => (
                  <li key={o.id}>
                    <button type="button" onClick={() => go(o.id)} className="flex w-full items-center gap-3 px-4 py-3 text-start transition-colors hover:bg-raised">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-volt/10 text-volt">
                        <ShoppingBag size={16} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <b className="truncate text-small text-ink">{o.name}</b>
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-red" />
                        </span>
                        <span className="flex items-center gap-2 text-caption text-subtle">
                          <Ltr>{o.id}</Ltr> · <MethodTag method={o.pay.method} className="text-caption text-subtle" />
                        </span>
                      </span>
                      <span className="shrink-0 text-end">
                        <span className="num block text-small text-ink">{money(o.total)}</span>
                        <span className="block text-[0.68rem] text-subtle">{ago(o.createdAt, t)}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="px-4 py-6 text-center">
                <p className="text-small text-muted">{t('مفيش طلبات جديدة دلوقتي', 'No new orders right now')}</p>
                <p className="mt-1 text-caption text-subtle">{t('جرّب تطلب من المتجر في تاب تاني 👀', 'Try ordering from the store in another tab 👀')}</p>
                {recent.length > 0 && (
                  <ul className="mt-4 space-y-1 text-start">
                    {recent.map((o) => (
                      <li key={o.id}>
                        <button type="button" onClick={() => go(o.id)} className="flex w-full items-center justify-between gap-2 rounded-xl px-2 py-1.5 text-caption hover:bg-raised">
                          <span className="truncate text-muted">
                            <Ltr>{o.id}</Ltr> · {o.name}
                          </span>
                          <span className="num shrink-0 text-ink">{money(o.total)}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
            <Link href="/admin/orders" onClick={() => setOpen(false)} className="block border-t border-line px-4 py-3 text-center text-caption font-bold text-volt hover:bg-raised">
              {t('كل الطلبات', 'All orders')}
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ---------------- shell ---------------- */
export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? '/admin';
  const { t, n, lang } = useLang();
  const store = useStore();
  const toast = useToast();
  const badges = useBadges();
  const [more, setMore] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [greet, setGreet] = useState<{ hi: string; day: string } | null>(null);
  const prevNew = useRef<number | null>(null);

  useEffect(() => {
    const d = new Date();
    const h = d.getHours();
    setGreet({
      hi: h < 12 ? t('صباح الخير 👋', 'Good morning 👋') : h < 18 ? t('يومك سعيد 👋', 'Good afternoon 👋') : t('مساء الخير 👋', 'Good evening 👋'),
      day: new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).format(d),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  // An order placed on the storefront (e.g. in another tab) announces itself here.
  useEffect(() => {
    if (!store.ready) return;
    const c = store.newOrderIds.length;
    if (prevNew.current != null && c > prevNew.current) toast(t('وصل طلب جديد من المتجر 🛒', 'New order from the store 🛒'));
    prevNew.current = c;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store.ready, store.newOrderIds.length]);

  useEffect(() => setMore(false), [pathname]);
  useEffect(() => {
    if (!more) return;
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setMore(false);
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [more]);

  const tabs = NAV.filter((x) => x.tab);
  const moreOn = NAV.some((x) => !x.tab && isOn(pathname, x.href));
  const moreBadge = NAV.filter((x) => !x.tab).reduce((k, x) => k + (badges[x.key] ?? 0), 0);

  return (
    <div className="min-h-screen bg-canvas lg:grid lg:grid-cols-[264px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-screen border-e border-line bg-surface lg:block">
        <Sidebar pathname={pathname} onReset={() => setResetOpen(true)} />
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-40 border-b border-line bg-canvas/80 backdrop-blur-xl">
          <div className="flex h-16 items-center gap-2.5 px-4 sm:px-6 lg:px-8">
            <div className="min-w-0 flex-1 lg:hidden">
              <Brand compact />
            </div>
            <div className="hidden min-w-0 flex-1 lg:block">
              {greet ? (
                <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE }}>
                  <div className="truncate text-[0.98rem] font-bold text-ink">{greet.hi}</div>
                  <div className="truncate text-caption text-subtle">{greet.day}</div>
                </motion.div>
              ) : (
                <div className="h-9" />
              )}
            </div>
            <Notifications />
            <a href="/" target="_blank" rel="noopener noreferrer" className="btn-ghost h-10 gap-1.5 px-3 py-0 text-[0.82rem] sm:px-4" aria-label={t('افتح المتجر', 'Open store')}>
              <ExternalLink size={15} />
              <span className="hidden sm:inline">{t('افتح المتجر', 'Open store')}</span>
            </a>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1400px] px-4 pb-28 pt-5 sm:px-6 sm:pt-6 lg:px-8 lg:pb-14 lg:pt-8">
          <motion.div key={pathname} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.35, ease: EASE }}>
            {children}
          </motion.div>
        </main>
      </div>

      {/* mobile bottom tabs */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
        <div className="grid grid-cols-5">
          {tabs.map((x) => {
            const on = isOn(pathname, x.href);
            const b = badges[x.key] ?? 0;
            return (
              <Link key={x.key} href={x.href} className={cn('relative flex min-w-0 flex-col items-center gap-1 py-2 text-[0.66rem] font-semibold', on ? 'text-ink' : 'text-subtle')}>
                <span className="relative flex h-8 w-12 items-center justify-center">
                  {on && <motion.span layoutId="admin-tab" className="absolute inset-0 rounded-full bg-volt" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                  <x.Icon size={18} strokeWidth={on ? 2.4 : 2} className={cn('relative', on && 'text-on-volt')} />
                  {b > 0 && <span className="num absolute -end-1 -top-1 min-w-[17px] rounded-full bg-red px-1 text-center text-[0.58rem] leading-[17px] text-white ring-2 ring-surface">{b}</span>}
                </span>
                <span className="max-w-full truncate px-1">{n(x.short ?? x.label)}</span>
              </Link>
            );
          })}
          <button type="button" onClick={() => setMore(true)} className={cn('relative flex min-w-0 flex-col items-center gap-1 py-2 text-[0.66rem] font-semibold', moreOn ? 'text-ink' : 'text-subtle')}>
            <span className="relative flex h-8 w-12 items-center justify-center">
              {moreOn && <motion.span layoutId="admin-tab" className="absolute inset-0 rounded-full bg-volt" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
              <Ellipsis size={18} className={cn('relative', moreOn && 'text-on-volt')} />
              {moreBadge > 0 && <span className="absolute -end-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-red ring-2 ring-surface" />}
            </span>
            {t('المزيد', 'More')}
          </button>
        </div>
      </nav>

      {/* mobile "more" drawer */}
      <AnimatePresence>
        {more && (
          <motion.div className="fixed inset-0 z-[80] lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div aria-hidden className="absolute inset-0 bg-black/60 backdrop-blur-[3px]" onClick={() => setMore(false)} />
            <motion.div
              role="dialog"
              aria-modal="true"
              className="slim-scroll absolute inset-x-0 bottom-0 max-h-[88svh] overflow-y-auto rounded-t-3xl border-t border-line-strong bg-surface px-4 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] pt-3"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 380, damping: 40 }}
            >
              <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line-strong" />
              <div className="mb-4 flex items-center justify-between gap-3">
                <Brand compact />
                <button type="button" onClick={() => setMore(false)} aria-label={t('إغلاق', 'Close')} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line-strong text-ink">
                  <X size={16} />
                </button>
              </div>
              <div className="space-y-4">
                {GROUPS.map((g) => (
                  <div key={g.id}>
                    <div className="eyebrow mb-2 text-subtle">{n(g.label)}</div>
                    <div className="grid grid-cols-3 gap-2">
                      {NAV.filter((x) => x.group === g.id).map((x, i) => {
                        const on = isOn(pathname, x.href);
                        const b = badges[x.key] ?? 0;
                        return (
                          <motion.div key={x.key} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 + i * 0.03, duration: 0.35, ease: EASE }}>
                            <Link
                              href={x.href}
                              onClick={() => setMore(false)}
                              className={cn('relative flex flex-col items-center gap-2 rounded-2xl border px-2 py-3.5 text-center text-caption font-semibold', on ? 'border-volt bg-volt text-on-volt' : 'border-line bg-inset text-ink')}
                            >
                              <x.Icon size={20} className={on ? '' : 'text-volt'} />
                              <span className="max-w-full truncate">{n(x.label)}</span>
                              {b > 0 && <span className="num absolute end-2 top-2 min-w-[18px] rounded-full bg-red px-1 text-center text-[0.6rem] leading-[18px] text-white">{b}</span>}
                            </Link>
                          </motion.div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  {/* SideSwitch is also mounted in the (hidden) sidebar: namespace its layoutId */}
                  <LayoutGroup id="more">
                    <SideSwitch active="dash" />
                  </LayoutGroup>
                  <LangButton />
                </div>
                <DemoCard
                  onReset={() => {
                    setMore(false);
                    setResetOpen(true);
                  }}
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <Confirm
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        danger
        title={t('ترجّع البيانات التجريبية؟', 'Reset the demo data?')}
        body={t('كل الطلبات والتعديلات اللي عملتها هتتمسح، وهيرجع كل حاجة زي الأول.', 'All orders and changes you made will be wiped and the demo will start fresh.')}
        confirmLabel={t('أيوه، رجّعها', 'Yes, reset')}
        onConfirm={() => {
          store.reset();
          prevNew.current = null;
          toast(t('البيانات رجعت زي الأول', 'Demo data reset'));
        }}
      />
    </div>
  );
}

export default AdminShell;
