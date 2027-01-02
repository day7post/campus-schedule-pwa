# campus-schedule-pwa 📅

**[Live demo](https://day7post.github.io/campus-schedule-pwa/) · Fictional data only, demo passphrase: `demo1234`.**

Put your timetable and exams on your phone home screen: tap the icon to view, works offline, and nobody who opens the URL can see your schedule.

A zero-dependency, offline-first PWA template for college students. Data is encrypted with AES-256-GCM (PBKDF2-derived key) before deployment, so the server holds only ciphertext. Opening the URL shows a passphrase prompt first; decryption happens only on your own phone. Works on Cloudflare Pages, GitHub Pages, Netlify, or any static host.

## Why this exists

- The academic system requires login every time and loads slowly;
- Timetable screenshots are hard to find and must be re-taken when classes change;
- Third-party timetable apps require registration, permissions, and upload your schedule to their servers;
- A plain webpage schedule leaks exam time and location to anyone with the link.

This template solves it: **encrypt locally, deploy the ciphertext**.

## Features

- 📱 **Home screen icon** — PWA, add to home screen, fullscreen like a native app
- ✈️ **Offline-first** — Service Worker cache, opens without network
- 🔄 **Auto update** — Network-first for data; re-deploy and phones pull the new version
- 🔐 **Passphrase encryption** — AES-256-GCM + PBKDF2 (200k iterations), ciphertext deployed, decrypted locally
- 🪶 **Zero dependencies** — pure HTML/CSS/JS, no build step, under 50 KB
- 🌗 **Dark mode** — follows system appearance
- 🖥️ **Any static host** — Cloudflare Pages / GitHub Pages / Netlify / your own server

## Quick start (try the demo first)

The repo ships with fictional sample data (a fictional university). Demo passphrase: **`demo1234`**.

```bash
git clone https://github.com/day7post/campus-schedule-pwa.git
cd campus-schedule-pwa
npm install
npm test
```

Preview locally (needs a local server because Service Worker and fetch do not work on `file://`):

```bash
npx serve .
```

## Project structure

campus-schedule-pwa/
  index.html          # Entry point (password lock + PWA shell)
  css/style.css       # Styles (dark/light, iOS-style)
  js/crypto.js        # Decrypt: PBKDF2 + AES-256-GCM
  js/app.js           # Render: exams, timetable, plan, checklist
  sw.js               # Service Worker (offline cache)
  manifest.webmanifest # PWA manifest
  data.enc.json       # Encrypted schedule data (deploy this)
  data.example.json   # Example plaintext data
  tools/encrypt-data.mjs # Encrypt data.json -> data.enc.json
  tests/              # Vitest unit tests
  .github/workflows/ci.yml   # CI: test + lint (ubuntu + windows)
  .github/workflows/pages.yml # Deploy to GitHub Pages
  LICENSE             # MIT
  README.md           # this file

## Encrypt your own data

Prepare `data.json` (see `data.example.json` for the schema), then:

```bash
SCHEDULE_PASSPHRASE=your-passphrase node tools/encrypt-data.mjs data.json
```

Commit and push `data.enc.json`. Do **not** commit `data.json` or the passphrase.

## CI

GitHub Actions runs on every push/PR to `main`:
- `test` — vitest on ubuntu-latest and windows-latest
- `lint` — eslint on js/, sw.js, tools/

All GitHub Actions use SHA-pinned versions for supply-chain integrity.

## Accessibility

- Password lock is an ARIA dialog (aria-modal)
- Tabs use role="tablist" / role="tab" with aria-selected
- Checklist buttons have aria-label for toggle state
- Focus-visible outlines for keyboard navigation
- High-contrast colors follow system dark/light mode

## License

MIT. See LICENSE.

## Privacy statement

This template does not collect or transmit any data. Your schedule is encrypted client-side before deployment; the passphrase never leaves your phone.

---

中文说明: README.zh-CN.md
