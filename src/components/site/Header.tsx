'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, ShoppingBag, Trophy, User, X, Zap } from 'lucide-react';
import { BRAND } from '@/config/brand';
import { useLang } from '@/context/LangContext';
import { useStore } from '@/store/store';
import { cn, EASE } from '@/lib/utils';
import { Mark } from '@/components/ui';
import { SideSwitch } from '@/components/SideSwitch';

export const NAV = [
  { href: '/shop', ar: 'المتجر', en: 'Shop' },
  { href: '/shop?cat=apparel', ar: 'الملابس', en: 'Activewear' },
  { href: '/shop?cat=boxes', ar: 'البوكسات', en: 'Boxes' },
  { href: '/challenges', ar: 'التحديات', en: 'Challenges' },
  { href: '/community', ar: 'المجتمع', en: 'Community' },
  { href: '/track', ar: 'تتبع طلبك', en: 'Track order' },
];

export function Logo({ className }: { className?: string }) {
  const { n } = useLang();
  return (
    <Link href="/" className={cn('group flex items-center gap-2.5', className)} aria-label={n(BRAND.name)}>
      <span className="relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl bg-volt text-on-volt">
        {BRAND.logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={BRAND.logo} alt="" className="h-full w-full object-cover" />
        ) : (
          <Mark className="h-5 w-5 transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-110" />
        )}
      </span>
      <span className="h-display text-[1.45rem] text-ink">{n(BRAND.name)}</span>
    </Link>
  );
}

export function AnnouncementBar() {
  const { t, money } = useLang();
  const msgs = [
    t(`🚚 شحن مجاني لكل المحافظات فوق ${money(BRAND.freeShippingOver)}`, `🚚 Free delivery nationwide over ${money(BRAND.freeShippingOver)}`),
    t('📱 سحب الآيفون ١٦ شغال، كل أوردر = فرصة', '📱 iPhone 16 draw is live: every order is an entry'),
    t('✅ منتجات أصلية ١٠٠٪، وكود تحقق على كل علبة', '✅ 100% original, verification code on every tub'),
    t('💵 ادفع كاش عند الاستلام أو إنستاباي أو فودافون كاش', '💵 Pay cash on delivery, InstaPay or Vodafone Cash'),
  ];
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((x) => (x + 1) % msgs.length), 3800);
    return () => clearInterval(id);
  }, [msgs.length]);
  return (
    <div className="relative z-50 h-9 overflow-hidden bg-volt text-on-volt">
      <AnimatePresence mode="wait">
        <motion.p
          key={i}
          initial={{ y: 18, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -18, opacity: 0 }}
          transition={{ duration: 0.4, ease: EASE }}
          className="flex h-9 items-center justify-center truncate px-4 text-center text-[0.8rem] font-bold"
        >
          {msgs[i]}
        </motion.p>
      </AnimatePresence>
    </div>
  );
}

export function Header() {
  const { t, lang, toggleLang } = useLang();
  const { cartCount, setCartOpen, me, ready } = useStore();
  const path = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [bump, setBump] = useState(false);

  useEffect(() => {
    const b = () => setBump(true);
    window.addEventListener('cart-bump', b);
    return () => window.removeEventListener('cart-bump', b);
  }, []);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 10);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  useEffect(() => setOpen(false), [path]);

  const langBtn = (
    <button type="button" onClick={toggleLang} className="flex h-10 min-w-10 items-center justify-center rounded-full border border-line-strong px-2.5 text-[0.8rem] font-bold text-ink transition-colors hover:border-volt hover:text-volt" aria-label={lang === 'ar' ? 'English' : 'عربي'}>
      {lang === 'ar' ? 'EN' : 'ع'}
    </button>
  );

  return (
    <>
      <AnnouncementBar />
      <header className={cn('sticky top-0 z-40 transition-[background-color,border-color,backdrop-filter] duration-300', scrolled ? 'border-b border-line bg-canvas/[0.94] backdrop-blur-xl' : 'border-b border-transparent bg-canvas/0')}>
        <div className="wrap flex h-16 items-center justify-between gap-3 lg:h-[72px]">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setOpen(true)} className="flex h-10 w-10 items-center justify-center rounded-full border border-line-strong text-ink lg:hidden" aria-label={t('القائمة', 'Menu')}>
              <Menu size={18} />
            </button>
            <Logo />
          </div>

          <nav className="hidden items-center gap-1 lg:flex" aria-label={t('القائمة الرئيسية', 'Main')}>
            {NAV.map((l) => {
              const active = path === l.href.split('?')[0] && (l.href.includes('?') ? false : true);
              return (
                <Link key={l.href} href={l.href} className={cn('relative rounded-full px-4 py-2 text-[0.9rem] font-bold transition-colors', active ? 'text-on-volt' : 'text-muted hover:text-ink')}>
                  {active && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-full bg-volt" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                  <span className="relative z-10">{t(l.ar, l.en)}</span>
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <SideSwitch active="site" className="hidden xl:flex" />
            {langBtn}
            <Link href="/account" className="hidden h-10 items-center gap-2 rounded-full border border-line-strong px-3 text-[0.82rem] font-bold text-ink transition-colors hover:border-volt sm:flex" aria-label={t('حسابي', 'My account')}>
              <User size={16} />
              {ready && me ? <span className="max-w-[90px] truncate">{me.name.split(' ')[0]}</span> : <span>{t('حسابي', 'Account')}</span>}
            </Link>
            <motion.button
              id="cart-btn"
              type="button"
              animate={bump ? { scale: [1, 1.22, 0.94, 1] } : { scale: 1 }}
              transition={{ duration: 0.45 }}
              onAnimationComplete={() => setBump(false)}
              onClick={() => setCartOpen(true)}
              className="relative flex h-10 items-center gap-2 rounded-full bg-volt px-3.5 text-on-volt transition-shadow hover:shadow-volt"
              aria-label={t('السلة', 'Cart')}
            >
              <ShoppingBag size={17} strokeWidth={2.4} />
              <AnimatePresence mode="popLayout">
                <motion.span key={cartCount} initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 10, opacity: 0 }} className="num min-w-[1ch] text-[0.95rem]">
                  {ready ? cartCount : 0}
                </motion.span>
              </AnimatePresence>
            </motion.button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-[80] lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setOpen(false)} />
            <motion.aside
              initial={{ x: lang === 'ar' ? '100%' : '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: lang === 'ar' ? '100%' : '-100%' }}
              transition={{ duration: 0.45, ease: EASE }}
              className="absolute inset-y-0 start-0 flex w-[86%] max-w-[360px] flex-col bg-canvas p-5 ring-1 ring-line"
            >
              <div className="flex items-center justify-between">
                <Logo />
                <button type="button" onClick={() => setOpen(false)} className="flex h-10 w-10 items-center justify-center rounded-full border border-line-strong" aria-label={t('إغلاق', 'Close')}>
                  <X size={18} />
                </button>
              </div>
              <nav className="mt-8 flex flex-col">
                {[{ href: '/', ar: 'الرئيسية', en: 'Home' }, ...NAV, { href: '/account', ar: 'حسابي ونقاطي', en: 'Account & points' }].map((l, i) => (
                  <motion.div key={l.href} initial={{ opacity: 0, x: lang === 'ar' ? 20 : -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.08 + i * 0.04, ease: EASE, duration: 0.5 }}>
                    <Link href={l.href} className="h-display flex items-center justify-between border-b border-line py-4 text-[1.6rem] text-ink">
                      {t(l.ar, l.en)}
                      <Zap size={16} className="text-volt" />
                    </Link>
                  </motion.div>
                ))}
              </nav>
              <div className="mt-auto space-y-3 pt-6">
                <Link href="/challenges" className="btn-volt w-full">
                  <Trophy size={16} /> {t('تعالى وأثبت نفسك', 'Come prove yourself')}
                </Link>
                <SideSwitch active="site" className="w-full justify-center" />
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
