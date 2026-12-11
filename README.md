# Build Your Own Codi

Avatar generator for **Codi**, Coder's astronaut mascot. Visitors name their Codi, pick a flag, a helmet expression and colors, sign in to unlock perks, download a share card, and install Coder to get a booth QR code.

Migrated from Lovable to a plain Vite + React app so it can be developed in a Coder workspace and hosted anywhere static.

## Features

- **Builder:** name, 9 flags (drawn as SVG so they look the same on every OS), 6 helmet expressions, body/trim colors and presets.
- **Live avatar:** SVG Codi with Veteran cape, Champion cape + aura, and Neon Visor unlocks.
- **Download PNG:** 1080x1080 share card rendered in the browser (avatar, name, Coder logo).
- **Share:** X and LinkedIn share links, plus a personal referral link (a hash, never the email).
- **Perks / tiers:** 1 = signed up, 2 = returning or installed Coder (Neon Visor), 3 = 3+ events (Champion).
- **Install Coder:** opens the install docs and shows a booth QR code.
- **Mission Control:** members, new vs. repeat, flag heatmap, sign-ups by event, installs, downloads, shares, reset.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
# or
./serve.sh
```

In the Coder workspace the dev server is on port 3000, which the Coder Prototypes template exposes as a preview app.

## Configure

Copy `.env.example` to `.env`:

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_CURRENT_EVENT` | `KubeCon 2026` | Event new sign-ups are recorded against. Change it per event; anyone who signed up at an earlier event gets the Veteran cape. |
| `VITE_INSTALL_URL` | `https://coder.com/docs/install` | Where INSTALL CODER sends people. |

## Deploy

**GitHub Pages** (what this repo uses):

```bash
BASE_PATH=/codi-avatar-generator/ npm run deploy   # builds and pushes dist/ to the gh-pages branch
```

**Anywhere else** (Vercel, Netlify, S3, Cloudflare Pages): `npm run build` and serve `dist/`. Routing uses hash history, so no rewrite rules are needed.

## Data and limits

Like the Lovable prototype, all members, sessions and analytics live in the browser's `localStorage` (`src/lib/codi-store.ts`):

- Mission Control only sees activity from the same browser, which works for a single booth kiosk but not across devices.
- Sign-in is email only, with no verification. "Continue with GitHub" is still a mock.

To share data across devices, replace the functions in `src/lib/codi-store.ts` with API calls (Supabase, Firebase or a small backend). The UI only talks to that module.

## Project layout

```
src/
  routes/index.tsx           # the builder page (ported from Lovable)
  routes/__root.tsx
  components/CodiAvatar.tsx  # SVG Codi, SVG flags, PNG export
  lib/codi-store.ts          # members, session, tiers, referrals, analytics
  styles.css                 # Tailwind v4 theme (dark, neon)
```
