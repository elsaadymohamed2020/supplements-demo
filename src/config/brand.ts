/* ─────────────────────────────────────────────────────────────
   Brand config — change this one file to re-skin the demo for
   another store. Phone numbers here are DEMO numbers.
   ───────────────────────────────────────────────────────────── */
export type L = { ar: string; en: string };

export const BRAND = {
  name: { ar: 'فورمتك', en: 'FORMETAK' } as L,
  mark: 'F',
  /* Optional: path to the store's real logo (e.g. '/brand/logo.png' in /public). Empty = the built-in "F" bolt mark. */
  logo: '',
  tagline: { ar: 'مكملات غذائية، ملابس رياضية ومستلزمات جيم', en: 'Supplements, activewear & gym gear, delivered' } as L,
  slogan: { ar: 'مع فورمتك كله كسبان', en: 'With Formetak, everybody wins' } as L,
  challengeCall: { ar: 'تعالى وأثبت نفسك', en: 'Come prove yourself' } as L,
  city: { ar: 'القنطرة، الإسماعيلية', en: 'El Qantara, Ismailia' } as L,
  /* Demo WhatsApp number (wa.me format, no +). Swap for the real one when going live. */
  whatsapp: '201000000000',
  whatsappDisplay: '0100 000 0000',
  tiktok: '@formetak1',
  stats: { followers: '5.5K', likes: '72K+', boxes: '1,200+' },
  currency: { ar: 'ج.م', en: 'EGP' } as L,
  freeShippingOver: 1500,
  giftOver: 3000, // free shaker gift above this subtotal
  shippingFee: 60,
  pointsPerEGP: 0.1, // 1 point per 10 EGP
  creditName: 'Elsa',
  creditUrl: 'https://elsa-services.vercel.app',
};

/* Egyptian wallets / gateways shown at checkout (mock only — nothing is charged). */
export const PAY_ACCOUNTS = {
  instapay: 'formetak@instapay',
  vodafone: '0100 000 0000',
};

export const GOVERNORATES: L[] = [
  { ar: 'الإسماعيلية', en: 'Ismailia' },
  { ar: 'القاهرة', en: 'Cairo' },
  { ar: 'الجيزة', en: 'Giza' },
  { ar: 'الإسكندرية', en: 'Alexandria' },
  { ar: 'بورسعيد', en: 'Port Said' },
  { ar: 'السويس', en: 'Suez' },
  { ar: 'الشرقية', en: 'Sharqia' },
  { ar: 'الدقهلية', en: 'Dakahlia' },
  { ar: 'القليوبية', en: 'Qalyubia' },
  { ar: 'الغربية', en: 'Gharbia' },
  { ar: 'المنوفية', en: 'Monufia' },
  { ar: 'دمياط', en: 'Damietta' },
  { ar: 'شمال سيناء', en: 'North Sinai' },
  { ar: 'جنوب سيناء', en: 'South Sinai' },
  { ar: 'المنيا', en: 'Minya' },
  { ar: 'أسيوط', en: 'Asyut' },
  { ar: 'سوهاج', en: 'Sohag' },
  { ar: 'قنا', en: 'Qena' },
  { ar: 'الأقصر', en: 'Luxor' },
  { ar: 'أسوان', en: 'Aswan' },
  { ar: 'البحر الأحمر', en: 'Red Sea' },
  { ar: 'الفيوم', en: 'Faiyum' },
  { ar: 'بني سويف', en: 'Beni Suef' },
  { ar: 'كفر الشيخ', en: 'Kafr El Sheikh' },
  { ar: 'البحيرة', en: 'Beheira' },
  { ar: 'مطروح', en: 'Matrouh' },
  { ar: 'الوادي الجديد', en: 'New Valley' },
];
