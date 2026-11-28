'use client';

import { useState } from 'react';
import { Zap } from 'lucide-react';
import { GOVERNORATES } from '@/config/brand';
import { useLang } from '@/context/LangContext';
import { useStore, type Member } from '@/store/store';
import { Modal } from '@/components/ui';

/** Lightweight "join the community" sign-in (name + WhatsApp number). Demo only, no OTP. */
export function SignInModal({ open, onClose, onDone, reason }: { open: boolean; onClose: () => void; onDone?: (m: Member) => void; reason?: string }) {
  const { t, n } = useLang();
  const { signIn } = useStore();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [gov, setGov] = useState(0);
  const [err, setErr] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const p = phone.replace(/\s+/g, '');
    if (name.trim().length < 3) return setErr(t('اكتب اسمك', 'Enter your name'));
    if (!/^01[0125]\d{8}$/.test(p)) return setErr(t('رقم موبايل مصري من ١١ رقم يبدأ بـ 01', 'An 11-digit Egyptian mobile starting with 01'));
    const m = signIn({ name, phone: p, gov });
    onDone?.(m);
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={t('انضم لمجتمع فورمتك', 'Join the Formetak community')} size="sm">
      <form onSubmit={submit} className="space-y-4">
        <p className="text-small text-muted">{reason ?? t('حساب واحد لطلباتك وتحدياتك ونقاطك.', 'One account for your orders, challenges and points.')}</p>
        <div className="flex items-center gap-2 rounded-2xl bg-volt/10 p-3 text-small font-bold text-volt">
          <Zap size={16} /> {t('هدية ترحيب: ١٠٠ نقطة', 'Welcome gift: 100 points')}
        </div>
        <label className="block">
          <span className="label">{t('الاسم', 'Name')}</span>
          <input value={name} onChange={(e) => setName(e.target.value)} className="field" data-autofocus autoComplete="name" />
        </label>
        <label className="block">
          <span className="label">{t('رقم الموبايل (واتساب)', 'Mobile (WhatsApp)')}</span>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} className="field" dir="ltr" inputMode="tel" placeholder="01xxxxxxxxx" autoComplete="tel" />
        </label>
        <label className="block">
          <span className="label">{t('المحافظة', 'Governorate')}</span>
          <select value={gov} onChange={(e) => setGov(Number(e.target.value))} className="field">
            {GOVERNORATES.map((g, i) => (
              <option key={g.en} value={i}>
                {n(g)}
              </option>
            ))}
          </select>
        </label>
        {err && <p className="text-small text-red">{err}</p>}
        <button type="submit" className="btn-volt w-full py-3.5">
          {t('يلا بينا', 'Let’s go')}
        </button>
        <p className="text-center text-caption text-subtle">{t('ديمو: مفيش رسائل هتتبعت.', 'Demo: no messages are sent.')}</p>
      </form>
    </Modal>
  );
}
