# Expiry Tracker (Simple, Local)

A single-page app to track expiry / best-before dates for groceries, cosmetics,
medicine, coupons, and anything else. No accounts, no server, no build step.
Everything is stored **locally in your browser**.

## How to run

### Easiest: just open it
Double-click `index.html` — it opens in your browser and works immediately.

> Note: opening via `file://` works for adding/listing items. Browser notifications
> and "install to home screen" only work when the files are *served* (see below).

### Recommended: serve locally (enables notifications + install)
From this folder, run any one of these, then open the printed URL (usually
http://localhost:8000):

```bash
# Python 3
python3 -m http.server 8000

# Node (if you have it)
npx serve .
```

## Features

- **Add items:** category, name, expiry date (required); best-before, price, quantity (optional)
- **Home list:** active items sorted by risk (price × urgency), color-coded by how soon they expire
- **Active / Used up tabs:** mark items as used up, move them back, or delete
- **Category reminder defaults:**
  - Medicine: 90, 30, 14, 7, 3, 1 days before
  - Grocery: 7, 3, 1 days
  - Cosmetic: 30, 14, 7 days
  - Coupon: 14, 7, 3, 1 days
  - Other: 14, 7, 3 days
- **Settings:** customize reminder days per category, choose reminder hour, enable browser notifications
- **Works offline** and can be installed to your phone/desktop home screen (when served)

## Files

| File | Purpose |
|------|---------|
| `index.html` | UI and styles |
| `app.js` | All logic + localStorage persistence |
| `manifest.webmanifest` | PWA manifest (installability) |
| `sw.js` | Service worker (offline caching) |
| `icon.svg` | App icon |

## Data & privacy

All data lives in your browser's `localStorage` on this device only. Clearing your
browser data (or using "Erase all data" in Settings) removes it. Nothing is uploaded.

## Disclaimer

This is a reminder tool only. Follow proper disposal guidance for expired medicine
and standard food-safety rules.
