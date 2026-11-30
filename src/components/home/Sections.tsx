'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpLeft, ArrowUpRight, Battery, Check, Dumbbell, Flame, Heart, HeartPulse, ShieldCheck, Sparkles, Timer, Trophy, Users, Zap } from 'lucide-react';
import { BRAND } from '@/config/brand';
import { CATS, GOALS, productById, type CatId, type Goal } from '@/data/catalog';
import { ARTICLES } from '@/data/content';
import { useLang } from '@/context/LangContext';
import { challengeStatus, leaderboard, scoreOf, useStore, type Challenge } from '@/store/store';
import { CH_STATUS } from '@/lib/labels';
import { cn, daysBetween, EASE, todayISO } from '@/lib/utils';
import { Avatar, BrandAvatar, Pill, Skeleton } from '@/components/ui';
import { ProductCard, ProductStage } from '@/components/site/ProductCard';
import { Reveal, SectionHead } from '@/components/site/Section';

const CAT_REP: Record<CatId, string> = {
  creatine: 'creatine-mono',
  protein: 'whey-isolate',
  preworkout: 'preworkout-volt',
  gainer: 'mass-gainer',
  aminos: 'bcaa',
  health: 'omega3',
  apparel: 'hoodie',
  accessories: 'shaker',
  boxes: 'box-tank',
};
const CAT_FLAVOR: Partial<Record<CatId, string>> = { protein: 'straw', accessories: 'volt', apparel: 'volt' };

const GOAL_ICON: Record<Goal, typeof Dumbbell> ={ muscle: Dumbbell, strength: Zap, energy: Battery, cut: Flame, recovery: Timer, health: HeartPulse };

export function useArrow() {
  const { lang } = useLang();
  return lang === 'ar' ? ArrowUpLeft : ArrowUpRight;
}

/* ---------- categories rail ---------- */
export function Categories() {
  const { t, n } = useLang();
  return (
    <section className="wrap pt-16">
      <SectionHead eyebrow={t('الأقسام', 'Categories')} title={t('كل اللي محتاجه للجيم', 'Everything for the gym')} />
      <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:grid-cols-9">
        {CATS.map((c, i) => {
          const rep = productById(CAT_REP[c.id])!;
          return (
            <Reveal key={c.id} delay={i * 0.04} className="w-[38%] shrink-0 snap-start sm:w-auto">
              <Link href={`/shop?cat=${c.id}`} className="group block">
                <ProductStage p={rep} flavor={CAT_FLAVOR[c.id]} className="aspect-square rounded-3xl" artClass="!h-[78%] !w-[78%] -translate-y-[6%] transition-transform duration-700 ease-out group-hover:-translate-y-[10%] group-hover:scale-110 group-hover:rotate-3">
                  <span className="absolute inset-x-3 bottom-3 rounded-full bg-black/70 px-3 py-1.5 text-center text-caption font-extrabold text-white backdrop-blur">{n(c.name)}</span>
                </ProductStage>
              </Link>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}

/* ---------- shop by goal ---------- */
export function Goals() {
  const { t, n } = useLang();
  const Arrow = useArrow();
  return (
    <section className="wrap pt-24">
      <SectionHead eyebrow={t('اختار هدفك', 'Shop by goal')} title={t('إنت بتتمرن عشان إيه؟', 'What are you training for?')} sub={t('اختار هدفك ونرشحلك اللي يناسبك بالظبط.', 'Pick a goal and we’ll show you exactly what fits.')} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {GOALS.map((g, i) => {
          const Icon = GOAL_ICON[g.id];
          return (
            <Reveal key={g.id} delay={i * 0.05}>
              <Link href={`/shop?goal=${g.id}`} className="group relative flex h-full min-h-[132px] flex-col justify-between overflow-hidden rounded-3xl border border-line bg-surface p-4 transition-colors duration-300 hover:border-volt sm:min-h-[160px] sm:p-6">
                <span className="absolute inset-0 origin-bottom scale-y-0 bg-volt transition-transform duration-500 ease-out group-hover:scale-y-100" />
                <span className="relative flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-volt/10 text-volt transition-colors group-hover:bg-black/10 group-hover:text-on-volt">
                    <Icon size={20} />
                  </span>
                  <Arrow size={20} className="text-subtle transition-colors group-hover:text-on-volt" />
                </span>
                <span className="relative">
                  <span className="h-display block text-[clamp(1.3rem,3vw,1.9rem)] text-ink transition-colors group-hover:text-on-volt">{n(g.name)}</span>
                  <span className="mt-1 block text-caption text-muted transition-colors group-hover:text-on-volt/70">{n(g.sub)}</span>
                </span>
              </Link>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}

/* ---------- best sellers with tabs ---------- */
export function BestSellers() {
  const { t } = useLang();
  const { visibleProducts, ready } = useStore();
  const [tab, setTab] = useState<'best' | 'protein' | 'boxes'>('best');
  const list = useMemo(() => {
    if (tab === 'boxes') return visibleProducts.filter((p) => p.cat === 'boxes');
    if (tab === 'protein') return visibleProducts.filter((p) => p.cat === 'protein' || p.cat === 'gainer' || p.cat === 'creatine').slice(0, 4);
    return [...visibleProducts].filter((p) => p.cat !== 'boxes').sort((a, b) => b.reviews - a.reviews).slice(0, 4);
  }, [tab, visibleProducts]);
  const Arrow = useArrow();
  const tabs = [
    { k: 'best' as const, l: t('الأكثر مبيعًا', 'Best sellers') },
    { k: 'protein' as const, l: t('بروتين وكرياتين', 'Protein & creatine') },
    { k: 'boxes' as const, l: t('البوكسات', 'Boxes') },
  ];
  return (
    <section className="wrap pt-24">
      <SectionHead
        eyebrow={t('المتجر', 'The shop')}
        title={t('اللي الكل بيطلبه', 'What everyone’s ordering')}
        action={
          <Link href="/shop" className="btn-ghost">
            {t('كل المنتجات', 'All products')} <Arrow size={16} />
          </Link>
        }
      />
      <div className="no-scrollbar mb-6 flex gap-2 overflow-x-auto">
        {tabs.map((x) => (
          <button key={x.k} type="button" onClick={() => setTab(x.k)} className={cn('chip relative', tab === x.k && 'chip-on')}>
            {x.l}
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {ready ? list.map((p, i) => <ProductCard key={p.id} p={p} i={i} />) : [0, 1, 2, 3].map((i) => <Skeleton key={i} className="aspect-[4/6]" />)}
        </motion.div>
      </AnimatePresence>
    </section>
  );
}

/* ---------- signature box spotlight ---------- */
export function BoxSpotlight() {
  const { t, n, money } = useLang();
  const { addToCart } = useStore();
  const p = productById('box-tank')!;
  const size = p.sizes[0];
  return (
    <section className="wrap pt-24">
      <div className="relative overflow-hidden rounded-[2rem] border border-volt/30 bg-surface">
        <div className="slashes absolute inset-0 opacity-70" aria-hidden />
        <div className="relative grid items-center gap-8 p-6 sm:p-10 lg:grid-cols-2 lg:p-14">
          <Reveal>
            <p className="eyebrow mb-4">
              <Sparkles size={14} /> {t('البوكس الأشهر على تيك توك', 'Our most famous TikTok box')}
            </p>
            <h2 className="h-display text-[clamp(2.6rem,7vw,5rem)] text-ink">{n(p.name)}</h2>
            <p className="mt-4 max-w-md text-body text-muted">{n(p.desc)}</p>
            <ul className="mt-6 grid gap-2 sm:grid-cols-2">
              {p.contents!.map((c) => (
                <li key={c.en} className="flex items-center gap-2 text-small font-semibold text-ink">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-volt text-on-volt">
                    <Check size={12} strokeWidth={3} />
                  </span>
                  {n(c)}
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <div>
                <p className="text-small text-subtle line-through">{money(size.compare!)}</p>
                <p className="num text-[2.4rem] leading-none text-volt">{money(size.price)}</p>
              </div>
              <button type="button" onClick={() => addToCart(p.id, size.id, p.flavors?.[0]?.id)} className="btn-volt px-7 py-3.5 text-[1rem]">
                {t('ضيف البوكس للسلة', 'Add the box')}
              </button>
              <Link href="/box-builder" className="btn-ghost px-6 py-3.5 text-[1rem]">
                <Sparkles size={16} className="text-volt" /> {t('أو اعمل بوكسك بنفسك', 'Or build your own')}
              </Link>
              <Link href="/shop?cat=boxes" className="text-small font-bold text-muted underline-offset-4 hover:text-volt hover:underline">
                {t('شوف باقي البوكسات', 'See all boxes')}
              </Link>
            </div>
          </Reveal>
          <Reveal delay={0.1} className="relative">
            <div className="relative mx-auto aspect-square max-w-[480px]">
              <ProductStage p={p} className="absolute inset-0 rounded-[2rem]" artClass="!h-[84%] !w-[84%] animate-float" />
              <span className="absolute end-4 top-4 flex h-24 w-24 items-center justify-center rounded-full bg-black text-center text-volt shadow-float">
                <span className="absolute inset-1.5 animate-spin-slow rounded-full border-2 border-dashed border-volt/40" />
                <span className="num text-[1.3rem] leading-none" dir="ltr">
                  -{Math.round((1 - size.price / size.compare!) * 100)}%
                </span>
              </span>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ---------- challenge card (shared with /challenges) ---------- */
export function ChallengeCard({ c, i = 0 }: { c: Challenge; i?: number }) {
  const { t, n, num } = useLang();
  const { partsFor, s, memberById } = useStore();
  const status = challengeStatus(c);
  const parts = partsFor(c.id);
  const top = leaderboard(c, s.parts).slice(0, 3);
  const today = todayISO();
  const left = status === 'live' ? daysBetween(today, c.end) : status === 'upcoming' ? daysBetween(today, c.start) : 0;
  const pct = status === 'live' ? Math.min(100, (daysBetween(c.start, today) / Math.max(1, daysBetween(c.start, c.end))) * 100) : status === 'ended' ? 100 : 0;
  return (
    <Reveal delay={i * 0.06}>
      <Link href={`/challenges/${c.id}`} className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-line bg-surface transition-colors duration-300 hover:border-volt/60">
        <div className="relative aspect-[16/10] overflow-hidden bg-raised">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={c.cover} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
          <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/20 to-transparent" />
          <div className="absolute inset-x-4 top-4 flex items-center justify-between gap-2">
            <Pill tone={CH_STATUS[status].tone} className="bg-canvas/80 backdrop-blur">
              {n(CH_STATUS[status].label)}
            </Pill>
            {c.access === 'customers' && <span className="rounded-full bg-canvas/80 px-2.5 py-1 text-[0.7rem] font-bold text-volt backdrop-blur">{t('للعملاء', 'Customers')}</span>}
          </div>
        </div>
        <div className="flex flex-1 flex-col gap-3 p-5">
          <h3 className="h-display text-[1.6rem] text-ink">{n(c.title)}</h3>
          <p className="line-clamp-2 text-small text-muted">{n(c.sub)}</p>
          <div className="h-1.5 overflow-hidden rounded-full bg-raised">
            <motion.div className="h-full rounded-full bg-volt" initial={{ width: 0 }} whileInView={{ width: `${pct}%` }} viewport={{ once: true }} transition={{ duration: 1, ease: EASE }} />
          </div>
          <div className="mt-auto flex items-center justify-between gap-3 pt-1">
            <div className="flex items-center">
              <div className="flex -space-x-2 rtl:space-x-reverse">
                {top.map((p) => (
                  <Avatar key={p.id} m={memberById(p.mid)} size={28} className="ring-2 ring-surface" />
                ))}
              </div>
              <span className="ms-2 text-caption text-muted">
                <Users size={12} className="-mt-0.5 me-1 inline" />
                {num(parts.length)}
              </span>
            </div>
            <span className="text-caption font-bold text-volt">
              {status === 'live' ? t(`باقي ${left} يوم`, `${left} days left`) : status === 'upcoming' ? t(`يبدأ بعد ${left} يوم`, `Starts in ${left} days`) : t('شوف الفايزين', 'See winners')}
            </span>
          </div>
        </div>
      </Link>
    </Reveal>
  );
}

export function ChallengesStrip() {
  const { t, n, num } = useLang();
  const { s, ready, memberById } = useStore();
  const Arrow = useArrow();
  const list = ready ? s.challenges.filter((c) => !c.hidden && challengeStatus(c) !== 'ended').slice(0, 3) : [];
  const thirty = ready ? s.challenges.find((c) => c.id === 'ch-30') : undefined;
  const board = thirty ? leaderboard(thirty, s.parts).slice(0, 5) : [];

  return (
    <section className="relative mt-24 overflow-hidden border-y border-line bg-inset py-20">
      <div className="grid-bg absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" aria-hidden />
      <div className="wrap relative">
        <SectionHead
          eyebrow={
            <>
              <Trophy size={14} /> {t('تحديات فورمتك', 'Formetak challenges')}
            </>
          }
          title={n(BRAND.challengeCall)}
          sub={t('تحديات مجانية بجوايز حقيقية، وترتيب لايف يشوفه الكل. الالتزام هو اللي بيكسب.', 'Free challenges with real prizes and a live public leaderboard. Consistency wins.')}
          action={
            <Link href="/challenges" className="btn-volt">
              {t('كل التحديات', 'All challenges')} <Arrow size={16} />
            </Link>
          }
        />
        <div className="grid gap-4 lg:grid-cols-[1fr_1fr_0.9fr]">
          {ready ? list.slice(0, 2).map((c, i) => <ChallengeCard key={c.id} c={c} i={i} />) : [0, 1].map((i) => <Skeleton key={i} className="h-[380px]" />)}

          <Reveal delay={0.12}>
            <div className="flex h-full flex-col rounded-3xl border border-volt/30 bg-surface p-5">
              <div className="mb-4 flex items-center justify-between">
                <p className="font-bold text-ink">{t('ترتيب تحدي الـ٣٠ يوم', '30-day leaderboard')}</p>
                <span className="flex items-center gap-1.5 text-caption font-bold text-red">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-red" /> {t('لايف', 'LIVE')}
                </span>
              </div>
              <ol className="space-y-2">
                {board.map((p, i) => {
                  const m = memberById(p.mid);
                  return (
                    <motion.li key={p.id} initial={{ opacity: 0, x: 12 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.07, ease: EASE, duration: 0.5 }} className={cn('flex items-center gap-3 rounded-2xl p-2.5', i === 0 ? 'bg-volt text-on-volt' : 'bg-raised')}>
                      <span className="num w-5 text-center text-[1.1rem]">{i + 1}</span>
                      <Avatar m={m} size={30} />
                      <span className="min-w-0 flex-1 truncate text-small font-bold">{m?.name}</span>
                      <span className="num text-[1rem]" dir="ltr">
                        {thirty ? scoreOf(thirty, p) : 0}
                        <span className="ms-1 font-sans text-caption font-bold opacity-70">{t('يوم', 'd')}</span>
                      </span>
                    </motion.li>
                  );
                })}
              </ol>
              <Link href="/challenges/ch-30" className="btn-ghost mt-auto w-full translate-y-0 pt-3">
                {t('اشترك وابدأ النهارده', 'Join and start today')}
              </Link>
              <p className="mt-2 text-center text-caption text-subtle">{thirty && t(`${num(leaderboard(thirty, s.parts).length)} مشارك لحد دلوقتي`, `${num(leaderboard(thirty, s.parts).length)} joined so far`)}</p>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ---------- community strip ---------- */
export function CommunityStrip() {
  const { t, n, date } = useLang();
  const { s, ready, memberById } = useStore();
  const Arrow = useArrow();
  const posts = ready ? s.posts.filter((p) => !p.hidden).sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.at.localeCompare(a.at)).slice(0, 3) : [];
  return (
    <section className="wrap pt-24">
      <SectionHead
        eyebrow={t('مجتمع فورمتك', 'The community')}
        title={t('ناس زيك بتتمرن وبتكسب', 'People like you, training and winning')}
        action={
          <Link href="/community" className="btn-ghost">
            {t('ادخل المجتمع', 'Open community')} <Arrow size={16} />
          </Link>
        }
      />
      <div className="grid gap-4 md:grid-cols-3">
        {ready
          ? posts.map((p, i) => {
              const m = p.mid === 'brand' ? null : memberById(p.mid);
              return (
                <Reveal key={p.id} delay={i * 0.06}>
                  <article className="flex h-full flex-col overflow-hidden rounded-3xl border border-line bg-surface">
                    {p.img && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.img} alt="" loading="lazy" className="aspect-[16/10] w-full bg-raised object-cover" />
                    )}
                    <div className="flex flex-1 flex-col gap-3 p-5">
                      <div className="flex items-center gap-2.5">
                        {m ? <Avatar m={m} size={34} /> : <BrandAvatar size={34} />}
                        <div className="min-w-0">
                          <p className="truncate text-small font-bold text-ink">{m ? m.name : n(BRAND.name)}</p>
                          <p className="text-caption text-subtle">{date(p.at)}</p>
                        </div>
                      </div>
                      <p className="line-clamp-4 text-small leading-relaxed text-ink/90">{n(p.text)}</p>
                      <p className="mt-auto flex items-center gap-1.5 text-caption text-muted">
                        <Heart size={13} className="fill-red text-red" /> {p.likes}
                      </p>
                    </div>
                  </article>
                </Reveal>
              );
            })
          : [0, 1, 2].map((i) => <Skeleton key={i} className="h-72" />)}
      </div>
    </section>
  );
}

/* ---------- about the brand ---------- */
export function AboutBrand() {
  const { t, n } = useLang();
  return (
    <section className="wrap pt-24">
      <div className="grid items-center gap-8 lg:grid-cols-2">
        <Reveal className="relative order-2 lg:order-1">
          <div className="grid grid-cols-2 gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/brand/about-1.jpg" alt="" loading="lazy" className="aspect-[3/4] w-full rounded-3xl border border-line bg-raised object-cover" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/brand/about-2.jpg" alt="" loading="lazy" className="mt-10 aspect-[3/4] w-full rounded-3xl border border-line bg-raised object-cover" />
          </div>
        </Reveal>
        <Reveal className="order-1 lg:order-2">
          <p className="eyebrow mb-4">{t('حكايتنا', 'Our story')}</p>
          <h2 className="h-display text-[clamp(2.2rem,5.5vw,4rem)] text-ink">{t('من القنطرة لكل مصر', 'From El Qantara to all of Egypt')}</h2>
          <div className="mt-5 space-y-4 text-body text-muted">
            <p>
              {t(
                'فورمتك بدأت من صفحة تيك توك صغيرة بتبيع كرياتين وبروتين أصلي لأصحابنا في الجيم. النهارده بنوصل بوكسات لكل المحافظات، وبنعمل تحديات بجوايز بتجمع آلاف الناس.',
                'Formetak started as a small TikTok page selling original creatine and protein to friends at the gym. Today we ship boxes to every governorate and run challenges with prizes that bring thousands together.',
              )}
            </p>
            <p>{t('اللي بيفرقنا بسيط: منتج أصلي، سعر عادل، ومجتمع بيشجعك تكمّل. لأن معانا، كله كسبان.', 'What sets us apart is simple: original products, fair prices and a community that keeps you going. With us, everybody wins.')}</p>
          </div>
          <div className="mt-8 grid grid-cols-3 gap-3">
            {[
              { k: BRAND.stats.boxes, v: t('بوكس اتسلم', 'Boxes delivered') },
              { k: '27', v: t('محافظة بنوصلها', 'Governorates') },
              { k: '4.9', v: t('تقييم العملاء', 'Customer rating') },
            ].map((x) => (
              <div key={x.v} className="rounded-2xl border border-line bg-surface p-4">
                <p className="num text-[1.8rem] leading-none text-volt" dir="ltr">
                  {x.k}
                </p>
                <p className="mt-2 text-caption text-muted">{x.v}</p>
              </div>
            ))}
          </div>
          <p className="mt-6 text-small text-subtle">
            TikTok <span dir="ltr">{BRAND.tiktok}</span> · {n(BRAND.city)}
          </p>
        </Reveal>
      </div>
    </section>
  );
}

/* ---------- fitness content ---------- */
export function ContentTips() {
  const { t, n } = useLang();
  const { s, ready } = useStore();
  const Arrow = useArrow();
  const list = ARTICLES.filter((a) => !ready || !s.hiddenContent.includes(a.id)).slice(0, 3);
  const kind = { nutrition: t('تغذية', 'Nutrition'), workout: t('تمرين', 'Workout'), guide: t('دليل', 'Guide'), video: t('فيديو', 'Video') };
  return (
    <section className="wrap pt-24">
      <SectionHead
        eyebrow={t('اتعلم', 'Learn')}
        title={t('نصايح من غير فتي', 'No-nonsense tips')}
        action={
          <Link href="/community?tab=tips" className="btn-ghost">
            {t('كل النصايح', 'All tips')} <Arrow size={16} />
          </Link>
        }
      />
      <div className="grid gap-4 md:grid-cols-3">
        {list.map((a, i) => (
          <Reveal key={a.id} delay={i * 0.06}>
            <Link href={`/community?tab=tips&a=${a.id}`} className="group block overflow-hidden rounded-3xl border border-line bg-surface transition-colors hover:border-volt/60">
              <div className="relative aspect-[16/10] overflow-hidden bg-raised">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={a.img} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                <span className="absolute start-3 top-3 rounded-full bg-canvas/85 px-2.5 py-1 text-[0.7rem] font-bold text-volt backdrop-blur">
                  {kind[a.kind]} · {t(`${a.mins} دقايق`, `${a.mins} min`)}
                </span>
              </div>
              <div className="p-5">
                <h3 className="line-clamp-2 text-[1.05rem] font-bold leading-snug text-ink group-hover:text-volt">{n(a.title)}</h3>
                <p className="mt-2 line-clamp-2 text-small text-muted">{n(a.excerpt)}</p>
              </div>
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* ---------- verify-your-tub band ---------- */
export function VerifyBand() {
  const { t } = useLang();
  return (
    <section className="wrap pt-24">
      <Reveal>
        <div className="relative overflow-hidden rounded-[2rem] bg-volt p-8 text-on-volt sm:p-12">
          <ShieldCheck className="absolute -bottom-10 -end-6 h-56 w-56 opacity-10" />
          <div className="relative grid items-center gap-6 md:grid-cols-[1.4fr_1fr]">
            <div>
              <h2 className="h-display text-[clamp(2rem,5vw,3.4rem)]">{t('اتأكد إن علبتك أصلية', 'Make sure your tub is genuine')}</h2>
              <p className="mt-3 max-w-lg text-body font-semibold opacity-80">{t('كل علبة من فورمتك عليها كود. ادخله وهتعرف في ثانية، وكمان تاخد ٥٠ نقطة.', 'Every Formetak tub carries a code. Enter it for an instant check, plus 50 points.')}</p>
            </div>
            <Link href="/verify" className="btn justify-self-start bg-on-volt px-7 py-4 text-[1rem] text-volt hover:shadow-float md:justify-self-end">
              <ShieldCheck size={18} /> {t('اتأكد من منتجك', 'Verify my product')}
            </Link>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
