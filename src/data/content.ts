import type { L } from '@/config/brand';

export type Article = {
  id: string;
  kind: 'nutrition' | 'workout' | 'guide' | 'video';
  title: L;
  excerpt: L;
  body: L[];
  img: string;
  mins: number;
};

const l = (ar: string, en: string): L => ({ ar, en });

export const ARTICLES: Article[] = [
  {
    id: 'creatine-dose',
    kind: 'nutrition',
    title: l('كام جرام كرياتين في اليوم؟ وهل محتاج تحميل؟', 'How much creatine a day? Do you need a loading phase?'),
    excerpt: l('الإجابة المختصرة: ٣ لـ ٥ جم يوميًا، والتحميل مش ضروري.', 'Short answer: 3–5 g a day, and loading is optional.'),
    body: [
      l('الكرياتين أكتر مكمل اتعمل عليه أبحاث. الجرعة اليومية المعتادة ٣ لـ ٥ جم، في أي وقت في اليوم.', 'Creatine is the most researched supplement. The usual daily dose is 3–5 g, at any time of day.'),
      l('التحميل (٢٠ جم لمدة ٥ أيام) بيوصلك للتشبع أسرع، لكن بالجرعة العادية هتوصل لنفس النتيجة بعد ٣ لـ ٤ أسابيع.', 'Loading (20 g for 5 days) saturates you faster, but the regular dose gets you to the same place in 3–4 weeks.'),
      l('اشرب مية كفاية، ولو عندك أي مشكلة صحية في الكلى استشير دكتور الأول.', 'Drink enough water, and talk to a doctor first if you have any kidney condition.'),
    ],
    img: '/images/content/creatine.jpg',
    mins: 3,
  },
  {
    id: 'protein-timing',
    kind: 'nutrition',
    title: l('البروتين: قبل التمرين ولا بعده؟', 'Protein: before or after training?'),
    excerpt: l('الأهم إجمالي البروتين في اليوم، مش التوقيت بالدقيقة.', 'Your daily total matters far more than the exact timing.'),
    body: [
      l('استهدف ١.٦ لـ ٢ جم بروتين لكل كيلو من وزنك يوميًا، موزعين على ٣ لـ ٥ وجبات.', 'Aim for 1.6–2 g of protein per kg of bodyweight a day, spread across 3–5 meals.'),
      l('سكوب بروتين بعد التمرين طريقة سهلة تكمّل بيها احتياجك، لكن الأكل الحقيقي هو الأساس.', 'A scoop after training is an easy way to top up, but real food comes first.'),
    ],
    img: '/images/content/protein.jpg',
    mins: 2,
  },
  {
    id: 'pushup-plan',
    kind: 'workout',
    title: l('برنامج الضغط: من ٢٠ لـ ٦٠ عدة في ٣٠ يوم', 'Push-up plan: from 20 to 60 reps in 30 days'),
    excerpt: l('جاهز لتحدي الضغط؟ ده البرنامج اللي هيوصلك.', 'Getting ready for the push-up challenge? This plan gets you there.'),
    body: [
      l('٣ أيام في الأسبوع: ٥ مجموعات بـ ٦٠٪ من أقصى عدد ليك، وراحة دقيقة بين كل مجموعة.', '3 days a week: 5 sets at 60% of your max, with 1 minute of rest between sets.'),
      l('كل أسبوع زوّد عدتين في كل مجموعة. يوم الاختبار في آخر الأسبوع الرابع.', 'Add 2 reps per set each week. Test day is at the end of week four.'),
      l('ركز على الفورم: ضهرك مفرود، وصدرك ينزل لحد قبضة من الأرض.', 'Form first: straight back, chest to a fist’s height from the floor.'),
    ],
    img: '/images/content/pushup.jpg',
    mins: 4,
  },
  {
    id: 'original-vs-fake',
    kind: 'guide',
    title: l('إزاي تفرق بين المكمل الأصلي والمضروب؟', 'How to tell a genuine supplement from a fake'),
    excerpt: l('٥ علامات لازم تبص عليها قبل ما تفتح العلبة.', '5 things to check before you open the tub.'),
    body: [
      l('بص على السيل (الختم) تحت الغطا، ورقم التشغيلة وتاريخ الانتهاء لازم يكونوا مطبوعين مش استيكر.', 'Check the inner seal; batch number and expiry should be printed, not stickered.'),
      l('كل علبة من فورمتك عليها كود تحقق. ادخله في صفحة "اتأكد من منتجك" وخد نقاط كمان.', 'Every Formetak tub has a verification code. Enter it on the “Verify your product” page and earn points too.'),
      l('السعر اللي أقل من السوق بكتير غالبًا معناه منتج مش أصلي.', 'A price far below market usually means it isn’t genuine.'),
    ],
    img: '/images/content/original.jpg',
    mins: 3,
  },
  {
    id: 'cut-budget',
    kind: 'nutrition',
    title: l('أكل التنشيف في مصر بميزانية معقولة', 'Cutting on an Egyptian budget'),
    excerpt: l('فول، بيض، فراخ، زبادي يوناني… بروتين رخيص وحلو.', 'Foul, eggs, chicken, Greek yogurt: cheap, tasty protein.'),
    body: [
      l('اعتمد على مصادر بروتين محلية: بيض، فراخ، تونة، عدس، وجبنة قريش.', 'Lean on local protein: eggs, chicken, tuna, lentils and cottage cheese.'),
      l('قلل السكر والمقليات، وخلي الكارب حوالين وقت التمرين.', 'Cut sugar and fried food, and keep carbs around your training window.'),
    ],
    img: '/images/content/cut.jpg',
    mins: 3,
  },
  {
    id: 'home-20',
    kind: 'video',
    title: l('تمرين ٢٠ دقيقة في البيت من غير أجهزة', '20-minute home workout, no equipment'),
    excerpt: l('للأيام اللي مش هتعرف تروح فيها الجيم، وتحسب لك في تحدي الـ ٣٠ يوم.', 'For days you can’t make the gym. It still counts toward the 30-day challenge.'),
    body: [
      l('٤ جولات: ٢٠ سكوات، ١٥ ضغط، ٢٠ لانج، ٣٠ ثانية بلانك. راحة دقيقة بين الجولات.', '4 rounds: 20 squats, 15 push-ups, 20 lunges, 30 s plank. 1 minute rest between rounds.'),
    ],
    img: '/images/content/home.jpg',
    mins: 20,
  },
];

export const REWARDS: { id: string; cost: number; title: L; type: 'percent' | 'amount' | 'ship'; value: number }[] = [
  { id: 'r-ship', cost: 300, title: l('شحن مجاني', 'Free delivery'), type: 'ship', value: 0 },
  { id: 'r-50', cost: 500, title: l('خصم ٥٠ ج.م', 'EGP 50 off'), type: 'amount', value: 50 },
  { id: 'r-shaker', cost: 1200, title: l('شيكر فورمتك هدية', 'Free Formetak shaker'), type: 'amount', value: 250 },
  { id: 'r-15', cost: 2000, title: l('خصم ١٥٪ على الأوردر', '15% off an order'), type: 'percent', value: 15 },
];

export const TIERS = [
  { id: 'bronze', min: 0, name: l('برونز', 'Bronze'), color: '#c98b5a', perks: l('نقطة لكل ١٠ ج.م', '1 pt per EGP 10') },
  { id: 'silver', min: 1500, name: l('سيلفر', 'Silver'), color: '#c4c8d0', perks: l('شحن مجاني + نقاط ×١.٢٥', 'Free delivery + 1.25× points') },
  { id: 'gold', min: 4000, name: l('جولد', 'Gold'), color: '#d6ec1f', perks: l('خصم ١٠٪ دايم + أولوية في التحديات', '10% off always + challenge priority') },
] as const;

export const tierOf = (lifetime: number) => [...TIERS].reverse().find((t) => lifetime >= t.min) ?? TIERS[0];
