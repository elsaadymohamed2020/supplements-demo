import { BRAND, type L } from '@/config/brand';
import { DEFAULT_STOCK, PRODUCTS } from '@/data/catalog';
import { addDays, pick, rng, todayISO } from '@/lib/utils';
import type { Challenge, Channel, Coupon, Member, Order, OrderItem, OrderStatus, Participation, PayMethod, PayStatus, Post, State, Submission } from './types';

export const STATE_VERSION = 2;
const l = (ar: string, en: string): L => ({ ar, en });

const FIRST: [string, string][] = [
  ['محمد', 'Mohamed'], ['أحمد', 'Ahmed'], ['يوسف', 'Youssef'], ['عمر', 'Omar'], ['كريم', 'Karim'], ['مازن', 'Mazen'],
  ['عبدالرحمن', 'Abdelrahman'], ['زياد', 'Ziad'], ['مصطفى', 'Mostafa'], ['حسن', 'Hassan'], ['إسلام', 'Eslam'], ['سيف', 'Seif'],
  ['أدهم', 'Adham'], ['مروان', 'Marwan'], ['خالد', 'Khaled'], ['طارق', 'Tarek'], ['ياسين', 'Yassin'], ['علي', 'Ali'],
  ['بلال', 'Belal'], ['حمزة', 'Hamza'], ['إياد', 'Eyad'], ['شادي', 'Shady'], ['نور', 'Nour'], ['سلمى', 'Salma'],
  ['مريم', 'Mariam'], ['فرح', 'Farah'], ['هنا', 'Hana'], ['رنا', 'Rana'],
];
const LAST: [string, string][] = [
  ['عادل', 'Adel'], ['سمير', 'Samir'], ['حسين', 'Hussein'], ['خليل', 'Khalil'], ['مصطفى', 'Mostafa'], ['شريف', 'Sherif'],
  ['فتحي', 'Fathy'], ['جمال', 'Gamal'], ['رمضان', 'Ramadan'], ['سعيد', 'Saeed'], ['عبدالله', 'Abdallah'], ['الشافعي', 'El-Shafei'],
  ['منصور', 'Mansour'], ['حمدي', 'Hamdy'], ['ناصر', 'Nasser'], ['البنا', 'El-Banna'], ['يسري', 'Yousry'], ['زكي', 'Zaki'],
];
const GYMS = ['جيم الأبطال', 'آيرون زون', 'باور هاوس', 'تيتان فيتنس'];
/* index into GOVERNORATES, weighted toward the store's home area */
const GOV_W = [0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 4, 4, 5, 5, 6, 6, 2, 3, 7, 12, 8, 9, 13];
const CITIES: Record<number, string[]> = {
  0: ['القنطرة غرب', 'القنطرة شرق', 'الإسماعيلية', 'فايد', 'التل الكبير'],
  1: ['مدينة نصر', 'المعادي', 'التجمع', 'شبرا', 'حلوان'],
  2: ['الدقي', 'الهرم', 'أكتوبر', 'الشيخ زايد'],
  3: ['سموحة', 'سيدي جابر', 'العجمي'],
  4: ['حي الشرق', 'بورفؤاد', 'حي الزهور'],
  5: ['السويس', 'الأربعين', 'فيصل'],
  6: ['الزقازيق', 'العاشر من رمضان', 'فاقوس'],
};
const cityOf = (r: () => number, gov: number) => pick(r, CITIES[gov] ?? ['المركز']);

const hours = (r: () => number) => 9 + Math.floor(r() * 14);
const stamp = (date: string, h: number, m: number) => `${date}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`;

const STATUS_FLOW: OrderStatus[] = ['pending', 'confirmed', 'packed', 'shipped', 'delivered'];

/* popularity weights for random order lines */
const POP: [string, number][] = [
  ['creatine-mono', 22], ['whey-isolate', 14], ['whey-blend', 10], ['box-tank', 9], ['preworkout-volt', 8], ['box-brother', 6],
  ['shaker', 9], ['bcaa', 6], ['mass-gainer', 5], ['smartwatch', 6], ['box-starter', 5], ['creatine-hcl', 4], ['straps', 5],
  ['omega3', 4], ['l-carnitine', 3], ['multivitamin', 3], ['belt', 2], ['box-shred', 3],
  ['tee-pump', 8], ['hoodie', 5], ['shorts-train', 4], ['joggers', 3], ['tank-stringer', 3], ['tee-compression', 2], ['leggings', 2],
  ['gloves', 3], ['wraps', 3], ['bottle', 4], ['bands', 2], ['jump-rope', 2], ['knee-sleeves', 1], ['gym-bag', 2],
];
const POP_TOTAL = POP.reduce((s, [, w]) => s + w, 0);
function pickProduct(r: () => number) {
  let x = r() * POP_TOTAL;
  for (const [id, w] of POP) {
    x -= w;
    if (x <= 0) return id;
  }
  return POP[0][0];
}

export function seedState(): State {
  const r = rng(240611);
  const today = todayISO();

  /* ---------- members ---------- */
  const members: Member[] = [];
  const used = new Set<string>();
  for (let i = 0; members.length < 72; i++) {
    const f = pick(r, FIRST);
    const s = pick(r, LAST);
    const key = f[0] + s[0];
    if (used.has(key)) continue;
    used.add(key);
    const gov = pick(r, GOV_W);
    const joined = addDays(today, -Math.floor(10 + r() * 170));
    members.push({
      id: `m${members.length + 1}`,
      name: `${f[0]} ${s[0]}`,
      nameEn: `${f[1]} ${s[1]}`,
      phone: `01${pick(r, ['0', '1', '2', '5'])}${String(Math.floor(r() * 1e8)).padStart(8, '0')}`,
      gov,
      joinedAt: joined,
      points: 0,
      lifetime: 0,
      hue: Math.floor(r() * 360),
      gym: r() > 0.35 ? pick(r, GYMS) : undefined,
    });
  }

  /* ---------- orders (last 30 days) ---------- */
  const orders: Order[] = [];
  let no = 24001;
  for (let d = -30; d <= 0; d++) {
    const date = addDays(today, d);
    const count = d === 0 ? 3 : Math.round(3 + r() * 5 + (d > -10 ? 2 : 0));
    for (let k = 0; k < count; k++) {
      const m = pick(r, members);
      const lines = 1 + (r() > 0.6 ? 1 : 0) + (r() > 0.88 ? 1 : 0);
      const items: OrderItem[] = [];
      for (let j = 0; j < lines; j++) {
        const pid = pickProduct(r);
        const p = PRODUCTS.find((x) => x.id === pid)!;
        if (items.some((it) => it.pid === p.id)) continue;
        const size = pick(r, p.sizes);
        items.push({ pid: p.id, size: size.id, flavor: p.flavors ? pick(r, p.flavors).id : undefined, qty: r() > 0.85 ? 2 : 1, price: size.price });
      }
      const subtotal = items.reduce((s, it) => s + it.price * it.qty, 0);
      const hasBox = items.some((it) => it.pid.startsWith('box-'));
      const shipping = subtotal >= BRAND.freeShippingOver || hasBox ? 0 : BRAND.shippingFee;
      const discount = r() > 0.85 ? Math.round(subtotal * 0.1) : 0;
      const total = subtotal - discount + shipping;

      const pr = r();
      const method: PayMethod = pr < 0.45 ? 'cod' : pr < 0.65 ? 'instapay' : pr < 0.8 ? 'vodafone' : pr < 0.92 ? 'card' : 'fawry';
      const age = -d;
      let status: OrderStatus;
      if (r() < 0.04 && age > 1) status = 'cancelled';
      else if (age >= 5) status = 'delivered';
      else if (age >= 3) status = r() > 0.4 ? 'delivered' : 'shipped';
      else if (age === 2) status = r() > 0.5 ? 'shipped' : 'packed';
      else if (age === 1) status = r() > 0.5 ? 'packed' : 'confirmed';
      else status = k === 0 ? 'pending' : r() > 0.5 ? 'confirmed' : 'pending';

      let payStatus: PayStatus;
      if (method === 'cod') payStatus = status === 'delivered' ? 'paid' : status === 'cancelled' ? 'unpaid' : 'cod';
      else if (method === 'card') payStatus = status === 'cancelled' ? 'refunded' : 'paid';
      else if (method === 'fawry') payStatus = status === 'cancelled' ? 'unpaid' : age === 0 ? 'unpaid' : 'paid';
      else payStatus = status === 'cancelled' ? 'refunded' : age === 0 && status === 'pending' ? 'awaiting' : 'paid';

      const h = hours(r);
      const mm = Math.floor(r() * 60);
      const createdAt = stamp(date, d === 0 ? Math.min(h, Math.max(9, new Date().getHours() - k - 1)) : h, mm);
      const timeline: Order['timeline'] = [{ s: 'pending', at: createdAt }];
      if (status === 'cancelled') timeline.push({ s: 'cancelled', at: stamp(date, Math.min(h + 2, 23), mm) });
      else {
        const idx = STATUS_FLOW.indexOf(status);
        for (let x = 1; x <= idx; x++) timeline.push({ s: STATUS_FLOW[x], at: stamp(addDays(date, Math.min(x - 1, age)), Math.min(h + x, 23), mm) });
      }
      const ch: Channel = r() < 0.55 ? 'site' : r() < 0.66 ? 'whatsapp' : 'tiktok';
      const points = status === 'cancelled' ? 0 : Math.floor(total * BRAND.pointsPerEGP);
      if (points) {
        m.points += points;
        m.lifetime += points;
      }
      orders.push({
        id: `FT-${no++}`,
        createdAt,
        mid: m.id,
        name: m.name,
        phone: m.phone,
        gov: m.gov,
        city: cityOf(r, m.gov),
        address: `شارع ${pick(r, ['الجمهورية', 'التحرير', 'الجيش', 'السلام', 'النصر', 'المحطة'])}، عمارة ${1 + Math.floor(r() * 40)}`,
        items,
        subtotal,
        discount,
        shipping,
        total,
        coupon: discount ? 'WELCOME10' : undefined,
        pay: {
          method,
          status: payStatus,
          ref: method === 'instapay' || method === 'vodafone' ? `TX${Math.floor(1e7 + r() * 9e7)}` : method === 'fawry' ? String(Math.floor(1e8 + r() * 9e8)) : undefined,
          last4: method === 'card' ? String(1000 + Math.floor(r() * 9000)) : undefined,
          paidAt: payStatus === 'paid' ? createdAt : undefined,
        },
        status,
        timeline,
        channel: ch,
        points,
      });
    }
  }
  orders.reverse();

  /* ---------- challenges ---------- */
  const challenges: Challenge[] = [
    {
      id: 'ch-30',
      kind: 'streak',
      title: l('تحدي ٣٠ يوم فورمتك', 'Formetak 30-Day Challenge'),
      sub: l('٣٠ يوم التزام. سجّل يومك وطلّع في الترتيب.', '30 days of discipline. Check in daily and climb the board.'),
      desc: l(
        'كل يوم بتسجّل إنك عملت ٣ حاجات: تمرين، ٥ جم كرياتين، و٣ لتر مية. كل تسجيل = ١٠ نقاط. الالتزام هو اللي بيكسب، مش الوزن ولا الشكل.',
        'Each day you check in on 3 habits: train, 5 g creatine and 3 L of water. Every check-in = 10 points. Consistency wins, not body shape or weight.',
      ),
      rules: [
        l('تسجيل واحد في اليوم بس، ولازم يكون في نفس اليوم.', 'One check-in per day, on the same day.'),
        l('يوم الراحة بيتحسب لو مشيت ٨٠٠٠ خطوة.', 'Rest days count if you walk 8,000 steps.'),
        l('أي حد يقدر يشترك مجانًا.', 'Free for everyone.'),
        l('اسمع جسمك، ومفيش أي ضغط على نفسك فوق طاقتك.', 'Listen to your body, never train through pain.'),
      ],
      rewards: [
        { place: l('المركز الأول', '1st place'), prize: l('بوكس الدبابة', 'The Tank Box') },
        { place: l('المركز التاني', '2nd place'), prize: l('كرياتين ٥٠٠ جم', 'Creatine 500 g') },
        { place: l('المركز التالت', '3rd place'), prize: l('ساعة X10', 'X10 smartwatch') },
        { place: l('كل اللي يكمّل ٢٥ يوم', 'Everyone with 25+ days'), prize: l('كوبون خصم ١٥٪', '15% off coupon') },
      ],
      start: addDays(today, -12),
      end: addDays(today, 17),
      access: 'free',
      cover: '/images/challenges/30day.jpg',
      target: 30,
      pointsPer: 10,
      habits: [l('تمرين', 'Train'), l('٥ جم كرياتين', '5 g creatine'), l('٣ لتر مية', '3 L water')],
    },
    {
      id: 'ch-pushup',
      kind: 'reps',
      title: l('تحدي الضغط في دقيقتين', '2-Minute Push-up Challenge'),
      sub: l('أكبر عدد ضغط في دقيقتين. صوّر وابعت.', 'Most push-ups in 2 minutes. Film it, send it.'),
      desc: l(
        'صوّر نفسك وانت بتعمل ضغط لمدة دقيقتين، وابعت العدد مع الفيديو. فريق فورمتك بيراجع كل فيديو قبل ما يدخل الترتيب.',
        'Film yourself doing push-ups for 2 minutes and submit the count with the video. The Formetak team reviews every video before it hits the board.',
      ),
      rules: [
        l('الصدر ينزل لحد قبضة من الأرض، والدراع يتفرد على الآخر.', 'Chest to a fist from the floor, full lockout at the top.'),
        l('الفيديو من الجنب ومن غير قطع.', 'Side angle, one continuous take.'),
        l('تقدر تبعت أكتر من محاولة، وبيتحسب أحسن رقم.', 'Multiple attempts allowed; your best counts.'),
      ],
      rewards: [
        { place: l('المركز الأول', '1st place'), prize: l('بوكس الدبابة', 'The Tank Box') },
        { place: l('المركز التاني', '2nd place'), prize: l('بري وورك أوت فولت', 'VOLT Pre-Workout') },
        { place: l('المركز التالت', '3rd place'), prize: l('شيكر + ستراب', 'Shaker + straps') },
      ],
      start: addDays(today, -5),
      end: addDays(today, 9),
      access: 'free',
      cover: '/images/challenges/pushup.jpg',
      unit: l('عدة', 'reps'),
      pointsPer: 50,
    },
    {
      id: 'ch-iphone',
      kind: 'draw',
      title: l('سحب الآيفون ١٦', 'The iPhone 16 Draw'),
      sub: l('كل أوردر = فرصة. أوردر فوق ٢٠٠٠ = فرصتين.', 'Every order = 1 entry. Orders over 2,000 = 2 entries.'),
      desc: l(
        'لعملاء فورمتك بس. كل أوردر بيتسلّم بيدخّلك السحب تلقائي. السحب لايف على تيك توك في آخر يوم.',
        'For Formetak customers only. Every delivered order enters you automatically. Live draw on TikTok on the last day.',
      ),
      rules: [
        l('الاشتراك تلقائي مع أول أوردر.', 'You’re entered automatically with your first order.'),
        l('الأوردرات الملغية مش بتتحسب.', 'Cancelled orders don’t count.'),
        l('السحب عشوائي ١٠٠٪ ولايف.', '100% random, drawn live.'),
      ],
      rewards: [{ place: l('الفائز', 'Winner'), prize: l('آيفون ١٦', 'iPhone 16') }],
      start: addDays(today, -20),
      end: addDays(today, 10),
      access: 'customers',
      cover: '/images/challenges/draw.jpg',
      unit: l('فرصة', 'entries'),
      pointsPer: 0,
    },
    {
      id: 'ch-squad',
      kind: 'team',
      title: l('تحدي الجيمات', 'Gym vs Gym'),
      sub: l('جيمك ضد باقي الجيمات. كل تسجيل بيحسب لفريقك.', 'Your gym against the rest. Every check-in counts for your team.'),
      desc: l(
        'اختار جيمك وسجّل تمرينك كل يوم. الجيم اللي يجمع أكبر عدد تسجيلات في أسبوعين يكسب.',
        'Pick your gym and log each workout. The gym with the most check-ins in two weeks wins.',
      ),
      rules: [l('تسجيل واحد في اليوم لكل لاعب.', 'One check-in per player per day.'), l('تقدر تختار جيم واحد بس.', 'One gym per player.')],
      rewards: [{ place: l('الجيم الفائز', 'Winning gym'), prize: l('خصم ٢٠٪ لكل أعضاءه + صورة الفريق على الصفحة', '20% off for every member + team feature') }],
      start: addDays(today, 6),
      end: addDays(today, 20),
      access: 'free',
      cover: '/images/challenges/squad.jpg',
      pointsPer: 10,
      teams: GYMS.map((g, i) => l(g, ['Champions Gym', 'Iron Zone', 'Power House', 'Titan Fitness'][i])),
    },
    {
      id: 'ch-plank',
      kind: 'reps',
      title: l('تحدي البلانك', 'Plank Challenge'),
      sub: l('أطول بلانك. خلص وعندنا الفائزين.', 'Longest plank. Finished, winners below.'),
      desc: l('مين يقدر يمسك بلانك أطول وقت؟ التحدي خلص وده الترتيب النهائي.', 'Who could hold a plank the longest? It’s over; here’s the final board.'),
      rules: [l('الضهر مفرود والوسط ثابت.', 'Flat back, hips steady.')],
      rewards: [
        { place: l('المركز الأول', '1st place'), prize: l('بوكس الأخ الصالح', 'The Good Brother Box') },
        { place: l('المركز التاني', '2nd place'), prize: l('واي بلند ٢ باوند', 'Whey Blend 2 lb') },
        { place: l('المركز التالت', '3rd place'), prize: l('حزام ظهر', 'Lifting belt') },
      ],
      start: addDays(today, -40),
      end: addDays(today, -26),
      access: 'free',
      cover: '/images/challenges/plank.jpg',
      unit: l('ثانية', 'sec'),
      pointsPer: 50,
    },
  ];

  /* ---------- participations ---------- */
  const parts: Participation[] = [];
  const subs: Submission[] = [];
  const shuffled = (n: number) => [...members].sort(() => r() - 0.5).slice(0, n);
  const addPts = (m: Member, p: number) => {
    m.points += p;
    m.lifetime += p;
  };

  // 30-day streak: 12 days in so far
  shuffled(54).forEach((m, i) => {
    const days = Math.max(1, Math.min(12, Math.round(12 - r() * 9 - (i > 40 ? 3 : 0))));
    const checkins: string[] = [];
    let d = 0;
    while (checkins.length < days && d < 13) {
      if (r() > 0.12 || 12 - d <= days - checkins.length) checkins.push(addDays(today, -12 + d));
      d++;
    }
    const pts = checkins.length * 10;
    addPts(m, pts);
    parts.push({ id: `p30-${m.id}`, cid: 'ch-30', mid: m.id, joinedAt: addDays(today, -12 + Math.floor(r() * 2)), checkins, best: checkins.length, entries: 0, points: pts });
  });

  // push-ups: approved submissions + a few waiting for review
  shuffled(36).forEach((m, i) => {
    const best = Math.round(38 + r() * 72);
    const at = stamp(addDays(today, -Math.floor(r() * 5)), hours(r), Math.floor(r() * 60));
    const pending = i < 6;
    if (!pending) addPts(m, 50);
    subs.push({ id: `s-pu-${m.id}`, cid: 'ch-pushup', mid: m.id, value: pending ? Math.round(70 + r() * 45) : best, at, status: pending ? 'pending' : 'approved', media: 'video', note: pending ? pick(r, ['أول محاولة 💪', 'كنت هقدر أكتر 😅', 'فورم نضيف إن شاء الله', 'من جيم الأبطال']) : undefined });
    parts.push({ id: `ppu-${m.id}`, cid: 'ch-pushup', mid: m.id, joinedAt: at.slice(0, 10), checkins: [], best: pending ? 0 : best, entries: 0, points: pending ? 0 : 50 });
  });

  // plank (ended)
  const plankers = shuffled(28).map((m) => ({ m, best: Math.round(60 + r() * 230) })).sort((a, b) => b.best - a.best);
  plankers.forEach(({ m, best }) => {
    addPts(m, 50);
    parts.push({ id: `ppl-${m.id}`, cid: 'ch-plank', mid: m.id, joinedAt: addDays(today, -39), checkins: [], best, entries: 0, points: 50 });
    subs.push({ id: `s-pl-${m.id}`, cid: 'ch-plank', mid: m.id, value: best, at: stamp(addDays(today, -30), hours(r), 10), status: 'approved', media: 'video' });
  });
  challenges[4].winners = plankers.slice(0, 3).map((p) => p.m.id);

  // squad: pre-registered teams
  shuffled(22).forEach((m) => {
    const team = m.gym ? GYMS.indexOf(m.gym) : Math.floor(r() * 4);
    parts.push({ id: `psq-${m.id}`, cid: 'ch-squad', mid: m.id, joinedAt: addDays(today, -Math.floor(r() * 4)), checkins: [], best: 0, entries: 0, team, points: 0 });
  });

  // iPhone draw: entries from orders in range
  const drawStart = challenges[2].start;
  const entries = new Map<string, number>();
  orders.forEach((o) => {
    if (o.status === 'cancelled' || o.createdAt.slice(0, 10) < drawStart) return;
    entries.set(o.mid, (entries.get(o.mid) ?? 0) + (o.total >= 2000 ? 2 : 1));
  });
  entries.forEach((n, mid) => parts.push({ id: `pdr-${mid}`, cid: 'ch-iphone', mid, joinedAt: drawStart, checkins: [], best: 0, entries: n, points: 0 }));

  /* ---------- community posts ---------- */
  const mm = (i: number) => members[i % members.length];
  const posts: Post[] = [
    { id: 'post-1', mid: 'brand', kind: 'brand', text: l('🔥 تحدي الضغط بدأ! صوّر دقيقتين ضغط وابعت. المركز الأول ياخد بوكس الدبابة.', '🔥 The push-up challenge is live! Film 2 minutes of push-ups. First place takes the Tank Box.'), img: '/images/community/pushup-post.jpg', at: stamp(addDays(today, -5), 18, 0), likes: 342, cid: 'ch-pushup', pinned: true },
    { id: 'post-2', mid: mm(3).id, kind: 'progress', text: l('اليوم ١٢ في تحدي الـ٣٠ يوم ✅ عمري ما كنت ملتزم كده. الترتيب بيخليك عايز تكمل.', 'Day 12 of the 30-day challenge ✅ Never been this consistent. The leaderboard keeps you going.'), at: stamp(today, 8, 12), likes: 58, cid: 'ch-30' },
    { id: 'post-3', mid: plankers[0].m.id, kind: 'win', text: l(`كسبت تحدي البلانك بـ ${plankers[0].best} ثانية 🏆 بوكس الأخ الصالح وصل، شكرًا فورمتك!`, `Won the plank challenge with ${plankers[0].best} seconds 🏆 The Good Brother Box arrived, thanks Formetak!`), img: '/images/community/win.jpg', at: stamp(addDays(today, -24), 20, 30), likes: 211, cid: 'ch-plank' },
    { id: 'post-4', mid: mm(9).id, kind: 'review', text: l('الكرياتين الميكرونايزد بيدوب في ثانية ومن غير أي طعم. تاني علبة ليا.', 'The micronized creatine dissolves in a second, zero taste. My second tub.'), at: stamp(addDays(today, -1), 21, 5), likes: 34, pid: 'creatine-mono' },
    { id: 'post-5', mid: 'brand', kind: 'brand', text: l('📦 بوكس الدبابة رجع تاني! بروتين + كرياتين + شيكر + ستراب، وشحن مجاني لكل المحافظات.', '📦 The Tank Box is back! Protein + creatine + shaker + straps, free delivery nationwide.'), img: '/images/community/box.jpg', at: stamp(addDays(today, -2), 19, 0), likes: 486, pid: 'box-tank' },
    { id: 'post-6', mid: mm(14).id, kind: 'checkin', text: l('تمرين رجل النهارده كان صعب جدًا بس سجلت ✅ مين معايا في تحدي الجيمات؟', 'Leg day was brutal but logged ✅ Who’s with me for Gym vs Gym?'), at: stamp(addDays(today, -1), 7, 40), likes: 27 },
    { id: 'post-7', mid: mm(21).id, kind: 'progress', text: l('أول مرة أوصل ٨٠ ضغط في دقيقتين! بعت الفيديو ومستني المراجعة 🤞', 'First time hitting 80 push-ups in 2 minutes! Sent the video, waiting for review 🤞'), at: stamp(today, 10, 3), likes: 19, cid: 'ch-pushup' },
    { id: 'post-8', mid: 'brand', kind: 'brand', text: l('📱 سحب الآيفون ١٦ قرب! كل أوردر فرصة، والأوردر فوق ٢٠٠٠ ج.م فرصتين. السحب لايف على تيك توك.', '📱 The iPhone 16 draw is coming! Every order is an entry; orders over EGP 2,000 count twice. Live on TikTok.'), img: '/images/community/draw.jpg', at: stamp(addDays(today, -3), 17, 30), likes: 612, cid: 'ch-iphone' },
    { id: 'post-9', mid: mm(30).id, kind: 'review', text: l('البري وورك أوت طعم الفروت بانش تحفة، والطاقة نضيفة من غير رعشة.', 'Fruit punch pre-workout tastes great, clean energy with no jitters.'), at: stamp(addDays(today, -4), 22, 15), likes: 22, pid: 'preworkout-volt' },
    { id: 'post-10', mid: mm(40).id, kind: 'checkin', text: l('سجلت يوم ١٠ من البيت بتمرين الـ٢٠ دقيقة. مش لازم جيم عشان تلتزم 💚', 'Logged day 10 at home with the 20-minute workout. You don’t need a gym to stay consistent 💚'), at: stamp(addDays(today, -2), 9, 0), likes: 41, cid: 'ch-30' },
  ];
  // spread likes from members on posts / give authors some points
  posts.forEach((p) => {
    if (p.mid !== 'brand') addPts(members.find((m) => m.id === p.mid)!, 5);
  });

  /* ---------- coupons ---------- */
  const coupons: Coupon[] = [
    { code: 'WELCOME10', type: 'percent', value: 10, label: l('خصم ١٠٪ لأول أوردر', '10% off your first order'), source: 'promo', used: false, createdAt: addDays(today, -60) },
    { code: 'FREESHIP', type: 'ship', value: 0, label: l('شحن مجاني فوق ٨٠٠ ج.م', 'Free delivery over EGP 800'), source: 'promo', used: false, createdAt: addDays(today, -30), min: 800 },
    { code: 'PLANK-1ST', type: 'amount', value: 0, label: l('جايزة المركز الأول في البلانك', 'Plank 1st-place prize'), source: 'challenge', mid: plankers[0].m.id, used: true, createdAt: addDays(today, -25) },
    { code: 'PLANK-2ND', type: 'amount', value: 0, label: l('جايزة المركز التاني في البلانك', 'Plank 2nd-place prize'), source: 'challenge', mid: plankers[1].m.id, used: true, createdAt: addDays(today, -25) },
    { code: 'PLANK-3RD', type: 'amount', value: 0, label: l('جايزة المركز التالت في البلانك', 'Plank 3rd-place prize'), source: 'challenge', mid: plankers[2].m.id, used: false, createdAt: addDays(today, -25) },
    ...members.slice(0, 9).map((m, i) => ({
      code: `PTS-${(5000 + i * 137).toString(36).toUpperCase()}`,
      type: (i % 3 === 0 ? 'ship' : 'amount') as Coupon['type'],
      value: i % 3 === 0 ? 0 : 50,
      label: i % 3 === 0 ? l('شحن مجاني (نقاط)', 'Free delivery (points)') : l('خصم ٥٠ ج.م (نقاط)', 'EGP 50 off (points)'),
      source: 'reward' as const,
      mid: m.id,
      used: i % 2 === 0,
      createdAt: addDays(today, -Math.floor(2 + i * 3)),
    })),
  ];

  return {
    v: STATE_VERSION,
    seededOn: today,
    orders,
    members,
    challenges,
    parts,
    subs,
    posts,
    coupons,
    stock: { ...DEFAULT_STOCK },
    prices: {},
    hiddenProducts: [],
    hiddenContent: [],
    meId: null,
    liked: [],
    seenOrders: orders.slice(3).map((o) => o.id),
    usedTubCodes: [],
    nextOrderNo: no,
  };
}
