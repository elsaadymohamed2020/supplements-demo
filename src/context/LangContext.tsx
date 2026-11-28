'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { BRAND, type L } from '@/config/brand';

type Lang = 'ar' | 'en';
type Ctx = {
  lang: Lang;
  dir: 'rtl' | 'ltr';
  toggleLang: () => void;
  /** inline bilingual string: t('عربي', 'English') */
  t: (ar: string, en: string) => string;
  /** pick from an { ar, en } object */
  n: (l: L) => string;
  /** EGP price */
  money: (v: number) => string;
  num: (v: number, opts?: Intl.NumberFormatOptions) => string;
  date: (iso: string, opts?: Intl.DateTimeFormatOptions) => string;
  locale: string;
};

const LangCtx = createContext<Ctx | null>(null);
const KEY = 'formetak_lang';

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>('ar');

  useEffect(() => {
    const saved = localStorage.getItem(KEY);
    if (saved === 'en' || saved === 'ar') setLang(saved);
  }, []);

  useEffect(() => {
    const el = document.documentElement;
    el.lang = lang;
    el.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  const toggleLang = useCallback(() => {
    setLang((l) => {
      const next = l === 'ar' ? 'en' : 'ar';
      localStorage.setItem(KEY, next);
      return next;
    });
  }, []);

  const value = useMemo<Ctx>(() => {
    // Western digits in both languages: prices, order numbers and phone numbers read the same everywhere.
    const locale = lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-EG';
    const nf = new Intl.NumberFormat(locale);
    return {
      lang,
      dir: lang === 'ar' ? 'rtl' : 'ltr',
      toggleLang,
      t: (ar, en) => (lang === 'ar' ? ar : en),
      n: (l) => l[lang],
      money: (v) => `${nf.format(Math.round(v))} ${BRAND.currency[lang]}`,
      num: (v, opts) => new Intl.NumberFormat(locale, opts).format(v),
      date: (iso, opts) => new Intl.DateTimeFormat(locale, opts ?? { day: 'numeric', month: 'short' }).format(new Date(iso.length <= 10 ? iso + 'T12:00:00' : iso)),
      locale,
    };
  }, [lang, toggleLang]);

  return <LangCtx.Provider value={value}>{children}</LangCtx.Provider>;
}

export function useLang() {
  const c = useContext(LangCtx);
  if (!c) throw new Error('useLang outside LangProvider');
  return c;
}
