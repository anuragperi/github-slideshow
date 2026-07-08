# Expiry Tracker PWA

A mobile-first Progressive Web App for tracking expiry and best-before dates at home — groceries, cosmetics, medicine, coupons, and more.

## Features

- **Add items** with category, name, expiry date, optional price and quantity
- **Smart list** sorted by risk (price × urgency)
- **Mark as used up** when a product is finished
- **Category-based notification defaults**
  - Medicine: 90, 30, 14, 7, 3, 1 days before
  - Grocery: 7, 3, 1 days
  - Cosmetic: 30, 14, 7 days
  - Coupon: 14, 7, 3, 1 days
- **Customizable reminders** per category in Settings
- **PWA installable** on phone home screen
- **Daily reminder API** at `/api/reminders` (ready for cron + push)

## Quick start

```bash
cd expiry-tracker
npm install
cp .env.example .env   # optional; defaults work without this
npm run dev            # applies migrations, then starts the server
```

For a fresh local database with interactive migration prompts, run `npm run db:migrate` instead.

Open [http://localhost:3000](http://localhost:3000) on your phone or browser.

## Install as PWA

1. Open the app in Chrome or Safari on mobile
2. Use **Add to Home Screen** / **Install app**
3. In Settings, tap **Enable push notifications**

## Tech stack

- Next.js 16 (App Router)
- SQLite + Prisma
- Tailwind CSS
- `@ducanh2912/next-pwa`

## API routes

| Route | Method | Description |
|-------|--------|-------------|
| `/api/items` | GET, POST | List or create items |
| `/api/items/[id]` | PATCH, DELETE | Mark finished, update, delete |
| `/api/settings` | GET, PATCH | Notification preferences |
| `/api/reminders` | GET, POST | Items due for reminder today |

## Next steps (Phase 2)

- Web Push with VAPID keys and daily cron
- Photo upload on items
- WhatsApp bot with OCR for label photos
- Multi-user / household sharing

## Disclaimer

This app is a reminder tool only. Always follow proper disposal guidance for expired medicine and food safety rules.
