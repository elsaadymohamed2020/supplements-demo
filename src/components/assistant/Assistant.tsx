'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUp, Dumbbell, FlaskConical, Layers, MessageCircle, PackageSearch, RotateCcw, Salad, Trophy, X } from 'lucide-react';
import { BRAND } from '@/config/brand';
import { productById } from '@/data/catalog';
import { useLang } from '@/context/LangContext';
import { challengeStatus, useStore } from '@/store/store';
import { cn, EASE, uid } from '@/lib/utils';
import { QUICK_ACTIONS, reply, welcome } from './brain';
import { CardView } from './cards';
import { ChargingDots, CoachAvatar } from './Avatar';
import type { BrainContext, Flow, Msg } from './types';

const STORE_KEY = 'formetak_coach_v1';
const NUDGE_KEY = 'formetak_coach_nudge';

const CoachOrb = CoachAvatar;

/* plain-text with line breaks and "•" bullets */
function RichText({ text }: { text: string }) {
  return (
    <>
      {text.split('\n').map((line, i) =>
        line.trim().startsWith('•') ? (
          <span key={i} className="flex gap-2">
            <span className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-volt" />
            <span>{line.replace(/^\s*•\s*/, '')}</span>
          </span>
        ) : (
          <span key={i} className={cn('block', !line.trim() && 'h-2')}>
            {line}
          </span>
        ),
      )}
    </>
  );
}

const ICONS = { stack: Layers, training: Dumbbell, nutrition: Salad, creatine: FlaskConical, order: PackageSearch, trophy: Trophy } as const;

export function Assistant() {
  const { t, lang, n } = useLang();
  const path = usePathname();
  const { me, orderById, s, ready } = useStore();
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [flow, setFlow] = useState<Flow>(null);
  const [typing, setTyping] = useState(false);
  const [input, setInput] = useState('');
  const [nudge, setNudge] = useState(false);
  const [unread, setUnread] = useState(false);
  const [surge, setSurge] = useState(false);

  /* every few seconds the idle launcher "powers up" for a beat */
  useEffect(() => {
    if (open) return;
    const id = setInterval(() => {
      setSurge(true);
      setTimeout(() => setSurge(false), 1300);
    }, 7000);
    return () => clearInterval(id);
  }, [open]);
  const scroller = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const busy = useRef(false);

  const ctx: BrainContext = useMemo(
    () => ({
      lang,
      path,
      meName: me?.name.split(' ')[0],
      findOrder: (id: string) => {
        const o = orderById(id);
        return o ? { id: o.id, status: o.status, payStatus: o.pay.status, total: o.total } : null;
      },
      challenges: ready ? s.challenges.filter((c) => !c.hidden).map((c) => ({ id: c.id, title: n(c.title), live: challengeStatus(c) === 'live', kind: c.kind })) : [],
    }),
    [lang, path, me, orderById, s.challenges, ready, n],
  );

  /* restore the conversation for this browser session */
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(STORE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as { msgs: Msg[]; flow: Flow };
        setMsgs(saved.msgs.map((m) => ({ ...m, streaming: false })));
        setFlow(saved.flow);
      }
    } catch {}
    if (!sessionStorage.getItem(NUDGE_KEY)) {
      const id = setTimeout(() => setNudge(true), 6000);
      return () => clearTimeout(id);
    }
  }, []);
  useEffect(() => {
    if (msgs.some((m) => m.streaming)) return;
    sessionStorage.setItem(STORE_KEY, JSON.stringify({ msgs, flow }));
  }, [msgs, flow]);

  /* lock the page behind the full-screen panel on phones */
  useEffect(() => {
    if (!open) return;
    const mq = window.matchMedia('(max-width: 639px)');
    if (mq.matches) document.documentElement.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 350);
    return () => {
      if (mq.matches) document.documentElement.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [msgs, typing, open]);

  /* the bot "types": thinking pause, then the text streams in, then cards and chips appear */
  const botSay = useCallback(
    (text: string, rest: Pick<Msg, 'cards' | 'chips'>) =>
      new Promise<void>((resolve) => {
        const id = uid('b');
        setMsgs((m) => [...m, { id, role: 'bot', text: '', streaming: true }]);
        let i = 0;
        const step = Math.max(2, Math.ceil(text.length / 90));
        const tick = () => {
          i = Math.min(text.length, i + step);
          setMsgs((m) => m.map((x) => (x.id === id ? { ...x, text: text.slice(0, i) } : x)));
          if (i < text.length) setTimeout(tick, 16);
          else {
            setMsgs((m) => m.map((x) => (x.id === id ? { ...x, streaming: false, ...rest } : x)));
            resolve();
          }
        };
        tick();
      }),
    [],
  );

  const send = useCallback(
    async (raw: string) => {
      const text = raw.trim();
      if (!text || busy.current) return;
      busy.current = true;
      setInput('');
      setMsgs((m) => [...m.map((x) => ({ ...x, chips: undefined })), { id: uid('u'), role: 'user', text }]);
      setTyping(true);
      const r = reply(text, flow, ctx);
      await new Promise((res) => setTimeout(res, 550 + Math.min(900, r.text.length * 4)));
      setTyping(false);
      setFlow(r.flow);
      await botSay(r.text, { cards: r.cards, chips: r.chips });
      if (!open) setUnread(true);
      busy.current = false;
    },
    [flow, ctx, botSay, open],
  );

  /* the rest of the site can open the coach with a ready question (see ./ask.ts) */
  const sendRef = useRef(send);
  useEffect(() => {
    sendRef.current = send;
  }, [send]);
  useEffect(() => {
    const on = (e: Event) => {
      const q = (e as CustomEvent<string>).detail;
      setOpen(true);
      setNudge(false);
      setUnread(false);
      sessionStorage.setItem(NUDGE_KEY, '1');
      window.setTimeout(() => sendRef.current(q), 420);
    };
    window.addEventListener('ask-coach', on);
    return () => window.removeEventListener('ask-coach', on);
  }, []);

  const openPanel = () => {
    setOpen(true);
    setNudge(false);
    setUnread(false);
    sessionStorage.setItem(NUDGE_KEY, '1');
    if (msgs.length === 0) {
      const w = welcome(ctx);
      setFlow(w.flow);
      setTyping(true);
      setTimeout(() => {
        setTyping(false);
        botSay(w.text, { cards: w.cards, chips: w.chips });
      }, 500);
    }
  };

  const reset = () => {
    setMsgs([]);
    setFlow(null);
    sessionStorage.removeItem(STORE_KEY);
    const w = welcome(ctx);
    setFlow(w.flow);
    botSay(w.text, { cards: w.cards, chips: w.chips });
  };

  const pagePid = path.startsWith('/product/') ? path.split('/')[2] : undefined;
  const pageProduct = pagePid ? productById(pagePid) : undefined;
  const lastChips = !typing && msgs.length ? msgs[msgs.length - 1].chips : undefined;
  const actions = QUICK_ACTIONS(lang);
  const showTiles = msgs.filter((m) => m.role === 'user').length === 0 && !typing;

  if (path.startsWith('/admin')) return null;

  return (
    <>
      {/* ---------- floating launcher ---------- */}
      <AnimatePresence>
        {!open && (
          <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }} transition={{ type: 'spring', stiffness: 320, damping: 22 }} className="fixed bottom-5 end-5 z-[60] flex items-end gap-3">
            <AnimatePresence>
              {nudge && (
                <motion.button
                  type="button"
                  onClick={openPanel}
                  initial={{ opacity: 0, y: 10, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.95 }}
                  className="mb-2 hidden max-w-[220px] rounded-2xl rounded-ee-md border border-white/10 bg-surface/95 px-4 py-3 text-start shadow-float backdrop-blur-md sm:block"
                >
                  <span className="block text-small font-extrabold text-ink">{t('محتاج مساعدة تختار؟ 👋', 'Need help choosing? 👋')}</span>
                  <span className="block text-caption text-muted">{t('اسأل الكوتش، هيرشحلك الأنسب لهدفك.', 'Ask the Coach for picks that fit your goal.')}</span>
                </motion.button>
              )}
            </AnimatePresence>
            <button
              type="button"
              onClick={openPanel}
              onMouseEnter={() => setSurge(true)}
              onMouseLeave={() => setSurge(false)}
              aria-label={t('افتح كوتش فورمتك', 'Open Formetak Coach')}
              className="group relative rounded-full transition-transform duration-300 hover:scale-110 active:scale-95"
            >
              {/* shockwave rings */}
              <span className="absolute inset-1 animate-ping rounded-full border-2 border-volt/40 [animation-duration:2.6s]" />
              <motion.span className="absolute inset-0 rounded-full bg-volt/20 blur-xl" animate={{ opacity: surge ? 1 : [0.35, 0.7, 0.35] }} transition={{ repeat: surge ? 0 : Infinity, duration: 2.4 }} />
              <CoachOrb size={68} thinking={surge} />
              {unread && <span className="absolute end-0 top-0 h-3.5 w-3.5 rounded-full bg-red ring-2 ring-canvas" />}
              <span className="pointer-events-none absolute bottom-full end-0 mb-2 hidden whitespace-nowrap rounded-full border border-volt/30 bg-black/90 px-3 py-1 text-caption font-extrabold text-volt opacity-0 transition-opacity group-hover:opacity-100 sm:block">
                ⚡ {t('كوتش فورمتك · مدربك الشخصي', 'Formetak Coach · your personal coach')}
              </span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ---------- panel ---------- */}
      <AnimatePresence>
        {open && (
          <motion.section
            role="dialog"
            aria-label={t('كوتش فورمتك', 'Formetak Coach')}
            initial={{ opacity: 0, y: 30, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.97 }}
            transition={{ duration: 0.4, ease: EASE }}
            className="fixed inset-0 z-[95] flex flex-col overflow-clip bg-canvas sm:inset-auto sm:bottom-5 sm:end-5 sm:h-[min(700px,calc(100svh-2.5rem))] sm:w-[410px] sm:rounded-[1.75rem] sm:border sm:border-white/10 sm:bg-canvas/95 sm:shadow-[0_40px_120px_-30px_rgba(0,0,0,0.9)] sm:backdrop-blur-2xl"
          >
            <div className="pointer-events-none absolute inset-x-0 -top-32 mx-auto h-64 w-64 rounded-full bg-volt/15 blur-[80px]" aria-hidden />
            {/* power-up flash when the panel opens */}
            <motion.div className="pointer-events-none absolute inset-0 z-20 bg-volt" initial={{ opacity: 0.35 }} animate={{ opacity: 0 }} transition={{ duration: 0.6, ease: 'easeOut' }} aria-hidden />

            {/* header */}
            <header className="slashes relative flex items-center gap-3 border-b border-white/10 px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
              <CoachOrb size={48} thinking={typing} />
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 whitespace-nowrap text-[1.05rem] font-extrabold text-ink">
                  {t('كوتش فورمتك', 'Formetak Coach')}
                  <span className="rounded-md bg-volt px-1.5 py-px text-[0.62rem] font-black text-on-volt">AI</span>
                </p>
                <p className="flex min-w-0 items-center gap-1.5 text-caption text-muted">
                  <span className="relative flex h-1.5 w-1.5 shrink-0">
                    <span className="absolute inset-0 animate-ping rounded-full bg-ok" />
                    <span className="relative h-1.5 w-1.5 rounded-full bg-ok" />
                  </span>
                  <span className="truncate">{typing ? t('بيشحن الرد…', 'charging a reply…') : t('مدربك الشخصي · جاهز 24/7', 'Your personal coach · ready 24/7')}</span>
                </p>
              </div>
              <a href={`https://wa.me/${BRAND.whatsapp}`} target="_blank" rel="noreferrer" aria-label={t('واتساب', 'WhatsApp')} className="flex h-9 w-9 items-center justify-center rounded-full text-wa transition-colors hover:bg-white/5">
                <MessageCircle size={18} />
              </a>
              <button type="button" onClick={reset} aria-label={t('محادثة جديدة', 'New chat')} className="flex h-9 w-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-white/5 hover:text-ink">
                <RotateCcw size={16} />
              </button>
              <button type="button" onClick={() => setOpen(false)} aria-label={t('إغلاق', 'Close')} className="flex h-9 w-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-white/5 hover:text-ink">
                <X size={18} />
              </button>
              {/* energy line under the header: sweeps faster while thinking */}
              <span className="pointer-events-none absolute inset-x-0 -bottom-px h-[2px] overflow-hidden">
                <motion.span
                  className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-volt to-transparent"
                  animate={{ x: ['-120%', '320%'] }}
                  transition={{ repeat: Infinity, duration: typing ? 0.9 : 3.2, ease: 'easeInOut' }}
                />
              </span>
            </header>

            {/* messages */}
            <div ref={scroller} data-lenis-prevent className="slim-scroll relative flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-4">
              {msgs.map((m) =>
                m.role === 'user' ? (
                  <motion.div key={m.id} initial={{ opacity: 0, y: 8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} className="flex justify-end">
                    <p className="max-w-[82%] whitespace-pre-wrap rounded-2xl rounded-ee-md bg-volt px-3.5 py-2.5 text-small font-semibold text-on-volt">{m.text}</p>
                  </motion.div>
                ) : (
                  <motion.div key={m.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex gap-2.5">
                    <CoachOrb size={30} className="-mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <div className="w-fit max-w-full rounded-2xl rounded-ss-md border border-white/[0.06] border-s-2 border-s-volt/70 bg-white/[0.05] px-3.5 py-2.5 text-small leading-relaxed text-ink/95">
                        <RichText text={m.text} />
                        {m.streaming && <span className="ms-0.5 inline-block h-3.5 w-[2px] animate-pulse bg-volt align-middle" />}
                      </div>
                      {!m.streaming &&
                        m.cards?.map((c, i) => (
                          <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 * i, duration: 0.45, ease: EASE }}>
                            <CardView card={c} />
                          </motion.div>
                        ))}
                    </div>
                  </motion.div>
                ),
              )}

              {showTiles && msgs.length > 0 && !msgs[msgs.length - 1].streaming && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }} className="grid grid-cols-2 gap-2 ps-9">
                  {actions.map((a, i) => {
                    const Icon = ICONS[a.icon];
                    return (
                      <motion.button
                        key={a.label}
                        type="button"
                        onClick={() => send(a.prompt)}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.05 * i + 0.15, ease: EASE, duration: 0.45 }}
                        className="group flex flex-col items-start gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-start transition-colors hover:border-volt/50 hover:bg-volt/[0.06]"
                      >
                        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-volt/10 text-volt transition-colors group-hover:bg-volt group-hover:text-on-volt">
                          <Icon size={16} />
                        </span>
                        <span className="text-[0.78rem] font-bold leading-snug text-ink">{a.label}</span>
                      </motion.button>
                    );
                  })}
                </motion.div>
              )}

              {typing && (
                <div className="flex gap-2.5">
                  <CoachOrb size={30} thinking />
                  <div className="rounded-2xl rounded-ss-md border border-volt/20 bg-volt/[0.06] px-3 py-1.5">
                    <ChargingDots label={t('بيشحن الرد…', 'Charging up…')} />
                  </div>
                </div>
              )}
            </div>

            {/* quick replies */}
            <AnimatePresence>
              {(lastChips?.length || pageProduct) && (
                <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} data-lenis-prevent className="no-scrollbar flex gap-2 overflow-x-auto px-4 pb-2">
                  {pageProduct && !lastChips?.length && (
                    <button type="button" onClick={() => send(t(`احكيلي عن ${pageProduct.name.ar} وطريقة استخدامه`, `Tell me about ${pageProduct.name.en} and how to use it`))} className="shrink-0 whitespace-nowrap rounded-full border border-volt/40 bg-volt/10 px-3 py-1.5 text-caption font-bold text-volt">
                      {t('اسأل عن المنتج ده', 'Ask about this product')}
                    </button>
                  )}
                  {lastChips?.map((c) => (
                    <button key={c} type="button" onClick={() => send(c)} className="shrink-0 whitespace-nowrap rounded-full border border-white/15 px-3 py-1.5 text-caption font-bold text-ink transition-colors hover:border-volt hover:text-volt">
                      {c}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>

            {/* composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send(input);
              }}
              className="border-t border-white/10 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3"
            >
              <div className="flex items-end gap-2 rounded-2xl border border-white/10 bg-white/[0.04] p-1.5 ps-3.5 transition-colors focus-within:border-volt/60">
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      send(input);
                    }
                  }}
                  rows={1}
                  placeholder={t('اسأل عن منتج، خطة، أو طلبك…', 'Ask about a product, a plan, or your order…')}
                  className="max-h-28 min-h-[38px] flex-1 resize-none bg-transparent py-2 text-small text-ink outline-none placeholder:text-subtle"
                />
                <button type="submit" disabled={!input.trim() || typing} aria-label={t('إرسال', 'Send')} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-volt text-on-volt transition-transform hover:scale-105 disabled:bg-white/10 disabled:text-subtle">
                  <ArrowUp size={18} strokeWidth={2.6} />
                </button>
              </div>
              <p className="mt-2 text-center text-[0.65rem] text-subtle">{t('الكوتش بيقترح ومش بديل عن دكتور أو أخصائي تغذية · ديمو', 'The Coach suggests; it’s not a substitute for a doctor or dietitian · demo')}</p>
            </form>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}
