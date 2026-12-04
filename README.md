# Khamsa Web

The Khamsa web app: a public business directory, a working member demo (cards, visits, rewards, ledger), and a full business dashboard. Next.js 16 App Router, React 19, Tailwind 4.

This folder is a complete, self-contained repository. It has its own API client, mock dataset, and container build; it does not import anything from the API or mobile repos.

## Two ways to run it

### 1. Real API (default)

Start the `khamsaBE` API on `http://localhost:4000`, then:

```bash
cp .env.example .env.local
npm install
npm run dev
```

Open `http://localhost:3000`. Every screen reads and writes the real database.

### 2. Mock mode (no backend)

```bash
NEXT_PUBLIC_DEMO_MODE=mock npm run dev
```

Mock mode is a complete local implementation of the same contract: seeded businesses, members, points, rewards, and a persisted copy in `localStorage`. Redemptions, earning, adjustments, reward management, and settings all work. Reset from **Business → Settings → Reset demo data**, or clear site data.

Mock mode is what to use for a static/hosted demo. `NEXT_PUBLIC_DEMO_MODE` is compiled into the client bundle, so set it at build time.

## Environment

| Variable | Default | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | `http://localhost:4000` | Browser-facing API base URL |
| `NEXT_PUBLIC_DEMO_MODE` | `false` | Set to `mock` to avoid the API entirely |

Because both values are public and inlined, they must be passed as build args in Docker:

```bash
docker build \
  --build-arg NEXT_PUBLIC_API_URL=https://api.example.com \
  --build-arg NEXT_PUBLIC_DEMO_MODE=false \
  -t khamsa-web .
docker run -p 3000:3000 khamsa-web
```

## Demo accounts

Any phone number works; a new one creates a fresh member. These are the seeded accounts. In API mode with `OTP_DEV_MODE=true`, the login screen receives the code automatically. In mock mode the code is always `123456` (and is prefilled).

| Phone | Name | Lands on |
| --- | --- | --- |
| `+966500000002` | Sara Al-Otaibi | Member home, 3 cards |
| `+966500000003` | Khalid Al-Dosari | Member home |
| `+966500000001` | Omar Al-Harbi | Five Beans Coffee dashboard |
| `+966500000010` | Noura Al-Saud | Glow Studio dashboard |
| `+966500000011` | Faisal Al-Qahtani | Butter & Crumb dashboard |

The login page has one-tap buttons for each.

Useful demo codes for the provider lookup screen (Five Beans Coffee): `SARAFB01` (Sara), `KHALFB01` (Khalid), `LAYLBK02` (Layla). Customers do not have QR codes; they scan the provider's printed QR.

## What is in the app

**Public**

- `/` — landing page with a live card illustration and product story
- `/businesses` — searchable, category-filtered directory
- `/businesses/[slug]` — business profile, rewards, join/redeem actions
- `/visit/[businessId]?qr=...` — the provider QR destination; validates the current QR token, records the signed-in customer's daily visit, returns after sign-in, and automatically joins new customers
- `/login` — phone + OTP demo login with quick accounts

**Member** (`/me`)

- Home: totals, membership cards, closest reward, pending redemptions, recent activity, discovery
- Scan QR (`/me/scan`): scan the provider QR using the camera, upload its image, or paste its link. Camera access requires HTTPS (or localhost) and permission; image decoding happens locally in the browser. Available in both API and mock/demo modes.
- My card: stable member code, visits, automatically unlocked visit prizes, per-business history, redeem rewards
- Activity: full ledger with earn/redeem/adjust filters
- Rewards: every reward across every membership, with availability states

**Business** (`/business`)

- Dashboard: member count, points issued/outstanding, live rewards, recent activity, pending queue, top members
- Scan: look up by 8-character member code, then earn, adjust, or redeem on the spot. Lookups and points earning do not add visits.
- Members: searchable list and a full member detail page with ledger and redemption actions
- Rewards: create, edit, archive, reactivate, stock and points price
- Loyalty: configure visit stamps, the prize wheel, wheel prizes, and visit reward fulfilment
- Loyalty → Visit loyalty QR: download a printable PNG using the business's immutable ID and current QR token. **Refresh QR code → Confirm refresh** generates a new QR and invalidates all previous links/images; replace old printed copies afterward. Reloading or renaming the business does not change the QR. Customers scan it and sign in to record one visit per business per Saudi calendar day (`Asia/Riyadh`). Refreshing does not reset this limit or remove visits/prizes already earned. Reaching the visit target automatically reserves a visit prize for staff to fulfil. Generate the QR on the public deployment, not localhost.
- Redemptions: pending/fulfilled/cancelled queue with fulfil action
- Transactions: filtered ledger with CSV export
- Settings: public profile, earn rate, public page link, account info, demo reset

A business owner can switch to the member view at any time; owning a business does not remove member capabilities. This mirrors the API's capability model.

**Admin** (`/admin`)

- Overview, users, businesses, rewards, and loyalty programs
- Business details: view activity and manage that business's rewards, visit stamps, and prize wheel settings. Wheel prizes are managed in the business dashboard.
- Real API mode requires a backend that supports loyalty fields in `PATCH /admin/businesses/:businessId` and the `businessId` filter on `GET /admin/rewards`.

Daily visits require the updated backend and the nullable `Membership.lastVisitAt` and `Business.visitQrToken` database columns. Apply the backend schema with `npm run db:push` before deploying these routes. Old tokenless QR images must be replaced. A current QR link can still be saved or shared until refreshed: the daily limit prevents repeated same-day visits, but scanning alone does not prove physical presence.

## Architecture

```
src/
  app/                 App Router routes (public, /me, /business)
  components/          UI primitives, shell, cards, QR, rows
  lib/
    types.ts           API response types
    client-types.ts    DataClient interface
    api.ts             fetch client for khamsaBE
    mock.ts            full local implementation + seed
    client.ts          picks api or mock from NEXT_PUBLIC_DEMO_MODE
    session.tsx        token in localStorage, /auth/me hydration
    use-async.ts       small request state helper
    format.ts          dates, points, categories, class names
```

The UI never talks to `fetch` directly. `api.ts` and `mock.ts` implement the same `DataClient`, so a screen behaves identically in both modes. Member and business layouts gate on the session and redirect to `/login`; the business layout shows a create-business form when the signed-in user owns none.

Static media lives in `public/assets/images/` and `public/assets/sounds/`, served at `/assets/images/` and `/assets/sounds/`. The sounds folder is ready for audio files; none are currently included.

App icons use the supplied Khamsa logo: `public/assets/images/icon.png` (512px browser icon) and `public/assets/images/apple-icon.png` (180px Apple home-screen icon), configured in the root layout metadata.
The shared `Brand` and `BrandMark` components use the app image in page headers, navigation, and footers. Business and membership cards instead display the business's logo (or category icon when unset) at 64px and its optional banner image. Configure both image URLs in **Business → Settings**; failed images show an explicit loading error. The landing demo card uses Five Beans Coffee's current branding.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build (standalone output) |
| `npm start` | Serve the production build |
| `npm run typecheck` | TypeScript, no emit |
| `node --experimental-strip-types --test scripts/visit-qr.test.mjs` | Scanner URL validation regressions (Node 22+) |

The Dockerfile builds a standalone Next server on Node 22 and serves it on port `3000`.

## Notes for a real deployment

- Web auth is intentionally a demo: the code is displayed on screen because no SMS/WhatsApp provider is connected yet. The API already supports real OTP delivery; only the sender is missing.
- This app has no server-side secrets. All configuration is public and compile-time.
- The mock dataset is per-browser. It is ideal for a linkable demo, not for multi-user testing.
- For a hosted static demo, build with `NEXT_PUBLIC_DEMO_MODE=mock`; no API or database is needed.
