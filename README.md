# فورمتك | Formetak: supplements store demo

A pitch demo for a gym-supplements seller that also sells **FORMETAK Wear** (activewear) and gym gear: **store + community + challenges**, plus an **admin dashboard**. Arabic-first (RTL) with an English toggle, prices in EGP, and a mobile-first layout.

> Everything here is a demo. Data lives in the browser's `localStorage`, and payments are mocked. No card is charged and no transfer is made.

## Run it

```bash
npm install
npm run dev     # http://localhost:3100
npm run build
```

## The two sides

| Side | Route | What's there |
|---|---|---|
| Store | `/` | Hero, categories, best sellers, shop by goal, the Tank Box, the FORMETAK Wear drop (live colour switch), live challenge leaderboard, community, brand story, tips, "verify your tub" |
| | `/shop` | Catalog with category, goal and search filters plus sorting |
| | `/product/[id]` | Flavour or colour and size variants (S–XXL pills with a weight guide for clothing) with price per serving, nutrition facts, box contents, frequently bought together, reviews, mobile sticky add-to-cart |
| | `/box-builder` | Build-your-own box: pick 3–6 products (any flavour, colour or size), a box colour and a name printed on the box; live preview, 10/15/20% tiered discount, free delivery. The box is one cart line with its picks; orders show a packing list in the dashboard and stock moves per item (`src/lib/box.ts`) |
| | Cart drawer | Two-stage progress (free delivery from EGP 1,500, then a free shaker from EGP 3,000), upsells, order via WhatsApp |
| | Coach (floating, every page) | Offline assistant: stack recommender, workout and nutrition plans, clothing size guide (height + weight), glove and knee-sleeve sizing, order lookup, store FAQ |
| | `/checkout` | Delivery details (Egyptian governorates), mock payments: cash on delivery, card (with a mock 3-D Secure step), InstaPay, Vodafone Cash, Fawry reference. Coupons (`WELCOME10`) |
| | `/order/[id]`, `/track` | Confirmation and a live tracking timeline that updates when the admin changes the status |
| | `/challenges`, `/challenges/[id]` | Join, daily check-in (streak), submit a score with video (reviewed by the admin), customers-only draw (every order is an entry), gym-vs-gym teams, leaderboard and podium, prizes |
| | `/community` | Feed (post, like), plus tips and workouts |
| | `/account` | Points, tiers (Bronze, Silver, Gold), redeem rewards into coupons, my orders, my challenges |
| | `/verify` | Tub authenticity code check, worth +50 points |
| Dashboard | `/admin` | Overview, orders, payments (wallet transfer verification), products and stock, customers, challenges (submission review, draw winner), community and content, rewards and coupons, analytics |

Both sides share one store (`src/store/store.tsx`), which syncs across tabs. An order placed on the site shows up in the dashboard immediately, and a status change in the dashboard updates the customer's tracking page. **Reset demo** (in the footer and the dashboard) restores the seeded data.

## Re-skin for another store

- `src/config/brand.ts`: name, slogan, city, demo WhatsApp number, shipping thresholds, wallet accounts. To use the store's real logo, put it in `public/brand/` and set `logo: '/brand/logo.png'`.
- `src/data/catalog.ts`: products, sizes, flavours, prices, default stock.
- `src/store/seed.ts`: seeded orders, members, challenges, posts and coupons.
- `src/app/globals.css`: colour tokens (`--volt` is the brand accent).
- `public/images/`: lifestyle photos (see `public/images/CREDITS.md`, Unsplash License).
- **Product images** are studio renders of procedural 3D models (`src/components/art/three/models.tsx` for packaging, `wear.tsx` for clothing and gear), baked to `public/renders/*.webp`, one per product and flavour or colour. After changing products, colours or the brand name, run `npm run dev`, open `/render-studio` and press **Render all** (dev only); `/render-studio?only=hoodie,gloves` re-renders just those products. The homepage hero renders the same model live in WebGL (drag to spin).
- Real product photos can replace the renders at any time. See `AI_IMAGE_PROMPTS.md` for prompts that match the site's look.

## Stack

Next.js 14 (App Router), TypeScript, Tailwind CSS 3, framer-motion, lucide-react.
