'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen, Heart, MessageSquare, Pin, Send, Trophy } from 'lucide-react';
import { BRAND } from '@/config/brand';
import { productById } from '@/data/catalog';
import { ARTICLES, tierOf } from '@/data/content';
import { useLang } from '@/context/LangContext';
import { useStore, type PostKind } from '@/store/store';
import { cn, EASE } from '@/lib/utils';
import { Avatar, BrandAvatar, Modal, Segmented, Skeleton, useToast } from '@/components/ui';
import { SignInModal } from '@/components/site/SignIn';

const KIND_LABEL: Record<PostKind, { ar: string; en: string; cls: string }> = {
  win: { ar: '🏆 فوز', en: '🏆 Win', cls: 'bg-volt/15 text-volt' },
  progress: { ar: '📈 تقدم', en: '📈 Progress', cls: 'bg-info/15 text-info' },
  review: { ar: '⭐ رأي', en: '⭐ Review', cls: 'bg-warn/15 text-warn' },
  brand: { ar: '⚡ فورمتك', en: '⚡ Formetak', cls: 'bg-volt text-on-volt' },
  checkin: { ar: '✅ تسجيل', en: '✅ Check-in', cls: 'bg-ok/15 text-ok' },
};

function Inner() {
  const { t, n, date, lang } = useLang();
  const { s, ready, me, memberById, addPost, toggleLike } = useStore();
  const sp = useSearchParams();
  const router = useRouter();
  const toast = useToast();
  const [tab, setTab] = useState<'feed' | 'tips'>(sp.get('tab') === 'tips' ? 'tips' : 'feed');
  const [text, setText] = useState('');
  const [kind, setKind] = useState<PostKind>('progress');
  const [signin, setSignin] = useState(false);
  const articleId = sp.get('a');
  const article = ARTICLES.find((a) => a.id === articleId);

  useEffect(() => setTab(sp.get('tab') === 'tips' ? 'tips' : 'feed'), [sp]);

  const posts = ready ? s.posts.filter((p) => !p.hidden).sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.at.localeCompare(a.at)) : [];
  const tips = ARTICLES.filter((a) => !ready || !s.hiddenContent.includes(a.id));
  const top = ready ? [...s.members].sort((a, b) => b.points - a.points).slice(0, 5) : [];

  const post = () => {
    if (!me) return setSignin(true);
    if (text.trim().length < 3) return;
    addPost(text.trim(), kind);
    setText('');
    toast(t('اتنشر! +٥ نقاط', 'Posted! +5 points'));
  };

  return (
    <div className="wrap pb-12 pt-8 lg:pt-12">
      <p className="eyebrow mb-3">{t('مجتمع فورمتك', 'Formetak community')}</p>
      <h1 className="h-display text-[clamp(2.4rem,7vw,4.6rem)] text-ink">{t('اتمرن. شارك. اكسب.', 'Train. Share. Win.')}</h1>
      <div className="mt-6">
        <Segmented
          id="community"
          value={tab}
          onChange={(v) => router.replace(`/community${v === 'tips' ? '?tab=tips' : ''}`, { scroll: false })}
          options={[
            { value: 'feed', label: t('المنشورات', 'Feed') },
            { value: 'tips', label: t('نصايح وتمارين', 'Tips & workouts') },
          ]}
          className="w-fit"
        />
      </div>

      <AnimatePresence mode="wait">
        {tab === 'feed' ? (
          <motion.div key="feed" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
            <div className="min-w-0 space-y-4">
              {/* composer */}
              <div className="card p-4 sm:p-5">
                <div className="flex gap-3">
                  {me ? <Avatar m={me} size={40} /> : <span className="h-10 w-10 shrink-0 rounded-full bg-raised" />}
                  <textarea value={text} onChange={(e) => setText(e.target.value)} onFocus={() => !me && setSignin(true)} rows={2} placeholder={t('شارك تقدمك أو رأيك في منتج…', 'Share your progress or a product review…')} className="field min-h-[72px] resize-none" />
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="no-scrollbar flex min-w-0 max-w-full gap-1.5 overflow-x-auto">
                    {(['progress', 'checkin', 'review', 'win'] as PostKind[]).map((k) => (
                      <button key={k} type="button" onClick={() => setKind(k)} className={cn('chip py-1 text-caption', kind === k && 'chip-on')}>
                        {lang === 'ar' ? KIND_LABEL[k].ar : KIND_LABEL[k].en}
                      </button>
                    ))}
                  </div>
                  <button type="button" onClick={post} disabled={!!me && text.trim().length < 3} className="btn-volt px-4 py-2 text-small">
                    <Send size={14} /> {t('انشر', 'Post')}
                  </button>
                </div>
              </div>

              {!ready
                ? [0, 1, 2].map((i) => <Skeleton key={i} className="h-48" />)
                : posts.map((p, i) => {
                    const m = p.mid === 'brand' ? null : memberById(p.mid);
                    const liked = s.liked.includes(p.id);
                    const prod = p.pid ? productById(p.pid) : undefined;
                    const ch = p.cid ? s.challenges.find((c) => c.id === p.cid) : undefined;
                    return (
                      <motion.article key={p.id} layout initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 6) * 0.04, ease: EASE, duration: 0.5 }} className={cn('card overflow-hidden', p.pinned && 'border-volt/40')}>
                        <div className="p-4 sm:p-5">
                          <div className="flex items-center gap-3">
                            {m ? <Avatar m={m} size={40} /> : <BrandAvatar size={40} />}
                            <div className="min-w-0 flex-1">
                              <p className="flex items-center gap-2 truncate text-small font-bold">
                                {m ? m.name : n(BRAND.name)}
                                {m && <span className="rounded-full px-1.5 text-[0.65rem] font-bold" style={{ color: tierOf(m.lifetime).color, background: `${tierOf(m.lifetime).color}22` }}>{n(tierOf(m.lifetime).name)}</span>}
                              </p>
                              <p className="text-caption text-subtle">{date(p.at, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</p>
                            </div>
                            {p.pinned && <Pin size={15} className="text-volt" />}
                            <span className={cn('rounded-full px-2 py-0.5 text-[0.68rem] font-bold', KIND_LABEL[p.kind].cls)}>{lang === 'ar' ? KIND_LABEL[p.kind].ar : KIND_LABEL[p.kind].en}</span>
                          </div>
                          <p className="mt-3 whitespace-pre-line text-body leading-relaxed text-ink/90">{n(p.text)}</p>
                        </div>
                        {p.img && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={p.img} alt="" loading="lazy" className="aspect-[16/9] w-full bg-raised object-cover" />
                        )}
                        <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-2.5 sm:px-5">
                          <button type="button" onClick={() => toggleLike(p.id)} className={cn('flex items-center gap-1.5 rounded-full px-2 py-1 text-small font-bold transition-colors', liked ? 'text-red' : 'text-muted hover:text-ink')} aria-pressed={liked}>
                            <motion.span key={String(liked)} initial={{ scale: 0.5 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 15 }}>
                              <Heart size={17} className={liked ? 'fill-red' : ''} />
                            </motion.span>
                            {p.likes}
                          </button>
                          {prod && (
                            <Link href={`/product/${prod.id}`} className="truncate text-caption font-bold text-volt hover:underline">
                              {n(prod.name)}
                            </Link>
                          )}
                          {ch && !prod && (
                            <Link href={`/challenges/${ch.id}`} className="flex items-center gap-1 truncate text-caption font-bold text-volt hover:underline">
                              <Trophy size={12} /> {n(ch.title)}
                            </Link>
                          )}
                        </div>
                      </motion.article>
                    );
                  })}
            </div>

            <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
              <div className="card p-5">
                <p className="mb-4 flex items-center gap-2 font-extrabold">
                  <Trophy size={17} className="text-volt" /> {t('أكتر الأعضاء نقاط', 'Top members')}
                </p>
                <ol className="space-y-2.5">
                  {top.map((m, i) => (
                    <li key={m.id} className="flex items-center gap-3">
                      <span className={cn('num w-5 text-center', i === 0 ? 'text-volt' : 'text-subtle')}>{i + 1}</span>
                      <Avatar m={m} size={30} />
                      <span className="min-w-0 flex-1 truncate text-small font-semibold">{m.name}</span>
                      <span className="num text-small text-muted" dir="ltr">
                        {m.points}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
              <div className="rounded-3xl bg-volt p-5 text-on-volt">
                <MessageSquare size={20} />
                <p className="h-display mt-3 text-[1.6rem]">{t('كل منشور = ٥ نقاط', 'Every post = 5 points')}</p>
                <p className="mt-1 text-small font-semibold opacity-75">{t('النقاط بتتحول لخصومات وهدايا من صفحة حسابك.', 'Turn points into discounts and gifts from your account.')}</p>
                <Link href="/account" className="btn mt-4 bg-on-volt text-volt">
                  {t('شوف نقاطك', 'See your points')}
                </Link>
              </div>
            </aside>
          </motion.div>
        ) : (
          <motion.div key="tips" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tips.map((a, i) => (
              <motion.button key={a.id} type="button" onClick={() => router.push(`/community?tab=tips&a=${a.id}`, { scroll: false })} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="group overflow-hidden rounded-3xl border border-line bg-surface text-start transition-colors hover:border-volt/60">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={a.img} alt="" loading="lazy" className="aspect-[16/10] w-full bg-raised object-cover transition-transform duration-700 group-hover:scale-105" />
                <div className="p-5">
                  <p className="text-caption font-bold text-volt">
                    <BookOpen size={12} className="-mt-0.5 me-1 inline" /> {t(`${a.mins} دقايق`, `${a.mins} min`)}
                  </p>
                  <h2 className="mt-2 text-[1.05rem] font-bold leading-snug group-hover:text-volt">{n(a.title)}</h2>
                  <p className="mt-2 line-clamp-2 text-small text-muted">{n(a.excerpt)}</p>
                </div>
              </motion.button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      <Modal open={!!article} onClose={() => router.replace('/community?tab=tips', { scroll: false })} title={article ? n(article.title) : ''} size="lg">
        {article && (
          <div className="space-y-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={article.img} alt="" className="aspect-[16/8] w-full rounded-2xl bg-raised object-cover" />
            {article.body.map((b, i) => (
              <p key={i} className="text-body leading-relaxed text-muted">
                {n(b)}
              </p>
            ))}
            <p className="rounded-2xl bg-inset p-3 text-caption text-subtle">{t('معلومات عامة مش بديل عن استشارة دكتور أو أخصائي تغذية.', 'General information, not a substitute for advice from a doctor or dietitian.')}</p>
          </div>
        )}
      </Modal>
      <SignInModal open={signin} onClose={() => setSignin(false)} />
    </div>
  );
}

export default function CommunityPage() {
  return (
    <Suspense fallback={<div className="wrap py-20" />}>
      <Inner />
    </Suspense>
  );
}
