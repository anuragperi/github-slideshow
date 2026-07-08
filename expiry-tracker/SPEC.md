# Expiry Tracker — Product & Technical Specification

Version: 1.0
Status: Living document (Phase 1 MVP implemented; Phases 2–4 planned)
Owner: Product/Engineering

---

## 1. Overview

### 1.1 Problem

Households throw away food, medicine, and cosmetics that quietly expire, and miss
coupons/vouchers before they lapse. There is no simple, low-friction place to record
"what I own + when it expires" and to be reminded before it is too late.

### 1.2 Solution

A simple app that lets any household member record items with an expiry (or best-before)
date and get timely reminders. Optional price and quantity capture help prioritize which
expiring items matter most (highest money at risk first). Users can mark an item as
"used up" when finished.

### 1.3 Goals

- Add an item in **under 30 seconds** (3 required taps: category → name → date).
- Never miss an important expiry (especially medicine).
- Show **what to use first** based on money at risk.
- Work on any phone with no app-store install (PWA), installable to the home screen.

### 1.4 Non-goals (for MVP)

- Barcode scanning, OCR, and image-based entry (Phase 3+).
- Multi-user / household sharing and accounts (Phase 4).
- WhatsApp intake (Phase 3).
- Medical/nutritional advice. This is a **reminder tool only**.

### 1.5 Chosen channel

**Web PWA first.** Fastest to ship, one codebase, installable, supports push
notifications. WhatsApp + image OCR is a later phase.

---

## 2. Users & primary story

**Primary user:** A household member (any age, non-technical) managing groceries,
cosmetics, medicine, coupons, and other dated items.

**Core user story:**
> "I add an item in under 30 seconds, get reminded before it expires, and mark it done
> when it's used up."

**Secondary stories:**
- "Show me the expensive things about to expire so I use them first."
- "Remind me more often about medicine than about groceries."
- "When a product is finished, let me clear it from my active list."

---

## 3. Scope by phase

### Phase 1 — MVP (implemented in this repo)
- Add item: category, name, expiry date (required); best-before, price, quantity, unit (optional).
- List active items sorted by risk (price × urgency).
- Active / Used-up tabs.
- One-tap "Mark as used up" and "Move back to active."
- Category-based default notification rules, editable per category.
- Reminder computation API (`/api/reminders`) returning items due today.
- Installable PWA (manifest, icon, service worker) with push-permission scaffold.

### Phase 2 — Polish & live notifications
- Web Push (VAPID) delivery + daily cron job.
- Photo attach on items (manual upload, no OCR).
- Edit and delete items from the UI.
- Expired view / auto-flip status to EXPIRED.
- Empty-state onboarding and quick-add presets.

### Phase 3 — WhatsApp + OCR
- WhatsApp Business Cloud API webhook intake.
- Image → OCR → structured fields (name, expiry) with confirm/edit in chat.
- Reminders delivered via WhatsApp messages.

### Phase 4 — Growth (optional)
- Barcode scan (Open Food Facts).
- Shared household / multi-user accounts and auth.
- Native wrapper (Capacitor) if push/offline needs exceed PWA.

---

## 4. Functional requirements

### 4.1 Add item
- Required: `category`, `name`, `expiryDate`.
- Optional: `bestBeforeDate`, `price`, `quantity`, `quantityUnit`.
- Category selection presented as tappable cards with emoji + label + helper text.
- On save, POST to API and redirect to Home.
- Validation: reject missing category/name/expiry with a clear inline error.

### 4.2 List & sort
- Home shows `status = ACTIVE` items.
- Active items sorted by **risk score descending**, tie-break by soonest expiry.
- Each card shows category emoji/label, urgency badge, name, "expires in N days",
  and price/quantity when present.
- Used-up tab shows `status = FINISHED` items.

### 4.3 Item lifecycle
- `ACTIVE` → `FINISHED` via "Mark as used up" (sets `finishedAt`).
- `FINISHED` → `ACTIVE` via "Move back to active" (clears `finishedAt`).
- `EXPIRED` is a status reserved for auto-flip in Phase 2; MVP derives "expired"
  visually from the date.

### 4.4 Notifications
- Each category has a default reminder schedule (days-before list).
- Users can toggle a category on/off and edit its days-before list in Settings.
- Global toggle to enable/disable all reminders and a preferred reminder hour.
- A reminder is "due today" if `daysUntilExpiry` is in the category's days-before list
  and both the category rule and global notifications are enabled.
- `/api/reminders` returns the list of due items with a human-readable message,
  sorted by risk. (Delivery via push/WhatsApp is Phase 2/3.)

### 4.5 Settings
- Toggle reminders globally; choose reminder hour (0–23).
- Per-category: enable/disable, edit days-before (comma-separated), show default.
- "Enable push notifications on this device" requests permission and registers SW
  (delivery pipeline completed in Phase 2).

---

## 5. Data model

SQLite via Prisma (MVP). Swap datasource to Postgres for multi-user/hosting later.

### 5.1 Enums

```
Category   = GROCERY | COSMETIC | MEDICINE | COUPON | OTHER
ItemStatus = ACTIVE | FINISHED | EXPIRED
```

### 5.2 Entities

**Item**
| Field | Type | Notes |
|-------|------|-------|
| id | string (cuid) | PK |
| category | Category | required |
| name | string | required |
| expiryDate | DateTime | required |
| bestBeforeDate | DateTime? | optional |
| price | Float? | optional (money at risk) |
| quantity | Float? | optional |
| quantityUnit | string? | e.g. pcs, g, ml, L |
| status | ItemStatus | default ACTIVE |
| photoUrl | string? | Phase 2 |
| createdAt | DateTime | default now |
| finishedAt | DateTime? | set when finished |

**NotificationRule** (one per category)
| Field | Type | Notes |
|-------|------|-------|
| id | string | PK |
| category | Category | unique |
| remindDaysBefore | string | JSON array of ints, e.g. "[7,3,1]" |
| enabled | boolean | default true |

**AppSettings** (single row, id = "default")
| Field | Type | Notes |
|-------|------|-------|
| id | string | "default" |
| notificationsEnabled | boolean | default true |
| notifyHour | Int | 0–23, default 8 |

> Note: `remindDaysBefore` is stored as a JSON string for SQLite portability and parsed
> in application code (`parseRemindDays` / `serializeRemindDays`). On Postgres this can
> become a native integer array.

---

## 6. Category defaults & rationale

| Category | Default reminders (days before) | Rationale |
|----------|---------------------------------|-----------|
| Medicine | 90, 30, 14, 7, 3, 1 | Safety-critical, dispose properly |
| Grocery | 7, 3, 1 | Perishable |
| Cosmetic | 30, 14, 7 | Longer shelf life |
| Coupon | 14, 7, 3, 1 | Don't miss savings |
| Other | 14, 7, 3 | Generic default |

---

## 7. Risk & urgency logic

**Days until expiry**
```
daysUntilExpiry = startOfDay(expiryDate) - startOfDay(today)   // in whole days
```

**Urgency (visual)**
```
expired  : status == EXPIRED or daysUntilExpiry < 0
critical : 0 <= daysUntilExpiry <= 3
warning  : 4 <= daysUntilExpiry <= 14
ok       : daysUntilExpiry > 14
```

**Risk score (sorting "use first")**
```
riskScore = (price ?? 0) * (quantity ?? 1) / max(daysUntilExpiry, 1)
```
Higher price/quantity and fewer days remaining → higher risk → shown first.

**Reminder due check**
```
shouldRemindToday = remindDaysBefore.includes(daysUntilExpiry)
```

---

## 8. API specification

Base: Next.js App Router route handlers under `/api`.

### `GET /api/items?status=ACTIVE|FINISHED|EXPIRED`
- Ensures default rules/settings exist.
- Returns items with the given status (default ACTIVE).
- ACTIVE results are sorted by risk score, then soonest expiry.

### `POST /api/items`
- Body: `{ category, name, expiryDate, bestBeforeDate?, price?, quantity?, quantityUnit? }`
- Validates required fields and category enum.
- 201 with created item; 400 on validation error.

### `PATCH /api/items/[id]`
- `{ action: "finish" }` → status FINISHED, sets `finishedAt`.
- `{ action: "reactivate" }` → status ACTIVE, clears `finishedAt`.
- Otherwise treats body as field updates (edit).
- 404 if item not found.

### `DELETE /api/items/[id]`
- Deletes item; 404 if not found.

### `GET /api/settings`
- Returns `{ settings, rules }` where rules include parsed days-before and defaults.

### `PATCH /api/settings`
- Body: `{ settings?: { notificationsEnabled?, notifyHour? }, rules?: [{ category, enabled, remindDaysBefore[] }] }`
- Upserts and returns the fresh settings payload.

### `GET /api/reminders`
- Computes items due for reminder today (respecting global + per-category enablement).
- Returns `{ count, reminders[], checkedAt }`, reminders sorted by risk.

### `POST /api/reminders`
- Same as GET plus a note; intended as the cron/push trigger endpoint in Phase 2.

---

## 9. UI / UX

### 9.1 Layout
- Mobile-first, max-width container, fixed bottom navigation (Home / Add / Settings).
- Safe-area padding for notched devices.

### 9.2 Screens
- **Home:** title, reminder banner (count due today), Active/Used-up tabs, item cards.
- **Add:** category card grid, name, expiry, best-before, price, quantity, unit, save.
- **Settings:** general (enable, hour, push), per-category cards (toggle + days-before).

### 9.3 Visual system
- Tailwind CSS; emerald primary (#059669), amber/orange/red for urgency.
- Rounded-2xl cards, subtle shadows, large tap targets (min 44–56px).
- Urgency badge colors match the urgency levels in §7.

### 9.4 Empty states
- Active: "No active items yet — Tap Add to track your first product."
- Used-up: "Items you mark as used up will appear here."

---

## 10. PWA requirements

- `manifest.webmanifest`: name, short_name, standalone display, theme color #059669,
  SVG icon (maskable).
- Service worker (`/sw.js`): network-first GET caching + `push` handler showing
  notifications.
- Metadata/viewport configured for installability and Apple web-app.
- Settings action requests `Notification.requestPermission()` and registers the SW.

---

## 11. Tech stack

| Layer | Choice |
|-------|--------|
| Framework | Next.js 16 (App Router, TypeScript) |
| Styling | Tailwind CSS v4 |
| ORM | Prisma 7 (driver adapter) |
| Database | SQLite (MVP) → Postgres (hosted/multi-user) |
| SQLite driver | better-sqlite3 + @prisma/adapter-better-sqlite3 |
| PWA | @ducanh2912/next-pwa + custom service worker |
| Dates | date-fns |

**Prisma 7 note:** a driver adapter is mandatory. `PrismaClient` is instantiated with
`PrismaBetterSqlite3({ url: DATABASE_URL })` behind a `globalThis` singleton to avoid
connection buildup during dev hot-reload.

---

## 12. Project structure

```
expiry-tracker/
├── prisma/
│   ├── schema.prisma            # models, enums, datasource
│   └── migrations/              # SQL migrations
├── public/
│   ├── manifest.webmanifest     # PWA manifest
│   ├── sw.js                    # service worker (cache + push)
│   └── icons/icon.svg           # app icon
├── src/
│   ├── app/
│   │   ├── layout.tsx           # shell, bottom nav, metadata
│   │   ├── page.tsx             # Home
│   │   ├── add/page.tsx         # Add item
│   │   ├── settings/page.tsx    # Settings
│   │   └── api/
│   │       ├── items/route.ts           # GET, POST
│   │       ├── items/[id]/route.ts       # PATCH, DELETE
│   │       ├── settings/route.ts         # GET, PATCH
│   │       └── reminders/route.ts        # GET, POST
│   ├── components/
│   │   ├── BottomNav.tsx
│   │   ├── AddItemForm.tsx
│   │   ├── ItemCard.tsx
│   │   ├── ItemList.tsx         # list + reminder banner
│   │   └── SettingsForm.tsx
│   ├── lib/
│   │   ├── prisma.ts            # Prisma client singleton (adapter)
│   │   ├── categories.ts        # category config + defaults
│   │   ├── items.ts             # risk/urgency/reminder logic
│   │   └── seed.ts              # ensureDefaults()
│   └── types/item.ts            # client-facing item types
└── README.md
```

---

## 13. Phase 2 — Web Push design (build-ready)

1. Generate VAPID keys; store as env vars (`VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`).
2. Add a `PushSubscription` model (endpoint, keys, userId later).
3. Client subscribes via `pushManager.subscribe` after permission granted; POST the
   subscription to a new `/api/push/subscribe` route.
4. Add a cron (Vercel Cron or `node-cron`) hitting `POST /api/reminders` at each user's
   `notifyHour`; for each due item, send a web push via the `web-push` library.
5. Service worker `push` handler already renders notifications; deep-link to the item.
6. Handle expired subscriptions (410/404 cleanup).

---

## 14. Phase 3 — WhatsApp + OCR design

1. WhatsApp Business Cloud API (Meta) or provider (Twilio/Gupshup — India-friendly).
2. Webhook receives inbound image messages; download media.
3. OCR (Google Cloud Vision / AWS Textract, or Tesseract + date regex for
   `DD/MM/YYYY`, `EXP`, `Best before`).
4. Parse candidate name + expiry; reply with a confirm/edit prompt.
5. On confirm, create the item; send reminders as WhatsApp messages.
6. Require opt-in and comply with Meta Business Policy.

---

## 15. Data flow diagrams

### Add & remind

```mermaid
flowchart TD
    A[User taps Add] --> B[AddItemForm]
    B -->|POST /api/items| C[(DB: Item)]
    C --> D[Home list GET /api/items]
    D --> E[Sort by risk score]
    F[Daily cron] -->|POST /api/reminders| G[Compute due items]
    G --> H[Push / WhatsApp delivery]
```

### WhatsApp intake (Phase 3)

```mermaid
sequenceDiagram
    User->>WhatsApp: Photo of label
    WhatsApp->>API: Webhook (image URL)
    API->>OCR: Extract text
    OCR->>API: name, expiry (parsed)
    API->>User: "Found: X, exp Y. Confirm?"
    User->>WhatsApp: Yes / Edit
    API->>DB: Save item
```

---

## 16. Non-functional requirements

- **Performance:** add-item round trip < 500ms locally; list render instant for
  hundreds of items.
- **Accessibility:** large tap targets, semantic labels, color + text for urgency
  (not color alone).
- **Privacy:** photos may contain personal info; encrypt at rest and define retention
  when images/OCR land (Phase 2/3).
- **Offline:** service worker caches GETs; full offline write queue is a later
  enhancement.
- **Portability:** SQLite for local/MVP; datasource swap to Postgres for hosting.

---

## 17. Acceptance criteria (Phase 1)

- [ ] Can add an item with only category, name, and expiry date.
- [ ] Optional price/quantity/unit persist and display.
- [ ] Home lists active items sorted so highest money-at-risk/soonest appear first.
- [ ] Mark as used up moves item to Used-up tab; can move back to active.
- [ ] Each category shows correct default reminder schedule and can be edited.
- [ ] `/api/reminders` returns items due today per rules, sorted by risk.
- [ ] App is installable (manifest + SW) and requests notification permission.
- [ ] `npm run build` and `npm run lint` pass.

---

## 18. Setup & run

```bash
cd expiry-tracker
npm install
npm run db:migrate     # apply Prisma migrations to local SQLite
npm run dev            # http://localhost:3000
```

Environment:
```
DATABASE_URL="file:./dev.db"     # local SQLite
# Phase 2: VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY
# Phase 3: WHATSAPP_TOKEN, WHATSAPP_PHONE_ID, OCR provider keys
```

---

## 19. Risks & open questions

- **Currency/localization:** price shown as ₹ in MVP; make currency configurable.
- **Time zones:** reminder hour uses server time in MVP; per-user TZ needed with accounts.
- **Medicine safety:** display disposal guidance; never imply medical advice.
- **Notification reliability:** iOS web push requires installed PWA; document limits.
- **Multi-user auth:** deferred; picking magic-link vs phone OTP affects data model.

---

## 20. Glossary

- **Best-before vs expiry:** best-before is quality (groceries); expiry is safety
  (medicine). Both supported; expiry drives reminders.
- **Risk score:** heuristic to surface high-value, soon-to-expire items first.
- **Days-before list:** the set of offsets (in days) at which a reminder fires.
