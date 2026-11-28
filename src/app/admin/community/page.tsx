'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { BookOpen, Clock, Eye, EyeOff, Heart, MessagesSquare, Package, Pin, PinOff, Trophy } from 'lucide-react';
import { useLang } from '@/context/LangContext';
import { ARTICLES } from '@/data/content';
import { productById } from '@/data/catalog';
import { cn } from '@/lib/utils';
import { useStore } from '@/store/store';
import type { PostKind } from '@/store/types';
import { Avatar, BrandAvatar, Empty, Pill, Segmented, Switch, useToast } from '@/components/ui';
import { ago, memberName, POST_KIND } from '@/components/admin/format';
import { CountTabs, fadeUp, PageHead, PageSkeleton, Stat, Thumb } from '@/components/admin/kit';

type Tab = 'posts' | 'content';
const ART_KIND = {
  nutrition: { ar: 'تغذية', en: 'Nutrition' },
  workout: { ar: 'تمرين', en: 'Workout' },
  guide: { ar: 'دليل', en: 'Guide' },
  video: { ar: 'فيديو', en: 'Video' },
} as const;

export default function CommunityPage() {
  const { ready, s } = useStore();
  const { t, num } = useLang();
  const [tab, setTab] = useState<Tab>('posts');

  if (!ready) return <PageSkeleton />;
  const likes = s.posts.reduce((a, p) => a + p.likes, 0);

  return (
    <>
      <PageHead
        eyebrow={
          <>
            <MessagesSquare size={13} /> {t('المجتمع', 'Community')}
          </>
        }
        title={t('المجتمع', 'Community')}
        sub={t('البوستات والمحتوى اللي بيظهر في صفحة المجتمع', 'Posts and content shown on the community page')}
        actions={
          <Segmented<Tab>
            id="comm-tab"
            value={tab}
            onChange={setTab}
            options={[
              { value: 'posts', label: t('البوستات', 'Posts') },
              { value: 'content', label: t('المحتوى', 'Content') },
            ]}
          />
        }
      />

      <motion.div {...fadeUp(1)} className="mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Stat label={t('بوست', 'Posts')} value={num(s.posts.length)} Icon={MessagesSquare} />
        <Stat label={t('لايك', 'Likes')} value={num(likes)} Icon={Heart} tone="red" />
        <Stat label={t('متثبت', 'Pinned')} value={num(s.posts.filter((p) => p.pinned).length)} Icon={Pin} tone="volt" />
        <Stat label={t('مقالات منشورة', 'Published articles')} value={`${num(ARTICLES.filter((a) => !s.hiddenContent.includes(a.id)).length)}/${num(ARTICLES.length)}`} Icon={BookOpen} tone="info" />
      </motion.div>

      {tab === 'posts' ? <Posts /> : <Content />}
    </>
  );
}

function Posts() {
  const { s, memberById, updatePost } = useStore();
  const { t, n, num, lang } = useLang();
  const toast = useToast();
  const [kind, setKind] = useState<'all' | PostKind | 'hidden'>('all');
  const sorted = [...s.posts].sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.at.localeCompare(a.at));
  const list = sorted.filter((p) => (kind === 'all' ? true : kind === 'hidden' ? p.hidden : p.kind === kind));
  const kinds = Object.keys(POST_KIND) as PostKind[];

  return (
    <>
      <motion.div {...fadeUp(2)} className="mb-4">
        <CountTabs<'all' | PostKind | 'hidden'>
          id="post-kind"
          value={kind}
          onChange={setKind}
          items={[
            { k: 'all', label: t('الكل', 'All'), count: s.posts.length },
            ...kinds.map((k) => ({ k, label: n(POST_KIND[k].label), count: s.posts.filter((p) => p.kind === k).length })),
            { k: 'hidden', label: t('مخفي', 'Hidden'), count: s.posts.filter((p) => p.hidden).length },
          ]}
        />
      </motion.div>
      {list.length ? (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {list.map((p, i) => {
            const m = p.mid === 'brand' ? undefined : memberById(p.mid);
            const ch = p.cid ? s.challenges.find((c) => c.id === p.cid) : undefined;
            const prod = p.pid ? productById(p.pid) : undefined;
            return (
              <motion.article key={p.id} layout {...fadeUp(i)} className={cn('card relative flex min-w-0 flex-col p-4', p.pinned && 'border-volt/40', p.hidden && 'opacity-55')}>
                {p.pinned && (
                  <span className="absolute -top-2 end-4 inline-flex items-center gap-1 rounded-full bg-volt px-2 py-0.5 text-[0.66rem] font-bold text-on-volt shadow-volt">
                    <Pin size={10} /> {t('متثبت', 'Pinned')}
                  </span>
                )}
                <div className="flex items-center gap-2.5">
                  {p.mid === 'brand' ? <BrandAvatar size={38} /> : <Avatar m={m ? { name: memberName(m, lang), hue: m.hue } : null} size={38} />}
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-small font-bold text-ink">{p.mid === 'brand' ? t('فورمتك', 'Formetak') : memberName(m, lang)}</div>
                    <div className="text-caption text-subtle">{ago(p.at, t)}</div>
                  </div>
                  <Pill tone={POST_KIND[p.kind].tone}>{n(POST_KIND[p.kind].label)}</Pill>
                </div>
                <div className="mt-3 flex gap-3">
                  <p className="min-w-0 flex-1 text-small leading-6 text-ink">{n(p.text)}</p>
                  {p.img && <Thumb src={p.img} className="h-20 w-20" />}
                </div>
                {(ch || prod) && (
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  {ch && (
                    <span className="inline-flex max-w-full items-center gap-1 truncate rounded-full bg-raised px-2.5 py-0.5 text-[0.7rem] text-muted">
                      <Trophy size={11} className="text-volt" /> {n(ch.title)}
                    </span>
                  )}
                  {prod && (
                    <span className="inline-flex max-w-full items-center gap-1 truncate rounded-full bg-raised px-2.5 py-0.5 text-[0.7rem] text-muted">
                      <Package size={11} className="text-volt" /> {n(prod.name)}
                    </span>
                  )}
                </div>
                )}
                <div className="mt-auto pt-3">
                <div className="flex items-center justify-between gap-2 border-t border-line pt-3">
                  <span className="inline-flex items-center gap-1.5 text-small text-muted">
                    <Heart size={14} className="fill-red text-red" /> <span className="num">{num(p.likes)}</span>
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        updatePost(p.id, { pinned: !p.pinned });
                        toast(p.pinned ? t('اتشال التثبيت', 'Unpinned') : t('البوست اتثبت فوق 📌', 'Pinned to top 📌'));
                      }}
                      className={cn('chip', p.pinned && 'chip-on')}
                    >
                      {p.pinned ? <PinOff size={13} /> : <Pin size={13} />} {p.pinned ? t('شيل التثبيت', 'Unpin') : t('ثبّت', 'Pin')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        updatePost(p.id, { hidden: !p.hidden });
                        toast(p.hidden ? t('البوست ظهر تاني', 'Post visible again') : t('البوست اتخفى', 'Post hidden'));
                      }}
                      className="chip"
                    >
                      {p.hidden ? <Eye size={13} /> : <EyeOff size={13} />} {p.hidden ? t('أظهر', 'Show') : t('اخفي', 'Hide')}
                    </button>
                  </div>
                </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      ) : (
        <Empty icon={<MessagesSquare size={20} />} title={t('مفيش بوستات هنا', 'No posts here')} />
      )}
    </>
  );
}

function Content() {
  const { s, toggleContent } = useStore();
  const { t, n, num } = useLang();
  const toast = useToast();
  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
      {ARTICLES.map((a, i) => {
        const on = !s.hiddenContent.includes(a.id);
        return (
          <motion.article key={a.id} {...fadeUp(i + 2)} className={cn('card flex min-w-0 gap-3.5 p-3.5 transition-opacity', !on && 'opacity-55')}>
            <Thumb src={a.img} className="h-24 w-24 sm:h-28 sm:w-28" rounded="rounded-2xl" />
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex items-center gap-2">
                <span className="eyebrow">{n(ART_KIND[a.kind])}</span>
                <span className="inline-flex items-center gap-1 text-caption text-subtle">
                  <Clock size={11} /> <span className="num">{num(a.mins)}</span> {t('دقيقة', 'min')}
                </span>
              </div>
              <h3 className="mt-1 line-clamp-2 text-small font-bold leading-5 text-ink">{n(a.title)}</h3>
              <p className="mt-1 line-clamp-2 text-caption text-muted">{n(a.excerpt)}</p>
              <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                <Pill tone={on ? 'ok' : 'mute'}>{on ? t('منشور', 'Published') : t('مخفي', 'Hidden')}</Pill>
                <Switch
                  on={on}
                  label={t('منشور', 'Published')}
                  onChange={() => {
                    toggleContent(a.id);
                    toast(on ? t('المقال اتخفى من الموقع', 'Article unpublished') : t('المقال اتنشر', 'Article published'));
                  }}
                />
              </div>
            </div>
          </motion.article>
        );
      })}
    </div>
  );
}
