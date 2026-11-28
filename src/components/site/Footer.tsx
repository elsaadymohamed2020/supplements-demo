'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { MessageCircle, ShieldCheck, Truck, Wallet, RotateCcw } from 'lucide-react';
import { BRAND } from '@/config/brand';
import { useLang } from '@/context/LangContext';
import { useStore } from '@/store/store';
import { EASE } from '@/lib/utils';
import { Logo, NAV } from './Header';

export function TrustRow() {
  const { t } = useLang();
  const items = [
    { Icon: ShieldCheck, a: t('أصلي ١٠٠٪', '100% original'), b: t('كود تحقق على كل علبة', 'Verification code on every tub') },
    { Icon: Truck, a: t('توصيل لكل المحافظات', 'Nationwide delivery'), b: t('٢٤ لـ ٧٢ ساعة', 'In 24–72 hours') },
    { Icon: Wallet, a: t('ادفع زي ما تحب', 'Pay your way'), b: t('كاش، إنستاباي، فودافون كاش، فوري', 'Cash, InstaPay, Vodafone Cash, Fawry') },
    { Icon: RotateCcw, a: t('استرجاع ١٤ يوم', '14-day returns'), b: t('لو العلبة لسه مقفولة', 'On sealed products') },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {items.map(({ Icon, a, b }, i) => (
        <motion.div key={i} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.06, duration: 0.6, ease: EASE }} className="flex min-w-0 items-start gap-3 rounded-2xl border border-line bg-surface p-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-volt/10 text-volt">
            <Icon size={19} />
          </span>
          <span className="min-w-0">
            <span className="block text-small font-bold text-ink">{a}</span>
            <span className="block text-caption text-muted">{b}</span>
          </span>
        </motion.div>
      ))}
    </div>
  );
}

export function Footer() {
  const { t, n } = useLang();
  const { reset } = useStore();
  return (
    <footer className="mt-24 border-t border-line bg-inset">
      <div className="wrap py-10">
        <TrustRow />
      </div>
      <div className="wrap grid gap-10 border-t border-line py-12 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="space-y-4">
          <Logo />
          <p className="max-w-sm text-small text-muted">{n(BRAND.tagline)}. {n(BRAND.city)}.</p>
          <p className="h-display text-[1.6rem] text-volt">{n(BRAND.slogan)}</p>
        </div>
        <div>
          <p className="eyebrow mb-4">{t('روابط', 'Explore')}</p>
          <ul className="space-y-2.5 text-small">
            {NAV.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-muted hover:text-volt">
                  {t(l.ar, l.en)}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/verify" className="text-muted hover:text-volt">
                {t('اتأكد إن منتجك أصلي', 'Verify your product')}
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="eyebrow mb-4">{t('كلمنا', 'Contact')}</p>
          <ul className="space-y-2.5 text-small text-muted">
            <li>
              <a href={`https://wa.me/${BRAND.whatsapp}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 hover:text-volt">
                <MessageCircle size={15} /> <span dir="ltr">{BRAND.whatsappDisplay}</span>
              </a>
            </li>
            <li>
              TikTok <span dir="ltr">{BRAND.tiktok}</span>
            </li>
            <li>{n(BRAND.city)}</li>
          </ul>
        </div>
      </div>
      {/* giant wordmark */}
      <div className="overflow-hidden border-t border-line" aria-hidden>
        <motion.p
          initial={{ y: '40%', opacity: 0 }}
          whileInView={{ y: 0, opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1, ease: EASE }}
          className="h-display select-none whitespace-nowrap bg-gradient-to-b from-white/[0.14] to-white/0 bg-clip-text pt-6 text-center text-[19vw] leading-[0.8] text-transparent"
        >
          {n(BRAND.name)}
        </motion.p>
      </div>
      <div className="wrap flex flex-col items-center justify-between gap-3 border-t border-line py-6 text-caption text-subtle sm:flex-row">
        <p>
          © {new Date().getFullYear()} {n(BRAND.name)} · {t('ديمو: البيانات والدفع تجريبيين', 'Demo: data and payments are simulated')}
        </p>
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => {
              if (confirm(t('ترجيع الديمو لحالته الأولى؟', 'Reset the demo to its original state?'))) reset();
            }}
            className="hover:text-volt"
          >
            {t('إعادة ضبط الديمو', 'Reset demo')}
          </button>
          <a href={BRAND.creditUrl} target="_blank" rel="noreferrer" className="hover:text-volt">
            {t('تصميم وتطوير', 'Designed & built by')} {BRAND.creditName}
          </a>
        </div>
      </div>
    </footer>
  );
}

export function FloatingWhatsApp() {
  const { t } = useLang();
  return (
    <a
      href={`https://wa.me/${BRAND.whatsapp}?text=${encodeURIComponent(t('السلام عليكم، عندي سؤال عن منتج', 'Hi! I have a question about a product'))}`}
      target="_blank"
      rel="noreferrer"
      aria-label={t('كلمنا واتساب', 'Chat on WhatsApp')}
      className="fixed bottom-5 end-5 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-wa text-white shadow-float transition-transform hover:scale-110"
    >
      <span className="absolute inset-0 animate-ping rounded-full bg-wa/40 [animation-duration:2.6s]" />
      <MessageCircle size={24} className="relative" />
    </a>
  );
}
