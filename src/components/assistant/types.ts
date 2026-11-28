/* Shared types for the FORMETAK Coach assistant (UI, local brain and the Claude API route). */
import type { Goal } from '@/data/catalog';

export type Lang = 'ar' | 'en';

export type TrainingDay = { day: string; focus: string; items: string[] };
export type TrainingPlan = { title: string; days: TrainingDay[]; notes: string[] };
export type NutritionPlan = {
  title: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  water: number; // litres
  meals: { name: string; items: string }[];
  notes: string[];
};

/** rich blocks rendered under a bot message */
export type Card =
  | { type: 'products'; ids: string[]; title?: string; stack?: boolean } // stack = show total + "add all"
  | { type: 'training'; plan: TrainingPlan }
  | { type: 'nutrition'; plan: NutritionPlan }
  | { type: 'order'; id: string }
  | { type: 'challenge'; id: string }
  | { type: 'link'; href: string; label: string }
  | { type: 'whatsapp'; text: string };

export type Msg = {
  id: string;
  role: 'user' | 'bot';
  text: string;
  cards?: Card[];
  chips?: string[]; // quick replies offered after this message
  streaming?: boolean;
};

/** multi-step guided flows the local brain can run (state lives in the chat) */
export type Flow =
  | { kind: 'stack'; step: 'goal' | 'level' | 'budget'; goal?: Goal; level?: 'beginner' | 'regular' | 'advanced' }
  | { kind: 'training'; step: 'days' | 'place'; days?: number }
  | { kind: 'nutrition'; step: 'weight' | 'goal'; weight?: number }
  | { kind: 'size'; product?: string }
  | null;

/** what the brain can see about the store (passed in by the UI from the live store) */
export type BrainContext = {
  lang: Lang;
  path: string; // current page, e.g. /product/creatine-mono
  meName?: string;
  /** look up an order by id (returns null when missing) */
  findOrder: (id: string) => { id: string; status: string; payStatus: string; total: number } | null;
  /** live challenges (id + title) */
  challenges: { id: string; title: string; live: boolean; kind: string }[];
};

export type BrainReply = { text: string; cards?: Card[]; chips?: string[]; flow: Flow };
