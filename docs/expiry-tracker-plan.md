# Household Expiry Tracker — Product & Build Plan

A plan for an app (and later WhatsApp service) that captures expiry / best-before dates
for everything in the home — groceries, cosmetics, medicine, and anything else with an
expiry such as coupons and vouchers — and reminds people before things expire so they
waste less, save money, and stay safe.

---

## 1. Problem & Goal

**Problem.** Households lose money, waste products, and take health risks because items
expire unnoticed: food rots, medicine goes past its date, cosmetics turn, and
coupons/vouchers lapse. There is no single low-friction place to see *what is expiring
soon and what to do about it*.

**Goal.** Let a user record an item in ~5 seconds and receive timely, category-aware
reminders before it expires, with easy actions to mark an item used or discarded.

**Success metrics.**
- % of tracked items used/consumed before expiry (primary).
- Estimated money saved / waste avoided.
- Notification engagement (open/action rate) and 4-week retention.
- Time-to-add a new item (keep it low).

**Target users.** Home managers/parents, people managing a medicine cabinet,
budget-conscious households, and anyone with many perishables.

---

## 2. Core Concept & Key Decisions

| Decision | Recommendation | Why |
| --- | --- | --- |
| First platform | Installable **PWA** (mobile web) | Fastest to ship, works on any phone, supports push, no app-store friction. |
| Second channel | **WhatsApp** (Meta Cloud API or Twilio) | Meets users where they are; great for photo intake + reminders. |
| Native app | Only if needed later (React Native / Flutter) | Better camera/barcode UX, but higher cost. |
| Biggest UX risk | **Data-entry friction** | If adding an item is slow, users quit. Optimize this above all. |

**Design principle:** every added input method (barcode, photo/OCR, WhatsApp) exists to
make "add an item" faster. Manual entry is always the reliable fallback.

---

## 3. Features

### 3.1 MVP (must-have)
- **Add item**: category, name, expiry or best-before date. Optional: brand, price,
  quantity/amount, purchase date.
- **Category-aware default reminder lead times** (see §4).
- **Notification frequency** per item with a category default, overridable:
  one-time, daily-until-resolved, weekly digest, or custom.
- **Dashboard / list**: "Expiring soon", "Expired", grouped by category, sorted by urgency.
- **"It's over" action**: mark item **Used / Finished / Discarded**; it leaves the active
  list and is logged for analytics.
- **Reminders** via at least one channel (email and/or web push).
- Simple auth (email magic-link or OAuth).

### 3.2 Phase 2 (differentiators)
- **Risk score** to prioritize what to use first (see §5).
- **Waste & savings analytics** (money saved, items wasted, by category).
- Full custom notification scheduling and quiet hours.

### 3.3 Phase 3 (faster input)
- **Barcode scan** → product name/brand lookup (Open Food Facts, UPC DB).
  Note: barcode lookups give product info, **not** expiry — expiry still comes from the
  package or the user.
- **Photo + OCR** to read the printed expiry date (cloud OCR + date parsing/LLM extraction,
  always with a confirm step).

### 3.4 Phase 4 (WhatsApp service)
- Send a **photo of the product/label** to a WhatsApp number → bot extracts product + date,
  confirms with the user, and stores it.
- Reminders delivered as WhatsApp messages; reply to mark used/discarded/snooze.

### 3.5 Later
- Households / sharing (multi-user pantry & medicine cabinet).
- Shopping/restock suggestions; "use it up" recipe hints.
- Locations (fridge, pantry, bathroom, drawer).

---

## 4. Category Defaults (starting point, all editable)

| Category | Default reminder lead time | Default frequency | Notes |
| --- | --- | --- | --- |
| Fresh groceries (produce, dairy, meat) | 2 days before | daily-until-resolved | Short shelf life. |
| Packaged / pantry food | 7 days before | one-time + digest | Longer horizon. |
| Cosmetics / skincare | 14 days before | one-time | Also track *Period After Opening* (PAO, e.g. 6M/12M symbol). |
| Medicine | 30 days before | one-time + reminder near date | Time to consult/replace; sensitive data. |
| Coupons / vouchers | 3 days before | daily-until-resolved | Value lost instantly at expiry. |
| Documents (passport, insurance) | 30 days before | one-time | Optional bonus category. |
| Other | 7 days before | one-time | Generic fallback. |

For opened cosmetics/medicine, effective expiry = `min(printed_expiry, opened_date + PAO)`.

---

## 5. Risk / Priority Model

Purpose: when several items are close to expiring, tell the user what to deal with first.

```
value_at_risk = price × quantity
urgency       = f(days_left)          # rises sharply as days_left → 0
perishability = category weight       # fresh food high, documents low
risk_score    = value_at_risk × urgency × perishability
```

Price and quantity are optional; if missing, fall back to `urgency × perishability`.

---

## 6. Data Model (initial)

- **User**: id, name, contact (email/phone), notification channels, timezone, quiet hours.
- **Category**: id, name, default_lead_days, default_frequency, perishability_weight.
- **Item**: id, user_id, category_id, name, brand, barcode, expiry_date,
  is_best_before (bool), price, currency, quantity, unit, purchase_date, opened_date,
  pao_months, status (`active` / `used` / `discarded` / `expired`), notes, image_url,
  created_at, updated_at.
- **Notification**: id, item_id, channel, scheduled_at, sent_at, status, action_taken.
- **WasteLog** (derived from status changes): item_id, category, outcome
  (`used` vs `wasted`), value, occurred_at — powers analytics.

---

## 7. Architecture

```
[ PWA / WhatsApp ]  →  [ API (REST) ]  →  [ Postgres ]
                             │
                             ├─ [ Scheduler / job queue ]  → notification workers
                             │        (compute notify_date = expiry − lead_days,
                             │         enqueue per chosen frequency)
                             │
                             ├─ [ OCR service ]   (photo → text → date parse/LLM)
                             ├─ [ Barcode lookup ] (Open Food Facts / UPC DB)
                             └─ [ Channels ]      (email, web push, WhatsApp API)
```

**Suggested stack (adjust to team skills):**
- Frontend: React + Next.js (PWA), or plain React + Vite.
- Backend: Node/Express or Python/FastAPI.
- DB: PostgreSQL.
- Scheduler/queue: BullMQ (Node) or Celery/APScheduler (Python), plus a daily cron sweep.
- Notifications: web push (VAPID) + email (Resend/SES); WhatsApp via Meta Cloud API or Twilio.
- OCR: Google Cloud Vision or AWS Textract (+ LLM/regex for date extraction).
- Product data: Open Food Facts (free) for barcodes.

---

## 8. Step-by-Step Roadmap

**Phase 0 — Discovery & setup**
1. Confirm scope, categories, and default lead times with a few real users.
2. Choose stack; scaffold repo, CI, environments, and the data model.
3. Wireframe: Add-item, Dashboard, Item detail, Settings/notifications.

**Phase 1 — MVP**
4. Auth + user profile (timezone, channels).
5. Category defaults seeded in DB.
6. Add / edit / list items (manual entry, optimized for speed).
7. Mark Used / Finished / Discarded.
8. Scheduler computes reminder dates; send email and/or web push.
9. Dashboard: expiring soon / expired, grouped and sorted by urgency.

**Phase 2 — Value & insight**
10. Risk scoring and prioritized view.
11. Notification frequency customization + quiet hours.
12. Waste & savings analytics dashboard.

**Phase 3 — Faster input**
13. Barcode scan + product lookup autofill.
14. Photo upload + OCR expiry extraction with a confirmation step.

**Phase 4 — WhatsApp service**
15. WhatsApp number + webhook; template approvals.
16. Photo intake → OCR → confirm → store.
17. Reminders + quick reply actions (used / discard / snooze) over WhatsApp.

**Phase 5 — Growth & polish**
18. Households / sharing, locations, restock suggestions.
19. Onboarding, empty states, accessibility, performance, launch.

---

## 9. Risks & Mitigations

- **OCR accuracy on messy printed dates** → always confirm extracted date; keep manual fallback; start with a strong date parser + LLM assist.
- **Medicine = sensitive health data** → clear privacy policy, encryption at rest, minimal retention, no unnecessary sharing.
- **WhatsApp API cost & template approval** → budget for per-message cost; get reminder templates approved early; keep PWA push as the free default.
- **Notification fatigue** → smart defaults, digests, quiet hours, and easy snooze.
- **Cold-start entry friction** → obsess over add-item speed; barcode/photo/WhatsApp to reduce typing.

---

## 10. Open Questions (to confirm)

- Single-user first, or households/sharing in the MVP? (Recommend single-user first.)
- Primary launch region / currency / date-format handling?
- Which reminder channel is the default — web push, email, or WhatsApp?
- Is medicine tracking in the MVP, given the added privacy requirements?
- Any must-have integrations (Google/Apple calendar, grocery receipts)?

---

*This is a living document. Update the roadmap and decisions as they are validated with users.*
