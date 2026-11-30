/* FORMETAK Coach: offline brain (no network). Intent detection over Egyptian Arabic + English,
   guided flows (stack recommender, training plan, nutrition plan), store FAQ, order lookup. */
import { BRAND } from '@/config/brand';
import { PRODUCTS, isKit, productById, type Goal } from '@/data/catalog';
import { ORDER_STATUS, PAY_STATUS } from '@/lib/labels';
import type { BrainContext, BrainReply, Card, Flow, Lang, NutritionPlan, TrainingPlan } from './types';

/* ---------- text helpers ---------- */
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
export function norm(s: string) {
  return s
    .toLowerCase()
    .replace(/[ً-ٰٟـ]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)))
    .replace(/[؟?!.,،]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
const has = (t: string, words: string[]) => words.some((w) => t.includes(norm(w)));
const T = (lang: Lang, ar: string, en: string) => (lang === 'ar' ? ar : en);
const money = (lang: Lang, v: number) => (lang === 'ar' ? `${v.toLocaleString('en-US')} ج.م` : `EGP ${v.toLocaleString('en-US')}`);
const price = (id: string) => productById(id)?.sizes[0].price ?? 0;
const pname = (lang: Lang, id: string) => productById(id)?.name[lang] ?? id;

/* ---------- vocab ---------- */
const W = {
  greet: ['اهلا', 'السلام', 'سلام عليكم', 'هاي', 'هلو', 'صباح', 'مساء', 'ازيك', 'hello', 'hi ', 'hey', 'good morning', 'good evening'],
  thanks: ['شكرا', 'تسلم', 'متشكر', 'ميرسي', 'حبيبي', 'thanks', 'thank you', 'thx'],
  recommend: ['رشح', 'ترشيح', 'اختار', 'انسب', 'محتاج ايه', 'اخد ايه', 'اجيب ايه', 'ستاك', 'ابدا ب', 'recommend', 'stack', 'what should i', 'suggest', 'best for', 'which product'],
  training: ['تمرين', 'تمارين', 'جدول', 'برنامج', 'سبليت', 'خطه تمرين', 'اتمرن', 'workout', 'training', 'split', 'routine', 'program', 'exercise'],
  nutrition: ['اكل', 'دايت', 'نظام غذائي', 'سعرات', 'وجبات', 'وجبه', 'خطه اكل', 'تغذيه', 'diet', 'meal', 'nutrition', 'calories', 'macros', 'eat'],
  human: ['واتساب', 'واتس', 'كلم حد', 'خدمه العملاء', 'موظف', 'اكلم حد', 'human', 'agent', 'whatsapp', 'call', 'support', 'customer service'],
  orderNoId: ['طلبي', 'اوردري', 'الاوردر', 'فين الطلب', 'تتبع', 'وصل فين', 'track', 'my order', 'where is my order'],
  steroids: ['ستيرويد', 'استيرويد', 'هرمون', 'ابر', 'حقن', 'تيستو', 'تستوستيرون', 'سارمز', 'trenbolone', 'tren', 'steroid', 'sarms', 'prohormone', 'testosterone', 'anavar'],
  medical: ['كلي', 'كليه', 'قلب', 'ضغط', 'سكري', 'السكر عندي', 'حامل', 'حمل', 'رضاعه', 'دوا', 'ادويه', 'kidney', 'heart', 'blood pressure', 'diabet', 'pregnan', 'breastfeed', 'medication'],
  minor: ['16 سنه', '15 سنه', '17 سنه', '14 سنه', 'عندي 16', 'عندي 15', 'عندي 17', 'تحت 18', 'under 18', "i'm 16", 'im 16', "i'm 15", 'im 15', 'teen'],
  shipping: ['شحن', 'توصيل', 'يوصل', 'مصاريف الشحن', 'delivery', 'shipping', 'deliver', 'arrive'],
  payment: ['دفع', 'ادفع', 'فيزا', 'كارت', 'كاش', 'انستاباي', 'انستا باي', 'فودافون', 'فوري', 'تقسيط', 'payment', 'pay', 'card', 'cash', 'instapay', 'vodafone', 'fawry', 'installment'],
  returns: ['استرجاع', 'ارجع', 'استبدال', 'رجوع', 'return', 'refund', 'exchange'],
  original: ['اصلي', 'مضروب', 'تقليد', 'مغشوش', 'كود التحقق', 'original', 'fake', 'authentic', 'genuine', 'verify'],
  points: ['نقاط', 'نقطه', 'بوينت', 'مكافا', 'كوبون', 'كود خصم', 'خصم', 'برونز', 'سيلفر', 'جولد', 'points', 'rewards', 'coupon', 'discount', 'promo', 'tier'],
  challenge: ['تحدي', 'تحديات', 'مسابقه', 'ليدربورد', 'ترتيب', 'challenge', 'leaderboard', 'compet'],
  draw: ['ايفون', 'سحب', 'جايزه', 'iphone', 'draw', 'giveaway', 'raffle'],
  creatine: ['كرياتين', 'كرياتن', 'كيرياتين', 'creatine', 'creatin'],
  protein: ['بروتين', 'بروتن', 'واي', 'whey', 'protein', 'isolate', 'ايزوليت'],
  pre: ['بري', 'pre workout', 'preworkout', 'pre-workout', 'كافيين', 'caffeine', 'فولت', 'volt'],
  gainer: ['جينر', 'ماس', 'gainer', 'mass'],
  howUse: ['استخدم', 'استخدامه', 'بيستخدم', 'اخده ازاي', 'اخده امتي', 'جرعه', 'how to use', 'how do i use', 'dose', 'how much'],
  thisProduct: ['ده', 'دي', 'المنتج ده', 'this', 'it'],
  safety: ['امان', 'امن', 'خطر', 'مضر', 'ضرر', 'اعراض', 'safe', 'side effect', 'harm', 'dangerous'],
  loading: ['تحميل', 'loading', 'load'],
  timing: ['امتي', 'قبل', 'بعد', 'وقت', 'when', 'before', 'after', 'timing'],
  size: ['مقاس', 'مقاسي', 'المقاس', 'مقاسات', 'size', 'sizing', 'what fits', 'fit me'],
};

const GOAL_WORDS: Record<Goal, string[]> = {
  muscle: ['عضل', 'تضخيم', 'اتخن', 'تخين', 'زياده وزن', 'ازود وزني', 'بلك', 'bulk', 'muscle', 'gain', 'mass'],
  cut: ['تنشيف', 'حرق', 'دهون', 'اخس', 'كرش', 'وزني ينزل', 'cut', 'fat', 'lose weight', 'shred', 'lean'],
  strength: ['قوه', 'اقوي', 'ارفع اتقل', 'strength', 'stronger', 'power'],
  energy: ['طاقه', 'تركيز', 'نشاط', 'خمول', 'energy', 'focus', 'tired'],
  recovery: ['استشفاء', 'وجع', 'ريكفري', 'recovery', 'sore'],
  health: ['صحه', 'مناعه', 'فيتامين', 'health', 'immun', 'vitamin'],
};
function detectGoal(t: string): Goal | undefined {
  for (const g of ['cut', 'muscle', 'strength', 'energy', 'recovery', 'health'] as Goal[]) if (has(t, GOAL_WORDS[g])) return g;
  return undefined;
}

const PRODUCT_WORDS: [string[], string[]][] = [
  // FORMETAK Wear + gym gear (before the boxes: "tank top" must not hit the TANK box)
  [['حمالات', 'سترينجر', 'stringer', 'tank top', 'singlet'], ['tank-stringer']],
  [['كومبريشن', 'ضاغط', 'compression'], ['tee-compression']],
  [['هودي', 'سويت شيرت', 'hoodie', 'sweatshirt'], ['hoodie']],
  [['تيشيرت', 'تي شيرت', 'تيشرت', 'تشيرت', 'tshirt', 't-shirt', 't shirt', ' tee', 'tee '], ['tee-pump', 'tee-compression']],
  [['شورت', 'shorts', 'short '], ['shorts-train']],
  [['جوجر', 'ترينج', 'بنطلون', 'jogger', 'sweatpants', 'track pants'], ['joggers']],
  [['ليجن', 'ليقن', 'legging', 'tights'], ['leggings']],
  [['جوانتي', 'جوانتيه', 'جلفز', 'قفاز', 'glove'], ['gloves']],
  [['رباط معصم', 'معصم', 'wrist wrap', 'wraps'], ['wraps']],
  [['ركبه', 'نى سليف', 'knee'], ['knee-sleeves']],
  [['استك', 'اساتك', 'باند', 'resistance band', 'bands'], ['bands']],
  [['حبل', 'jump rope', 'skipping', 'rope'], ['jump-rope']],
  [['شنطه', 'حقيبه', 'gym bag', 'duffel', ' bag'], ['gym-bag']],
  [['زجازه', 'ازازه', 'قزازه', 'زمزميه', 'water bottle', 'bottle'], ['bottle']],
  [['ملابس', 'لبس', 'هدوم', 'clothes', 'clothing', 'apparel', 'activewear', 'gym wear', 'outfit'], ['tee-pump', 'hoodie', 'joggers', 'shorts-train']],
  [['مستلزمات', 'عده الجيم', 'اكسسوارات', 'gym gear', 'accessories', 'equipment'], ['gloves', 'knee-sleeves', 'wraps', 'straps']],
  [['بوكس الدبابه', 'الدبابه', 'tank box', 'tank'], ['box-tank']],
  [['الاخ الصالح', 'brother'], ['box-brother']],
  [['بوكس البدايه', 'starter'], ['box-starter']],
  [['بوكس التنشيف', 'shred'], ['box-shred']],
  [['بوكس', 'بوكسات', 'box'], ['box-tank', 'box-brother', 'box-starter']],
  [['hcl', 'كبسول'], ['creatine-hcl']],
  [W.creatine, ['creatine-mono', 'creatine-hcl']],
  [W.gainer, ['mass-gainer']],
  [['ايزوليت', 'isolate'], ['whey-isolate']],
  [W.protein, ['whey-isolate', 'whey-blend']],
  [['بري', 'pre workout', 'preworkout', 'pre-workout', 'فولت'], ['preworkout-volt']],
  [['bcaa', 'امينو', 'احماض', 'amino'], ['bcaa']],
  [['كارنتين', 'كارنيتين', 'carnitine'], ['l-carnitine']],
  [['اوميجا', 'اوميغا', 'زيت سمك', 'omega', 'fish oil'], ['omega3']],
  [['ملتي', 'فيتامين', 'multi', 'vitamin'], ['multivitamin']],
  [['شيكر', 'shaker'], ['shaker']],
  [['ستراب', 'strap'], ['straps']],
  [['حزام', 'belt'], ['belt']],
  [['ساعه', 'سمارت', 'watch'], ['smartwatch']],
];
function findProducts(t: string): string[] {
  for (const [words, ids] of PRODUCT_WORDS) if (has(t, words)) return ids;
  return [];
}

/* ---------- quick actions & chips ---------- */
export const QUICK_ACTIONS = (lang: Lang) => [
  { label: T(lang, 'رشحلي ستاك لهدفي', 'Recommend a stack'), prompt: T(lang, 'رشحلي منتجات تناسب هدفي', 'Recommend products for my goal'), icon: 'stack' as const },
  { label: T(lang, 'اعملي جدول تمرين', 'Build my workout plan'), prompt: T(lang, 'اعملي جدول تمرين', 'Make me a workout plan'), icon: 'training' as const },
  { label: T(lang, 'خطة أكل وسعرات', 'Nutrition & calories'), prompt: T(lang, 'اعملي نظام أكل', 'Make me a nutrition plan'), icon: 'nutrition' as const },
  { label: T(lang, 'الكرياتين آمن؟', 'Is creatine safe?'), prompt: T(lang, 'الكرياتين آمن وأخده إزاي؟', 'Is creatine safe and how do I take it?'), icon: 'creatine' as const },
  { label: T(lang, 'طلبي وصل فين؟', 'Where’s my order?'), prompt: T(lang, 'طلبي وصل فين؟', 'Where is my order?'), icon: 'order' as const },
  { label: T(lang, 'التحديات وسحب الآيفون', 'Challenges & iPhone draw'), prompt: T(lang, 'إيه التحديات اللي شغالة وسحب الآيفون؟', 'What challenges are live and how does the iPhone draw work?'), icon: 'trophy' as const },
];
const MENU = (lang: Lang) => [T(lang, 'رشحلي ستاك', 'Recommend a stack'), T(lang, 'جدول تمرين', 'Workout plan'), T(lang, 'نظام أكل', 'Nutrition plan'), T(lang, 'مقاسي في اللبس', 'My clothing size'), T(lang, 'كلم الفريق', 'Talk to the team')];

export function welcome(ctx: BrainContext): BrainReply {
  const { lang } = ctx;
  const hi = ctx.meName ? T(lang, `يلا يا ${ctx.meName} ⚡`, `Let’s go, ${ctx.meName} ⚡`) : T(lang, 'يلا يا بطل ⚡', 'Let’s go, champ ⚡');
  return {
    text: T(
      lang,
      `${hi}\nأنا كوتش فورمتك، مدربك الشخصي هنا. أرشحلك الستاك المظبوط لهدفك، أعملك جدول تمرين ونظام أكل، أساعدك تختار مقاسك في لبس فورمتك، وأتابعلك طلبك لحد باب البيت.\nقولي هدفك ونبدأ… مع فورمتك كله كسبان 💪`,
      `${hi}\nI’m the FORMETAK Coach, your personal trainer here. I’ll find the right stack for your goal, build your workout and nutrition plan, pick your size in FORMETAK Wear, and track your order to your door.\nTell me your goal and let’s get to work. With FORMETAK, everybody wins 💪`,
    ),
    flow: null,
  };
}

/* ---------- stack recommender ---------- */
const GOAL_CHIPS = (lang: Lang): [Goal, string][] => [
  ['muscle', T(lang, 'بناء عضل', 'Build muscle')],
  ['cut', T(lang, 'تنشيف', 'Cutting')],
  ['strength', T(lang, 'قوة', 'Strength')],
  ['energy', T(lang, 'طاقة وتركيز', 'Energy & focus')],
  ['health', T(lang, 'صحة عامة', 'General health')],
];
const LEVEL_CHIPS = (lang: Lang): ['beginner' | 'regular' | 'advanced', string][] => [
  ['beginner', T(lang, 'لسه مبتدئ', 'Beginner')],
  ['regular', T(lang, 'بتمرن بانتظام', 'Train regularly')],
  ['advanced', T(lang, 'متقدم', 'Advanced')],
];
const BUDGET_CHIPS = (lang: Lang): [number, string][] => [
  [1500, T(lang, 'أقل من 1500', 'Under 1,500')],
  [3000, T(lang, '1500 لـ 3000', '1,500–3,000')],
  [Infinity, T(lang, 'مفيش حد', 'No limit')],
];

const STACKS: Record<Goal, { beginner: string[]; regular: string[]; advanced: string[]; box?: string }> = {
  muscle: { beginner: ['creatine-mono', 'whey-blend', 'shaker'], regular: ['whey-isolate', 'creatine-mono', 'shaker'], advanced: ['whey-isolate', 'creatine-mono', 'preworkout-volt', 'mass-gainer'], box: 'box-tank' },
  cut: { beginner: ['whey-isolate', 'multivitamin', 'jump-rope'], regular: ['whey-isolate', 'l-carnitine', 'jump-rope'], advanced: ['whey-isolate', 'preworkout-volt', 'l-carnitine', 'bcaa'], box: 'box-shred' },
  strength: { beginner: ['creatine-mono', 'straps', 'gloves'], regular: ['creatine-mono', 'preworkout-volt', 'straps', 'wraps'], advanced: ['creatine-mono', 'preworkout-volt', 'belt', 'knee-sleeves'], box: 'box-tank' },
  energy: { beginner: ['bcaa', 'multivitamin', 'shaker'], regular: ['preworkout-volt', 'bcaa', 'creatine-mono'], advanced: ['preworkout-volt', 'creatine-mono', 'bcaa'], box: 'box-shred' },
  recovery: { beginner: ['bcaa', 'omega3', 'whey-blend'], regular: ['bcaa', 'whey-isolate', 'omega3'], advanced: ['whey-isolate', 'bcaa', 'omega3', 'multivitamin'] },
  health: { beginner: ['multivitamin', 'omega3', 'bottle'], regular: ['multivitamin', 'omega3', 'whey-blend'], advanced: ['multivitamin', 'omega3', 'whey-isolate'] },
};

const REASON: Record<string, [string, string]> = {
  'creatine-mono': ['أكتر مكمل مدروس للقوة والتكرارات، 5 جم في اليوم', 'the most researched supplement for strength and reps, 5 g a day'],
  'creatine-hcl': ['كرياتين كبسولات من غير انتفاخ', 'creatine in capsules, no bloating'],
  'whey-isolate': ['27 جم بروتين نضيف، دهون وسكر شبه صفر', '27 g clean protein, near-zero fat and sugar'],
  'whey-blend': ['أوفر جرام بروتين، مناسب للاستخدام اليومي', 'best value per gram of protein for everyday use'],
  'mass-gainer': ['سعرات عالية لو جسمك رفيع وصعب يزيد', 'high calories if you struggle to gain'],
  'preworkout-volt': ['طاقة وتركيز للتمرين، ابدأ بنص سكوب', 'energy and focus for training, start with half a scoop'],
  bcaa: ['ترطيب واستشفاء خلال التمرين', 'hydration and recovery during training'],
  'l-carnitine': ['رفيق الكارديو في فترة التنشيف', 'a cardio companion while cutting'],
  omega3: ['للمفاصل والقلب', 'for joints and heart'],
  multivitamin: ['يسد أي نقص فيتامينات مع الدايت', 'covers vitamin gaps while dieting'],
  shaker: ['عشان تخلط بسهولة في الجيم', 'to mix on the go'],
  straps: ['قبضة أقوى في السحب والديدليفت', 'a stronger grip on pulls and deadlifts'],
  belt: ['ثبات للظهر في الأوزان التقيلة', 'core support on heavy lifts'],
  smartwatch: ['تتابع بيها نبضك وتمرينك', 'track heart rate and workouts'],
  gloves: ['قبضة أحسن ومن غير كالو', 'better grip, no calluses'],
  wraps: ['ثبات للمعصم في البنش والضغط', 'wrist support on bench and presses'],
  'knee-sleeves': ['دفا وثبات للركبة في السكوات التقيل', 'warm, supported knees on heavy squats'],
  bands: ['وارم أب وتمرين في البيت', 'warm-ups and home training'],
  'jump-rope': ['أسرع كارديو بيحرق في أي مكان', 'the fastest fat-burning cardio, anywhere'],
  bottle: ['تشرب مياتك على مدار اليوم', 'hit your water target all day'],
  'gym-bag': ['مكان للجزمة ومكان للمكملات', 'room for shoes and supplements'],
};

function buildStack(goal: Goal, level: 'beginner' | 'regular' | 'advanced', budget: number) {
  const pool = STACKS[goal][level];
  const picked: string[] = [];
  let total = 0;
  for (const id of pool) {
    const p = price(id);
    if (total + p <= budget) {
      picked.push(id);
      total += p;
    }
  }
  if (!picked.length) picked.push([...pool].sort((a, b) => price(a) - price(b))[0]);
  return picked;
}

function stackStep(input: string, flow: Extract<Flow, { kind: 'stack' }>, lang: Lang): BrainReply {
  const t = norm(input);
  if (flow.step === 'goal') {
    const g = GOAL_CHIPS(lang).find(([, l]) => t.includes(norm(l)))?.[0] ?? detectGoal(t);
    if (!g) return { text: T(lang, 'هدفك إيه بالظبط؟ اختار واحد:', 'What’s your main goal? Pick one:'), chips: GOAL_CHIPS(lang).map(([, l]) => l), flow };
    return { text: T(lang, 'تمام 👌 وإنت مستواك إيه في التمرين؟', 'Got it 👌 What’s your training level?'), chips: LEVEL_CHIPS(lang).map(([, l]) => l), flow: { kind: 'stack', step: 'level', goal: g } };
  }
  if (flow.step === 'level') {
    const lv = LEVEL_CHIPS(lang).find(([, l]) => t.includes(norm(l)))?.[0] ?? (has(t, ['مبتدي', 'لسه', 'begin', 'new']) ? 'beginner' : has(t, ['متقدم', 'advanced', 'pro']) ? 'advanced' : has(t, ['منتظم', 'بانتظام', 'regular', 'سنه', 'year']) ? 'regular' : undefined);
    if (!lv) return { text: T(lang, 'مستواك إيه؟', 'What’s your level?'), chips: LEVEL_CHIPS(lang).map(([, l]) => l), flow };
    return { text: T(lang, 'آخر سؤال: ميزانيتك قد إيه تقريبًا؟', 'Last one: roughly what’s your budget?'), chips: BUDGET_CHIPS(lang).map(([, l]) => l), flow: { ...flow, step: 'budget', level: lv } };
  }
  // budget → recommendation
  const num = parseInt(t.replace(/[^0-9]/g, ''), 10);
  const chip = BUDGET_CHIPS(lang).find(([, l]) => t.includes(norm(l)))?.[0];
  const budget = chip ?? (Number.isFinite(num) && num > 200 ? num : has(t, ['مفيش', 'no limit', 'any']) ? Infinity : undefined);
  if (budget === undefined) return { text: T(lang, 'اختار الميزانية التقريبية:', 'Pick a rough budget:'), chips: BUDGET_CHIPS(lang).map(([, l]) => l), flow };
  const goal = flow.goal ?? 'muscle';
  const level = flow.level ?? 'regular';
  const ids = buildStack(goal, level, budget);
  const total = ids.reduce((s, id) => s + price(id), 0);
  const box = STACKS[goal].box;
  const lines = ids.map((id) => `• ${pname(lang, id)}: ${REASON[id]?.[lang === 'ar' ? 0 : 1] ?? ''}`).join('\n');
  const goalName = GOAL_CHIPS(lang).find(([g]) => g === goal)?.[1] ?? '';
  const cards: Card[] = [{ type: 'products', ids, stack: true, title: T(lang, `ستاك ${goalName} · ${money(lang, total)}`, `${goalName} stack · ${money(lang, total)}`) }];
  let extra = '';
  if (box && price(box) <= budget && !ids.includes(box)) {
    cards.push({ type: 'products', ids: [box], title: T(lang, 'أو وفّر بالبوكس', 'Or save with the box') });
    extra = T(lang, `\nولو عايز توفّر، ${pname(lang, box)} فيه الأساسيات بسعر أقل وشحنه مجاني.`, `\nTo save, the ${pname(lang, box)} bundles the basics for less with free delivery.`);
  }
  const beginnerNote = level === 'beginner' && goal !== 'health' ? T(lang, '\nوكبداية: الأكل والنوم أهم من أي مكمل 💪', '\nAs a beginner, food and sleep matter more than any supplement 💪') : '';
  return {
    text: T(lang, `ده الستاك اللي أرشحهولك:\n${lines}${extra}${beginnerNote}`, `Here’s the stack I’d recommend:\n${lines}${extra}${beginnerNote}`),
    cards,
    chips: [T(lang, 'اعملي جدول تمرين', 'Workout plan'), T(lang, 'نظام أكل', 'Nutrition plan'), T(lang, 'ستاك تاني', 'Another stack')],
    flow: null,
  };
}

/* ---------- training plans ---------- */
type Ex = [string, string, string]; // ar, en, sets
const E = {
  bench: ['بنش بريس', 'Bench press', '4×8'],
  incline: ['انكلاين دمبل بريس', 'Incline dumbbell press', '3×10'],
  ohp: ['شولدر بريس', 'Overhead press', '3×10'],
  lateral: ['رفرفة جانبي', 'Lateral raise', '3×12'],
  triceps: ['ترايسبس بوش داون', 'Triceps pushdown', '3×12'],
  lat: ['لات بول داون', 'Lat pulldown', '4×10'],
  row: ['باربل رو', 'Barbell row', '4×8'],
  cable: ['سيتد رو', 'Seated cable row', '3×10'],
  face: ['فيس بول', 'Face pull', '3×15'],
  curl: ['بايسبس كيرل', 'Biceps curl', '3×12'],
  squat: ['سكوات', 'Back squat', '4×8'],
  rdl: ['رومانيان ديدليفت', 'Romanian deadlift', '3×10'],
  press: ['ليج بريس', 'Leg press', '3×12'],
  lcurl: ['ليج كيرل', 'Leg curl', '3×12'],
  calf: ['سمانة', 'Calf raise', '4×15'],
  dead: ['ديدليفت', 'Deadlift', '3×5'],
  lunge: ['لانجز', 'Walking lunges', '3×10'],
  plank: ['بلانك', 'Plank', '3×45s'],
  dips: ['ديبس', 'Dips', '3×10'],
  crunch: ['كرانش', 'Crunches', '3×15'],
  pushup: ['ضغط', 'Push-ups', '4×max'],
  declinePush: ['ضغط ورجلك على كرسي', 'Feet-elevated push-ups', '3×10'],
  pike: ['بايك بوش أب', 'Pike push-ups', '3×8'],
  chairDips: ['ديبس على كرسي', 'Chair dips', '3×12'],
  bagRow: ['رو بشنطة تقيلة', 'Backpack row', '4×12'],
  superman: ['سوبرمان', 'Superman hold', '3×15'],
  bottleCurl: ['بايسبس بزجازة مية', 'Water-bottle curl', '3×15'],
  bwSquat: ['سكوات وزن جسم', 'Bodyweight squat', '4×20'],
  split: ['بلغاري سبليت سكوات', 'Bulgarian split squat', '3×12'],
  bridge: ['جلوت بريدج', 'Glute bridge', '3×15'],
} satisfies Record<string, Ex>;

const GYM: Record<string, Ex[]> = {
  push: [E.bench, E.incline, E.ohp, E.lateral, E.triceps],
  pull: [E.lat, E.row, E.cable, E.face, E.curl],
  legs: [E.squat, E.rdl, E.press, E.lcurl, E.calf],
  upper: [E.bench, E.row, E.ohp, E.lat, E.curl, E.triceps],
  lower: [E.squat, E.dead, E.lunge, E.lcurl, E.plank],
  fullA: [E.squat, E.bench, E.row, E.ohp, E.plank],
  fullB: [E.dead, E.incline, E.lat, E.lunge, E.face],
  fullC: [E.press, E.dips, E.cable, E.lateral, E.crunch],
};
const HOME: Record<string, Ex[]> = {
  push: [E.pushup, E.declinePush, E.pike, E.chairDips, E.plank],
  pull: [E.bagRow, E.superman, E.bottleCurl, E.plank],
  legs: [E.bwSquat, E.split, E.bridge, E.lunge, E.calf],
  upper: [E.pushup, E.bagRow, E.pike, E.chairDips, E.bottleCurl],
  lower: [E.bwSquat, E.split, E.bridge, E.calf, E.plank],
  fullA: [E.bwSquat, E.pushup, E.bagRow, E.plank],
  fullB: [E.split, E.declinePush, E.superman, E.bridge],
  fullC: [E.lunge, E.pike, E.chairDips, E.crunch],
};
const FOCUS: Record<string, [string, string]> = {
  push: ['صدر وكتف وترايسبس', 'Chest, shoulders, triceps'],
  pull: ['ضهر وبايسبس', 'Back & biceps'],
  legs: ['رجل', 'Legs'],
  upper: ['الجزء العلوي', 'Upper body'],
  lower: ['الجزء السفلي', 'Lower body'],
  fullA: ['فول بادي A', 'Full body A'],
  fullB: ['فول بادي B', 'Full body B'],
  fullC: ['فول بادي C', 'Full body C'],
};
const DAYS: [string, string][] = [
  ['السبت', 'Saturday'], ['الأحد', 'Sunday'], ['الاتنين', 'Monday'], ['التلات', 'Tuesday'], ['الأربع', 'Wednesday'], ['الخميس', 'Thursday'], ['الجمعة', 'Friday'],
];
const SPLITS: Record<number, { days: number[]; parts: string[]; name: [string, string] }> = {
  3: { days: [0, 2, 4], parts: ['fullA', 'fullB', 'fullC'], name: ['فول بادي 3 أيام', '3-day full body'] },
  4: { days: [0, 1, 3, 4], parts: ['upper', 'lower', 'upper', 'lower'], name: ['أبر / لوَر 4 أيام', '4-day upper/lower'] },
  5: { days: [0, 1, 2, 4, 5], parts: ['push', 'pull', 'legs', 'upper', 'lower'], name: ['بوش بول ليجز + أبر لوَر', 'Push/pull/legs + upper/lower'] },
  6: { days: [0, 1, 2, 3, 4, 5], parts: ['push', 'pull', 'legs', 'push', 'pull', 'legs'], name: ['بوش بول ليجز مرتين', 'Push/pull/legs ×2'] },
};

function trainingPlan(lang: Lang, days: number, home: boolean): TrainingPlan {
  const sp = SPLITS[days] ?? SPLITS[4];
  const lib = home ? HOME : GYM;
  const i = lang === 'ar' ? 0 : 1;
  return {
    title: T(lang, `${sp.name[0]} · ${home ? 'في البيت' : 'في الجيم'}`, `${sp.name[1]} · ${home ? 'at home' : 'in the gym'}`),
    days: sp.parts.map((part, k) => ({
      day: DAYS[sp.days[k]][i],
      focus: FOCUS[part][i],
      items: lib[part].map((e) => `${e[i]} · ${e[2]}`),
    })),
    notes: [
      T(lang, 'سخّن 8–10 دقايق قبل التمرين', 'Warm up for 8–10 minutes first'),
      T(lang, 'زوّد الوزن أو العدات شوية كل أسبوع', 'Add a little weight or a rep or two each week'),
      T(lang, 'راحة 60–90 ثانية بين المجموعات', 'Rest 60–90 seconds between sets'),
      T(lang, 'لو حسيت بوجع (مش تعب) وقّف فورًا', 'Stop on pain (not effort) right away'),
    ],
  };
}

function trainingStep(input: string, flow: Extract<Flow, { kind: 'training' }>, lang: Lang): BrainReply {
  const t = norm(input);
  if (flow.step === 'days') {
    const n = parseInt(t.replace(/[^0-9]/g, ''), 10);
    const days = n >= 2 && n <= 7 ? Math.min(6, Math.max(3, n)) : undefined;
    if (!days) return { text: T(lang, 'هتتمرن كام يوم في الأسبوع؟', 'How many days a week can you train?'), chips: ['3', '4', '5', '6'].map((d) => T(lang, `${d} أيام`, `${d} days`)), flow };
    return { text: T(lang, 'هتتمرن فين؟', 'Where will you train?'), chips: [T(lang, 'في الجيم', 'In the gym'), T(lang, 'في البيت', 'At home')], flow: { kind: 'training', step: 'place', days } };
  }
  const home = has(t, ['بيت', 'البيت', 'home', 'house']);
  const gym = has(t, ['جيم', 'gym']);
  if (!home && !gym) return { text: T(lang, 'في الجيم ولا في البيت؟', 'Gym or home?'), chips: [T(lang, 'في الجيم', 'In the gym'), T(lang, 'في البيت', 'At home')], flow };
  const plan = trainingPlan(lang, flow.days ?? 4, home);
  return {
    text: T(lang, `جدولك جاهز 💪 افتح كل يوم تشوف التمارين. ولو عايز تلتزم أكتر، اشترك في تحدي الـ٣٠ يوم واكسب نقاط كل يوم بتسجّل فيه.`, `Your plan is ready 💪 Open each day to see the exercises. Want accountability? Join the 30-day challenge and earn points every day you check in.`),
    cards: [{ type: 'training', plan }, { type: 'challenge', id: 'ch-30' }],
    chips: [T(lang, 'نظام أكل', 'Nutrition plan'), T(lang, 'رشحلي ستاك', 'Recommend a stack')],
    flow: null,
  };
}

/* ---------- nutrition ---------- */
function nutritionPlan(lang: Lang, kg: number, goal: 'muscle' | 'cut' | 'maintain'): NutritionPlan {
  const maintain = kg * 32;
  const calories = Math.round((goal === 'muscle' ? maintain + 300 : goal === 'cut' ? maintain - 400 : maintain) / 10) * 10;
  const protein = Math.round(kg * (goal === 'maintain' ? 1.6 : 2));
  const fat = Math.round(kg * 0.8);
  const carbs = Math.max(50, Math.round((calories - protein * 4 - fat * 9) / 4));
  const big = kg >= 85;
  const meals =
    lang === 'ar'
      ? [
          { name: 'الفطار', items: `${big ? '4' : '3'} بيض + طبق فول + رغيف بلدي ${goal === 'cut' ? 'صغير' : ''}`.trim() },
          { name: 'الغدا', items: `${big ? '250' : '200'} جم فراخ مشوية + ${goal === 'cut' ? 'طبق سلطة كبير + نص كوباية رز' : 'كوبايتين رز أو مكرونة'} + خضار` },
          { name: 'سناك قبل التمرين', items: goal === 'cut' ? 'زبادي يوناني + تفاحة' : 'شوفان بالموز ولبن' },
          { name: 'بعد التمرين', items: 'سكوب واي بروتين + موزة' },
          { name: 'العشا', items: `علبة تونة أو 200 جم جبنة قريش + ${goal === 'cut' ? 'سلطة' : 'عيش وبطاطا'}` },
        ]
      : [
          { name: 'Breakfast', items: `${big ? '4' : '3'} eggs + a bowl of foul + a baladi loaf` },
          { name: 'Lunch', items: `${big ? '250' : '200'} g grilled chicken + ${goal === 'cut' ? 'big salad + ½ cup rice' : '2 cups rice or pasta'} + vegetables` },
          { name: 'Pre-workout snack', items: goal === 'cut' ? 'Greek yogurt + an apple' : 'Oats with banana and milk' },
          { name: 'Post-workout', items: 'A scoop of whey + a banana' },
          { name: 'Dinner', items: `A can of tuna or 200 g cottage cheese + ${goal === 'cut' ? 'salad' : 'bread and sweet potato'}` },
        ];
  return {
    title: T(lang, `${goal === 'muscle' ? 'بناء عضل' : goal === 'cut' ? 'تنشيف' : 'ثبات وزن'} · ${kg} كجم`, `${goal === 'muscle' ? 'Muscle gain' : goal === 'cut' ? 'Cutting' : 'Maintenance'} · ${kg} kg`),
    calories,
    protein,
    carbs,
    fat,
    water: Math.round(kg * 0.035 * 10) / 10,
    meals,
    notes: [
      T(lang, 'الأرقام تقريبية، راقب وزنك أسبوعين وعدّل', 'Numbers are estimates; track your weight for two weeks and adjust'),
      T(lang, 'إرشادات عامة ومش بديل عن دكتور أو أخصائي تغذية', 'General guidance, not a substitute for a doctor or dietitian'),
    ],
  };
}

function nutritionStep(input: string, flow: Extract<Flow, { kind: 'nutrition' }>, lang: Lang): BrainReply {
  const t = norm(input);
  if (flow.step === 'weight') {
    const n = parseInt(t.replace(/[^0-9]/g, ''), 10);
    if (!(n >= 35 && n <= 200)) return { text: T(lang, 'وزنك كام كيلو تقريبًا؟', 'Roughly how much do you weigh (kg)?'), chips: ['60', '70', '80', '90', '100'].map((x) => T(lang, `${x} كجم`, `${x} kg`)), flow };
    return { text: T(lang, 'وهدفك إيه؟', 'And your goal?'), chips: [T(lang, 'بناء عضل', 'Build muscle'), T(lang, 'تنشيف', 'Cutting'), T(lang, 'ثبات وزن', 'Maintain')], flow: { kind: 'nutrition', step: 'goal', weight: n } };
  }
  const goal = has(t, GOAL_WORDS.cut) || has(t, ['تنشيف']) ? 'cut' : has(t, GOAL_WORDS.muscle) || has(t, ['بناء']) ? 'muscle' : has(t, ['ثبات', 'maintain', 'same']) ? 'maintain' : undefined;
  if (!goal) return { text: T(lang, 'هدفك إيه؟', 'What’s your goal?'), chips: [T(lang, 'بناء عضل', 'Build muscle'), T(lang, 'تنشيف', 'Cutting'), T(lang, 'ثبات وزن', 'Maintain')], flow };
  const plan = nutritionPlan(lang, flow.weight ?? 75, goal);
  const supp = goal === 'muscle' ? (flow.weight && flow.weight < 65 ? ['mass-gainer', 'creatine-mono'] : ['whey-blend', 'creatine-mono']) : goal === 'cut' ? ['whey-isolate', 'l-carnitine'] : ['whey-blend', 'multivitamin'];
  return {
    text: T(
      lang,
      `ده نظام بسيط بأكل مصري متاح 🍽️ هدفك ${plan.protein} جم بروتين في اليوم. ولو صعب توصلها من الأكل، المكملات دي بتسهلها:`,
      `Here’s a simple plan with everyday Egyptian food 🍽️ Aim for ${plan.protein} g of protein a day. If that’s hard from food alone, these make it easier:`,
    ),
    cards: [{ type: 'nutrition', plan }, { type: 'products', ids: supp }],
    chips: [T(lang, 'جدول تمرين', 'Workout plan'), T(lang, 'رشحلي ستاك', 'Recommend a stack')],
    flow: null,
  };
}

/* ---------- FAQ answers ---------- */
function faqCreatine(t: string, lang: Lang): BrainReply {
  let text: string;
  if (has(t, W.loading)) text = T(lang, 'التحميل (20 جم لمدة 5 أيام) اختياري. بيوصلك للتشبع أسرع، لكن 5 جم يوميًا بتوصلك لنفس النتيجة بعد 3–4 أسابيع من غير لخبطة.', 'Loading (20 g for 5 days) is optional. It saturates you faster, but 5 g a day gets you to the same place in 3–4 weeks with less hassle.');
  else if (has(t, W.timing)) text = T(lang, 'التوقيت مش فارق. المهم تاخده كل يوم، حتى أيام الراحة. ممكن مع الفطار أو بعد التمرين، اللي يسهل عليك تلتزم.', 'Timing doesn’t matter much. What matters is taking it every day, rest days included: with breakfast or after training, whatever helps you stay consistent.');
  else
    text = T(
      lang,
      'الكرياتين من أكتر المكملات اللي اتعمل عليها أبحاث، وآمن للبالغين الأصحاء. الجرعة 3–5 جم في اليوم، والتحميل مش ضروري، واشرب مية كفاية. ولو عندك أي مشكلة في الكلى، استشير دكتور الأول.',
      'Creatine is one of the most researched supplements and is safe for healthy adults. Take 3–5 g a day; loading is optional; drink enough water. If you have any kidney condition, check with a doctor first.',
    );
  return { text, cards: [{ type: 'products', ids: ['creatine-mono', 'creatine-hcl'] }], chips: [T(lang, 'أحسن وقت أخده؟', 'Best time to take it?'), T(lang, 'رشحلي ستاك', 'Recommend a stack')], flow: null };
}
function faqProtein(t: string, lang: Lang): BrainReply {
  const text = has(t, W.timing)
    ? T(lang, 'الأهم إجمالي البروتين في اليوم، مش الدقيقة. سكوب بعد التمرين طريقة سهلة، وباقي احتياجك من الأكل على 3–5 وجبات.', 'Your daily total matters more than timing. A scoop after training is an easy win; get the rest from 3–5 meals.')
    : T(lang, 'استهدف 1.6–2 جم بروتين لكل كيلو من وزنك. معظم الناس محتاجة سكوب أو اتنين في اليوم مع الأكل. الأيزوليت أخف وأنضف، والبلند أوفر.', 'Aim for 1.6–2 g of protein per kg of bodyweight. Most people need one or two scoops a day on top of food. Isolate is leaner; the blend is better value.');
  return { text, cards: [{ type: 'products', ids: ['whey-isolate', 'whey-blend'] }], chips: [T(lang, 'نظام أكل', 'Nutrition plan'), T(lang, 'واي ولا جينر؟', 'Whey or gainer?')], flow: null };
}
function faqPre(lang: Lang): BrainReply {
  return {
    text: T(
      lang,
      'البري وورك أوت فيه كافيين (200 مجم في السكوب) فابدأ بنص سكوب قبل التمرين بـ20 دقيقة، وبلاش بعد العصر عشان النوم. مش مناسب لأقل من 18 سنة أو للحوامل.',
      'Pre-workout has caffeine (200 mg per scoop), so start with half a scoop 20 minutes before training and skip it late in the day so you can sleep. Not for under-18s or pregnancy.',
    ),
    cards: [{ type: 'products', ids: ['preworkout-volt'] }],
    chips: [T(lang, 'رشحلي ستاك', 'Recommend a stack')],
    flow: null,
  };
}
function faqGainer(lang: Lang): BrainReply {
  return {
    text: T(
      lang,
      'الواي بروتين تقريبًا بروتين بس، للي عايز عضل من غير سعرات زيادة. الجينر فيه سعرات عالية وكارب، للي جسمه رفيع وصعب يزيد وزنه. لو وزنك بيزيد عادي، الواي كفاية.',
      'Whey is almost pure protein, for muscle without extra calories. A gainer adds lots of calories and carbs, for hard gainers who struggle to put on weight. If you gain easily, whey is enough.',
    ),
    cards: [{ type: 'products', ids: ['whey-blend', 'mass-gainer'] }],
    flow: null,
  };
}

/* ---------- size guide (FORMETAK Wear + sized gear) ---------- */
const SIZES = ['S', 'M', 'L', 'XL', 'XXL'] as const;
function sizeFor(weight: number, height?: number) {
  let i = weight < 65 ? 0 : weight < 75 ? 1 : weight < 85 ? 2 : weight < 95 ? 3 : 4;
  if (height && height >= 186 && i < 4) i++; // tall frames need the extra length
  if (height && height <= 165 && weight < 80 && i > 0) i--;
  return SIZES[i];
}
/** height (cm) and weight (kg) from free text: "178 سم و 80 كجم", "1.78 / 80", "وزني 95" */
function readBody(raw: string) {
  let s = raw.replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)));
  let height: number | undefined;
  const m = /\b([12])[.,](\d{2})\b/.exec(s);
  if (m) {
    height = Number(m[1] + m[2]);
    s = s.replace(m[0], ' ');
  }
  const nums = (s.match(/\d{2,3}/g) ?? []).map(Number);
  const t = norm(s);
  if (!height && nums.length >= 2) height = nums.find((n) => n >= 140 && n <= 220);
  if (!height && nums.length === 1 && nums[0] >= 140 && nums[0] <= 220 && has(t, ['طول', 'سم', 'سنتي', 'cm', 'tall', 'height']) && !has(t, ['وزن', 'كيلو', 'كجم', 'kg', 'weigh'])) return { height: nums[0], weight: undefined };
  const weight = nums.find((n) => n >= 40 && n <= 180 && n !== height);
  return { height, weight };
}
function sizeIntro(pid: string | undefined, lang: Lang): BrainReply {
  if (pid === 'gloves')
    return {
      text: T(lang, 'مقاس الجوانتي بمحيط كف إيدك (تحت الصوابع): S أقل من 19 سم · M من 19 لـ 21 · L من 21 لـ 23 · XL أكبر من 23. ولو بين مقاسين خد الأكبر.', 'Glove size goes by palm circumference (below the knuckles): S under 19 cm · M 19–21 · L 21–23 · XL over 23. Between two sizes, size up.'),
      cards: [{ type: 'products', ids: ['gloves'] }],
      flow: null,
    };
  if (pid === 'knee-sleeves')
    return {
      text: T(lang, 'الركبة بمحيطها وإنت واقف ورجلك مفرودة: S من 30 لـ 33 سم · M من 33 لـ 36 · L من 36 لـ 39 · XL من 39 لـ 42. لازم تبقى ضيقة شوية عشان تديك ثبات.', 'Knee sleeves go by knee circumference, standing with the leg straight: S 30–33 cm · M 33–36 · L 36–39 · XL 39–42. They should feel snug to give support.'),
      cards: [{ type: 'products', ids: ['knee-sleeves'] }],
      flow: null,
    };
  return {
    text: T(lang, 'هقولك مقاسك في ثانية 👕 طولك ووزنك كام؟ (مثلًا: 178 سم و 80 كجم)', 'I’ll get your size in a second 👕 How tall are you and how much do you weigh? (e.g. 178 cm, 80 kg)'),
    chips: [T(lang, '170 سم و 70 كجم', '170 cm, 70 kg'), T(lang, '178 سم و 82 كجم', '178 cm, 82 kg'), T(lang, '185 سم و 95 كجم', '185 cm, 95 kg')],
    flow: { kind: 'size', product: pid },
  };
}
function sizeStep(input: string, flow: Extract<Flow, { kind: 'size' }>, lang: Lang): BrainReply {
  const { height, weight } = readBody(input);
  if (!weight) return { ...sizeIntro(flow.product, lang), text: T(lang, 'محتاج وزنك على الأقل (وطولك لو تعرفه)، مثلًا: 175 سم و 78 كجم.', 'I need at least your weight (and height if you know it), e.g. 175 cm, 78 kg.'), flow };
  const size = sizeFor(weight, height);
  const pid = flow.product && productById(flow.product)?.cat === 'apparel' ? flow.product : undefined;
  const note: Record<string, [string, string]> = {
    'tee-pump': ['التيشيرت قصته أوفرسايز، فلو بتحبه مظبوط على جسمك خد مقاس أصغر.', 'The tee is cut oversized; size down if you like it closer to the body.'],
    'tee-compression': ['الكومبريشن ضاغط، ولو أول مرة تلبسه وإنت بين مقاسين خد الأكبر.', 'Compression is tight; if it’s your first one and you’re between sizes, size up.'],
    'tank-stringer': ['السترينجر واسع من الجنب، خد مقاسك العادي.', 'The stringer has open sides; take your usual size.'],
    leggings: ['الليجن خصره عالي ومرن، ولو بين مقاسين خد الأصغر لثبات أحسن.', 'High-waisted and stretchy; between sizes, size down for a firmer hold.'],
  };
  const extra = pid && note[pid] ? note[pid][lang === 'ar' ? 0 : 1] : T(lang, 'القصة مريحة، فده مقاسك العادي في كل لبس فورمتك.', 'The fits are relaxed, so this is your size across FORMETAK Wear.');
  const body = height ? T(lang, `على طول ${height} سم ووزن ${weight} كجم`, `For ${height} cm and ${weight} kg`) : T(lang, `على وزن ${weight} كجم`, `For ${weight} kg`);
  return {
    text: T(lang, `${body}، مقاسك ${size} 👕\n${extra}\nولو مجاش مظبوط، استبدال المقاس مجاني خلال 14 يوم.`, `${body}, your size is ${size} 👕\n${extra}\nIf it doesn’t fit, size swaps are free within 14 days.`),
    cards: [{ type: 'products', ids: pid ? [pid] : ['tee-pump', 'hoodie', 'joggers'] }],
    chips: [T(lang, 'مقاس الجوانتي', 'Glove size'), T(lang, 'رشحلي لبس للجيم', 'Recommend gym wear')],
    flow: null,
  };
}

/* ---------- main ---------- */
export function reply(input: string, flow: Flow, ctx: BrainContext): BrainReply {
  const { lang } = ctx;
  const t = norm(input);

  // menu chips that restart flows
  if (has(t, ['ستاك تاني', 'another stack'])) return startStack(lang);

  // safety first
  if (has(t, W.steroids))
    return {
      text: T(lang, 'مش هقدر أساعد في الهرمونات أو الحقن، فيها مخاطر صحية حقيقية. اللي بيفرق فعلًا: تمرين منتظم، أكل كفاية، نوم كويس، وكرياتين وبروتين لو محتاج. أعملك جدول؟', 'I can’t help with steroids or injectables; they carry real health risks. What actually works: consistent training, enough food, good sleep, and creatine and protein if you need them. Want a plan?'),
      chips: [T(lang, 'جدول تمرين', 'Workout plan'), T(lang, 'نظام أكل', 'Nutrition plan')],
      flow: null,
    };
  if (has(t, W.minor))
    return {
      text: T(lang, 'تحت 18 سنة الأكل الكويس والنوم أهم حاجة، وبلاش بري وورك أوت خالص. البروتين من الأكل كفاية في الغالب، ولو حابب مكمل استشير دكتور مع أهلك الأول.', 'Under 18, good food and sleep come first, and skip pre-workout entirely. Protein from food is usually enough; for any supplement, check with a doctor and your parents first.'),
      chips: [T(lang, 'نظام أكل', 'Nutrition plan'), T(lang, 'جدول تمرين', 'Workout plan')],
      flow: null,
    };
  if (has(t, W.medical))
    return {
      text: T(lang, 'طالما فيه حالة صحية أو أدوية، الأفضل تكلم دكتورك قبل أي مكمل عشان يحدد المناسب ليك. وأنا موجود لو حابب أعملك جدول تمرين خفيف أو نظام أكل عام.', 'With a medical condition or medication, please check with your doctor before any supplement. I’m happy to help with a light training plan or general nutrition.'),
      chips: [T(lang, 'جدول تمرين', 'Workout plan'), T(lang, 'كلم الفريق', 'Talk to the team')],
      flow: null,
    };

  // order id anywhere
  const m = input.match(/ft[-\s]?(\d{5})/i) ?? (has(t, ['طلب', 'اوردر', 'order']) ? t.match(/\b(\d{5})\b/) : null);
  if (m) {
    const id = `FT-${m[1]}`;
    const o = ctx.findOrder(id);
    if (!o) return { text: T(lang, `مش لاقي طلب برقم ${id}. اتأكد من الرقم، أو جرّب صفحة التتبع.`, `I couldn’t find order ${id}. Double-check the number, or try the tracking page.`), cards: [{ type: 'link', href: '/track', label: T(lang, 'تتبع طلب', 'Track an order') }], flow: null };
    const st = ORDER_STATUS[o.status as keyof typeof ORDER_STATUS]?.label[lang] ?? o.status;
    const pay = PAY_STATUS[o.payStatus as keyof typeof PAY_STATUS]?.label[lang] ?? o.payStatus;
    return { text: T(lang, `طلبك ${id} حالته دلوقتي: ${st} (الدفع: ${pay}). الصفحة بتتحدث لوحدها مع كل خطوة.`, `Order ${id} is currently: ${st} (payment: ${pay}). The page updates live at every step.`), cards: [{ type: 'order', id }], flow: null };
  }

  // continue a guided flow, unless the user clearly changed the subject
  if (flow) {
    const override = has(t, W.human) || has(t, W.orderNoId);
    if (!override) {
      const r =
        flow.kind === 'stack' ? stackStep(input, flow, lang) : flow.kind === 'training' ? trainingStep(input, flow, lang) : flow.kind === 'size' ? sizeStep(input, flow, lang) : nutritionStep(input, flow, lang);
      const stuck = r.flow === flow; // the step didn't understand the answer and is re-asking
      const offTopic =
        has(t, [...W.payment, ...W.shipping, ...W.returns, ...W.original, ...W.points, ...W.challenge, ...W.draw, ...W.creatine, ...W.pre, ...W.steroids, ...W.size]) ||
        (flow.kind !== 'training' && has(t, W.training)) ||
        (flow.kind !== 'nutrition' && has(t, W.nutrition)) ||
        findProducts(t).length > 0 ||
        has(t, [...W.recommend, ...W.thanks, ...W.greet]) ||
        (flow.kind !== 'stack' && !!detectGoal(t));
      // a new goal mid-recommendation restarts the recommender with that goal
      const newGoal = stuck && flow.kind === 'stack' && flow.step !== 'goal' ? detectGoal(t) : undefined;
      if (newGoal) return stackStep(GOAL_CHIPS(lang).find(([g]) => g === newGoal)?.[1] ?? '', { kind: 'stack', step: 'goal' }, lang);
      if (!(stuck && offTopic)) return r;
    }
  }

  if (has(t, W.human)) {
    return {
      text: T(lang, 'أكيد! فريق فورمتك موجود على واتساب يوميًا من 10 الصبح لـ 12 بالليل.', 'Sure! The FORMETAK team is on WhatsApp daily from 10am to midnight.'),
      cards: [{ type: 'whatsapp', text: T(lang, 'السلام عليكم، محتاج مساعدة من فريق فورمتك', 'Hi FORMETAK team, I need some help') }],
      flow: null,
    };
  }
  if (has(t, W.orderNoId)) return { text: T(lang, 'ابعتلي رقم الطلب (زي FT-24186) وأقولك وصل لحد فين.', 'Send me your order number (like FT-24186) and I’ll check where it is.'), cards: [{ type: 'link', href: '/track', label: T(lang, 'صفحة التتبع', 'Tracking page') }], flow: null };

  // product page context
  const pagePid = ctx.path.startsWith('/product/') ? ctx.path.split('/')[2] : undefined;
  const pageP = pagePid ? productById(pagePid) : undefined;
  if (pageP && (has(t, W.howUse) || has(t, ['احكيلي', 'tell me about', 'المنتج ده', 'this product']))) {
    return {
      text: T(lang, `${pageP.name.ar}: ${pageP.short.ar}.\nطريقة الاستخدام: ${pageP.use.ar}`, `${pageP.name.en}: ${pageP.short.en}.\nHow to use: ${pageP.use.en}`),
      cards: [{ type: 'products', ids: [pageP.id] }],
      chips: [T(lang, 'بيتاخد مع إيه؟', 'What pairs with it?'), T(lang, 'رشحلي ستاك', 'Recommend a stack')],
      flow: null,
    };
  }
  if (pageP && has(t, ['بيتاخد مع', 'pairs', 'مع ايه'])) {
    const pair = pageP.cat === 'creatine' ? ['whey-isolate', 'shaker'] : pageP.cat === 'protein' ? ['creatine-mono', 'shaker'] : ['creatine-mono', 'whey-blend'];
    return { text: T(lang, 'الكومبو ده بيكمّل بعضه:', 'These pair well with it:'), cards: [{ type: 'products', ids: pair, stack: true }], flow: null };
  }

  // size guide: answer straight away when the message already has the numbers
  if (has(t, W.size) || has(t, ['اختار مقاس', 'S ولا M', 'M ولا L', 'L ولا XL'])) {
    const named = findProducts(t).find((id) => isKit(productById(id)!));
    const pid = named ?? (pageP && isKit(pageP) ? pageP.id : undefined);
    if (pid === 'gloves' || pid === 'knee-sleeves') return sizeIntro(pid, lang);
    if (readBody(input).weight) return sizeStep(input, { kind: 'size', product: pid }, lang);
    return sizeIntro(pid, lang);
  }
  // build-your-own box
  if (has(t, ['اعمل بوكس', 'اعملي بوكس', 'اعمل البوكس', 'بوكس على مزاجي', 'بوكس بنفسي', 'اجمع بوكس', 'بوكس مخصص', 'بوكس خاص', 'custom box', 'build a box', 'build my box', 'build my own', 'own box']))
    return {
      text: T(
        lang,
        'تقدر تجمّع البوكس بنفسك 🎁 اختار من 3 لـ 6 منتجات (مكملات ولبس وعدة)، ولون البوكس، واسمك يتطبع عليه. الخصم 10٪ على 3 منتجات، 15٪ على 4، و20٪ من 5 وطالع، والشحن مجاني.',
        'You can build your own box 🎁 Pick 3 to 6 products (supplements, wear and gear), a box colour, and your name printed on it. 10% off with 3 items, 15% with 4, 20% from 5, and free delivery.',
      ),
      cards: [{ type: 'link', href: '/box-builder', label: T(lang, 'اعمل البوكس بتاعك', 'Build your box') }],
      chips: [T(lang, 'رشحلي ستاك', 'Recommend a stack'), T(lang, 'مقاسي في اللبس', 'My clothing size')],
      flow: null,
    };
  // wear / gear recommendations (not the supplement stack)
  const kitIds = findProducts(t).filter((id) => isKit(productById(id)!));
  if (kitIds.length && has(t, W.recommend)) {
    const wear = kitIds.some((id) => productById(id)!.cat === 'apparel');
    return {
      text: wear
        ? T(lang, 'دول أكتر لبس بيتطلب من FORMETAK Wear 👇 خامات بتتنفس، مقاسات من S لـ XXL، واستبدال المقاس مجاني.', 'These are the FORMETAK Wear best sellers 👇 Breathable fabrics, sizes S to XXL, and free size swaps.')
        : T(lang, 'دي العدة اللي بتفرق في التمرين 👇', 'This is the kit that makes a difference in training 👇'),
      cards: [{ type: 'products', ids: wear ? ['tee-pump', 'hoodie', 'joggers'] : ['gloves', 'knee-sleeves', 'wraps'] }],
      chips: [T(lang, 'مقاسي إيه؟', 'What’s my size?'), T(lang, 'رشحلي ستاك', 'Recommend a stack')],
      flow: null,
    };
  }

  // guided flows
  if (has(t, W.training)) return { text: T(lang, 'يلا نعمل جدولك 💪 هتتمرن كام يوم في الأسبوع؟', 'Let’s build your plan 💪 How many days a week can you train?'), chips: ['3', '4', '5', '6'].map((d) => T(lang, `${d} أيام`, `${d} days`)), flow: { kind: 'training', step: 'days' } };
  if (has(t, W.nutrition) && !has(t, W.creatine)) return { text: T(lang, 'تمام 🍽️ وزنك كام كيلو تقريبًا؟', 'Sure 🍽️ Roughly how much do you weigh (kg)?'), chips: ['60', '70', '80', '90', '100'].map((x) => T(lang, `${x} كجم`, `${x} kg`)), flow: { kind: 'nutrition', step: 'weight' } };

  // FAQ
  if (has(t, W.creatine) && (has(t, W.safety) || has(t, W.loading) || has(t, W.timing) || has(t, W.howUse) || has(t, ['ازاي', 'how']))) return faqCreatine(t, lang);
  if (has(t, W.gainer) && has(t, W.protein)) return faqGainer(lang);
  if (has(t, W.protein) && (has(t, W.timing) || has(t, ['كام', 'how much', 'how many', 'سكوب', 'scoop']))) return faqProtein(t, lang);
  if (has(t, W.pre) && (has(t, W.safety) || has(t, W.howUse) || has(t, ['كافيين', 'caffeine', 'ازاي', 'how']))) return faqPre(lang);

  if (has(t, W.draw))
    return {
      text: T(lang, `سحب الآيفون 16 لعملاء فورمتك: كل أوردر بيدخّلك فرصة، والأوردر فوق 2000 ج.م بفرصتين. الاشتراك تلقائي والسحب لايف على تيك توك.`, `The iPhone 16 draw is for FORMETAK customers: every order is one entry, and orders over EGP 2,000 count twice. Entry is automatic and the draw is live on TikTok.`),
      cards: [{ type: 'challenge', id: 'ch-iphone' }],
      chips: [T(lang, 'رشحلي ستاك', 'Recommend a stack')],
      flow: null,
    };
  if (has(t, W.challenge)) {
    const live = ctx.challenges.filter((c) => c.live && c.kind !== 'draw').slice(0, 2);
    return {
      text: T(lang, `فيه ${live.length} تحديات شغالة ومجانية دلوقتي، والترتيب لايف. الالتزام هو اللي بيكسب، وفيه جوايز حقيقية 🏆`, `There are ${live.length} free challenges live right now with a live leaderboard. Consistency wins, and the prizes are real 🏆`),
      cards: [...live.map((c) => ({ type: 'challenge' as const, id: c.id })), { type: 'challenge', id: 'ch-iphone' }],
      flow: null,
    };
  }
  if (has(t, W.shipping))
    return {
      text: T(lang, `بنوصّل لكل المحافظات خلال 24–72 ساعة. الشحن ${BRAND.shippingFee} ج.م، ومجاني فوق ${BRAND.freeShippingOver.toLocaleString('en-US')} ج.م، والبوكسات شحنها مجاني دايمًا. وفوق ${BRAND.giftOver.toLocaleString('en-US')} ج.م بتاخد شيكر هدية 🎁`, `We deliver to every governorate in 24–72 hours. Delivery is EGP ${BRAND.shippingFee}, free over EGP ${BRAND.freeShippingOver.toLocaleString('en-US')}, and boxes always ship free. Over EGP ${BRAND.giftOver.toLocaleString('en-US')} you get a free shaker 🎁`),
      chips: [T(lang, 'طرق الدفع', 'Payment options')],
      flow: null,
    };
  if (has(t, W.payment))
    return {
      text: T(lang, 'تقدر تدفع كاش عند الاستلام، أو بالكارت، أو إنستاباي، أو فودافون كاش، أو بكود فوري. (ده ديمو، مفيش فلوس بتتخصم فعليًا.)', 'You can pay cash on delivery, by card, InstaPay, Vodafone Cash, or with a Fawry code. (This is a demo; nothing is actually charged.)'),
      cards: [{ type: 'link', href: '/checkout', label: T(lang, 'كمّل طلبك', 'Go to checkout') }],
      flow: null,
    };
  if (has(t, W.returns)) return { text: T(lang, 'تقدر ترجّع أو تستبدل خلال 14 يوم: المكملات طالما العلبة لسه مقفولة، واللبس والعدة طالما بالتيكت. واستبدال المقاس في اللبس مجاني. كلّم الفريق على واتساب وهيظبطولك.', 'You can return or exchange within 14 days: supplements while the tub is sealed, wear and gear with the tags on. Size swaps on clothing are free. Message the team on WhatsApp and they’ll sort it out.'), cards: [{ type: 'whatsapp', text: T(lang, 'عايز أرجّع/أستبدل منتج', 'I’d like to return/exchange a product') }], flow: null };
  if (has(t, W.original)) return { text: T(lang, 'كل منتجاتنا أصلية ١٠٠٪، وكل علبة عليها كود تحقق. ادخله في صفحة التحقق وتعرف في ثانية، وكمان تاخد 50 نقطة.', 'Everything we sell is 100% original, and every tub carries a verification code. Enter it on the verify page for an instant check, plus 50 points.'), cards: [{ type: 'link', href: '/verify', label: T(lang, 'اتأكد من منتجك', 'Verify your product') }], flow: null };
  if (has(t, W.points))
    return {
      text: T(lang, 'كل 10 ج.م = نقطة، والنقاط بتتحول لكوبونات خصم وشحن مجاني من صفحة حسابك. وفيه مستويات برونز وسيلفر وجولد بمميزات أكتر. ولو أول طلب ليك، جرّب كود WELCOME10 لخصم 10٪.', 'Every EGP 10 = 1 point, and points turn into discount and free-delivery coupons from your account page. Bronze, Silver and Gold tiers unlock more perks. First order? Try code WELCOME10 for 10% off.'),
      cards: [{ type: 'link', href: '/account', label: T(lang, 'نقاطي ومكافآتي', 'My points & rewards') }],
      flow: null,
    };

  // goal statement or explicit recommendation request → stack flow
  const goal = detectGoal(t);
  if (has(t, W.recommend) || (goal && !findProducts(t).length)) {
    if (goal) return stackStep(GOAL_CHIPS(lang).find(([g]) => g === goal)?.[1] ?? '', { kind: 'stack', step: 'goal' }, lang);
    return startStack(lang);
  }

  // product mention (price, availability)
  const ids = findProducts(t);
  if (ids.length) {
    const first = productById(ids[0])!;
    const p = first.sizes[0];
    return {
      text: T(
        lang,
        ids.length > 1 ? `ده اللي عندنا 👇 ${first.name.ar} بيبدأ من ${money(lang, p.price)}.` : `${first.name.ar}: ${first.short.ar}. سعره ${money(lang, p.price)}${p.servings ? ` (${p.servings} حصة)` : ''}.`,
        ids.length > 1 ? `Here’s what we have 👇 ${first.name.en} starts at ${money(lang, p.price)}.` : `${first.name.en}: ${first.short.en}. It’s ${money(lang, p.price)}${p.servings ? ` (${p.servings} servings)` : ''}.`,
      ),
      cards: [{ type: 'products', ids: ids.slice(0, 3) }],
      chips: isKit(first)
        ? first.cat === 'apparel' || first.sizes.length > 1
          ? [T(lang, 'مقاسي إيه؟', 'What’s my size?'), T(lang, 'رشحلي ستاك', 'Recommend a stack')]
          : [T(lang, 'رشحلي لبس للجيم', 'Recommend gym wear'), T(lang, 'رشحلي ستاك', 'Recommend a stack')]
        : [T(lang, 'بيتاخد إزاي؟', 'How do I take it?'), T(lang, 'رشحلي ستاك', 'Recommend a stack')],
      flow: null,
    };
  }

  if (has(t, W.thanks)) return { text: T(lang, 'العفو يا بطل 💪 أي وقت. مع فورمتك كله كسبان!', 'Anytime, champ 💪 With FORMETAK, everybody wins!'), chips: MENU(lang), flow: null };
  if (has(t, W.greet) || t.length <= 3) return { text: T(lang, 'أهلًا بيك! أقدر أساعدك في إيه النهارده؟', 'Hey! How can I help today?'), chips: MENU(lang), flow: null };

  // menu words
  if (has(t, ['ستاك', 'stack'])) return startStack(lang);

  return {
    text: T(lang, 'مش متأكد إني فهمت قصدك 😅 جرّب تسألني بطريقة تانية، أو اختار من دول:', 'I’m not sure I got that 😅 Try asking another way, or pick one of these:'),
    chips: MENU(lang),
    flow: null,
  };
}

function startStack(lang: Lang): BrainReply {
  return { text: T(lang, 'يلا نختارلك الستاك المظبوط ⚡ هدفك الأساسي إيه؟', 'Let’s find your stack ⚡ What’s your main goal?'), chips: GOAL_CHIPS(lang).map(([, l]) => l), flow: { kind: 'stack', step: 'goal' } };
}

/** quick manual check of the brain's replies */
export function __selfTest() {
  const ctx: BrainContext = { lang: 'ar', path: '/', findOrder: () => null, challenges: [] };
  const en = { ...ctx, lang: 'en' as const };
  const samples: [string, BrainContext][] = [
    ['الكرياتين آمن؟', ctx],
    ['عايز اتخن', ctx],
    ['اعملي جدول تمرين', ctx],
    ['بكام الشيكر', ctx],
    ['طلبي FT-24001', ctx],
    ['الشحن بكام', ctx],
    ['ينفع اخد ستيرويد', ctx],
    ['Is creatine safe?', en],
    ['I want to lose fat', en],
    ['how do I pay', en],
    ['iphone draw?', en],
    ['blah', en],
    ['مقاسي إيه؟', ctx],
    ['طولي 178 ووزني 82 مقاسي ايه في التيشيرت', ctx],
    ['رشحلي لبس للجيم', ctx],
    ['مقاس الجوانتي', ctx],
    ['بكام الهودي', ctx],
    ['tank top price', en],
    ['What size should I get in the Compression Tee? 1.85 and 90kg', en],
    ['عايز اعمل بوكس على مزاجي', ctx],
  ];
  return samples.map(([q, c]) => `${q} → ${reply(q, null, c).text.split('\n')[0]}`);
}
export { PRODUCTS as __PRODUCTS };
