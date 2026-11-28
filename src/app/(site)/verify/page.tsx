'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, ShieldCheck, ShieldX } from 'lucide-react';
import { useLang } from '@/context/LangContext';
import { useStore } from '@/store/store';
import { EASE } from '@/lib/utils';
import { SignInModal } from '@/components/site/SignIn';

export default function VerifyPage() {
  const { t } = useLang();
  const { verifyTub, me } = useStore();
  const [pending, setPending] = useState(false);
  const [code, setCode] = useState('');
  const [res, setRes] = useState<null | 'ok' | 'used' | 'invalid' | 'signin'>(null);
  const [checking, setChecking] = useState(false);
  const [signin, setSignin] = useState(false);

  const check = (e?: React.FormEvent) => {
    e?.preventDefault();
    setChecking(true);
    setRes(null);
    setTimeout(() => {
      const r = verifyTub(code);
      setChecking(false);
      setRes(r);
      if (r === 'signin') setSignin(true);
    }, 900);
  };

  // re-run the check once the visitor has signed in (needs the fresh store closure)
  useEffect(() => {
    if (pending && me) {
      setPending(false);
      check();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending, me]);

  return (
    <div className="wrap max-w-2xl pb-16 pt-10 lg:pt-16">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE }}>
        <span className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-volt text-on-volt">
          <ShieldCheck size={26} />
        </span>
        <h1 className="h-display text-[clamp(2.4rem,7vw,4.2rem)] text-ink">{t('اتأكد إن منتجك أصلي', 'Verify your product')}</h1>
        <p className="mt-3 text-body text-muted">{t('هتلاقي الكود تحت الغطا أو على الاستيكر الفضي. اكتبه هنا وهتعرف في ثانية، وخد ٥٠ نقطة.', 'Find the code under the lid or on the silver sticker. Enter it for an instant check, plus 50 points.')}</p>
      </motion.div>

      <form onSubmit={check} className="card mt-8 space-y-4 p-5 sm:p-7">
        <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="FT-7K2M-9Q4X" dir="ltr" className="field num text-center text-[1.6rem] uppercase" required />
        <button type="submit" disabled={checking || code.trim().length < 8} className="btn-volt w-full py-3.5">
          {checking ? t('بنتأكد…', 'Checking…') : t('اتأكد', 'Verify')}
        </button>
        <p className="text-center text-caption text-subtle">{t('ديمو: أي كود بالشكل FT-XXXX-XXXX هيشتغل.', 'Demo: any code shaped like FT-XXXX-XXXX works.')}</p>
      </form>

      <AnimatePresence mode="wait">
        {res && res !== 'signin' && (
          <motion.div key={res} initial={{ opacity: 0, scale: 0.95, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 22 }} className="mt-6">
            {res === 'ok' && (
              <div className="flex items-start gap-4 rounded-3xl border border-ok/40 bg-ok/10 p-5">
                <ShieldCheck size={28} className="shrink-0 text-ok" />
                <div>
                  <p className="font-extrabold text-ok">{t('منتج أصلي ✅ +٥٠ نقطة', 'Genuine product ✅ +50 points')}</p>
                  <p className="mt-1 text-small text-muted">{t('الكود ده اتسجل باسمك دلوقتي. لو حد تاني جربه هيظهرله إنه مستخدم.', 'This code is now registered to you. Anyone else trying it will see it’s been used.')}</p>
                </div>
              </div>
            )}
            {res === 'used' && (
              <div className="flex items-start gap-4 rounded-3xl border border-warn/40 bg-warn/10 p-5">
                <AlertTriangle size={28} className="shrink-0 text-warn" />
                <div>
                  <p className="font-extrabold text-warn">{t('الكود ده اتستخدم قبل كده', 'This code was already used')}</p>
                  <p className="mt-1 text-small text-muted">{t('لو العلبة جديدة ومقفولة، كلمنا على واتساب فورًا.', 'If your tub is new and sealed, message us on WhatsApp right away.')}</p>
                </div>
              </div>
            )}
            {res === 'invalid' && (
              <div className="flex items-start gap-4 rounded-3xl border border-red/40 bg-red/10 p-5">
                <ShieldX size={28} className="shrink-0 text-red" />
                <div>
                  <p className="font-extrabold text-red">{t('الكود مش صحيح', 'Invalid code')}</p>
                  <p className="mt-1 text-small text-muted">{t('اتأكد إنك كتبته صح. الشكل: FT-XXXX-XXXX', 'Check the format: FT-XXXX-XXXX')}</p>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      <SignInModal open={signin} onClose={() => setSignin(false)} reason={t('سجّل عشان نضيفلك الـ٥٠ نقطة.', 'Sign in so we can add your 50 points.')} onDone={() => setPending(true)} />
    </div>
  );
}
