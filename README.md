# Bechedaw.com - Client

Next.js 16 (App Router) front end for **Bechedaw.com**, a community buy-and-sell
marketplace in Bangladesh. Buyers browse admin-approved listings, pay through
Stripe Checkout, track orders and leave verified reviews; sellers manage listings,
fulfil orders and read their reviews; admins moderate the catalogue and sellers;
and everyone can ask the Gemini-powered shopping assistant for live listings.

The Express/MongoDB API lives in the sibling repository
(`Assignment-10-server`, `http://localhost:5000/api`). This app owns authentication
(BetterAuth) and renders every page with Server Components, hydrating only the
interactive islands.

## Tech stack

| Area | Choice |
| --- | --- |
| Framework | Next.js 16.5 (App Router, React Compiler enabled, Turbopack) |
| Language | TypeScript (strict), React 19.3 |
| Styling | Tailwind CSS v4, shadcn/ui primitives on Radix UI, `cn` helper |
| Motion | `motion/react` with shared variants in `src/lib/motion.ts` |
| Auth | BetterAuth 1.7 (MongoDB adapter, email + password, JWT plugin) |
| Forms | react-hook-form + `@hookform/resolvers` + Zod 4 |
| Icons / toasts | lucide-react, sonner |

## Getting started

1. Start the API server first (see `../Bechedaw server/README.md`) so it listens on
   `http://localhost:5000/api`.
2. Copy `.env.example` to `.env.local` and fill in your own values.
3. Install and run:

```bash
npm install
npm run dev          # http://localhost:3000
```

### Environment variables

| Variable | Required | Notes |
| --- | --- | --- |
| `BETTER_AUTH_SECRET` | yes | Random secret, 32+ characters; signs sessions and JWTs |
| `BETTER_AUTH_URL` | yes | Public base URL of this app (default `http://localhost:3000`); must match the server's `BETTER_AUTH_URL` |
| `MONGODB_URI` | yes | MongoDB connection string; same database/cluster as the server |
| `NEXT_PUBLIC_APP_URL` | yes | Base URL used by the browser auth client and copy links |
| `NEXT_PUBLIC_API_URL` | yes | Express API base, e.g. `http://localhost:5000/api` |

Never commit `.env.local`. `.env.example` only contains placeholders.

### Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the dev server (Turbopack) |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint (`eslint-config-next`) |

Type-checking is done with `npx tsc --noEmit`.

## Features

- **Public catalogue:** home page with hero, category tiles and featured listings;
  `/listings` with search, category, price range, condition, location, featured
  filter and sorting; listing detail with gallery, seller card, "What buyers say"
  reviews and related items. Only `approved` / `active` listings are ever shown.
- **AI shopping assistant (`/assistant`):** free-form chat that posts to
  `POST /api/assistant` and renders the model's reply, up to four live listings as
  cards and up to three clickable follow-up questions. Includes starter prompts,
  a "Searching live listings" state, retry on failed turns, a 500-character
  counter and a "New chat" reset. History is capped at the last 8 messages and
  never includes the greeting or error bubbles.
- **Verified reviews:**
  - Buyers with a **paid + delivered** order open a review dialog from
    "My Orders" (accessible star radio group, comment counter and inline errors),
    leave one review per order and see it inline afterwards.
  - Listing pages and public seller shops (`/sellers/[id]`) show rating
    summaries (average, count and 1-5 star distribution) and verified review
    cards. Shop reviews are paginated with link-based `?page=N#reviews` paging.
  - Approved sellers get a `/dashboard/seller/reviews` inbox with average rating,
    verified/5-star/low-rating stats, the rating breakdown and paged reviews.
- **Authentication:** `/login` and `/register` backed by BetterAuth. Registration
  allows only `user` or `seller`; sellers start with `sellerStatus: "pending"`.
  The password policy (min 6 chars, at least one uppercase and one lowercase
  letter) is enforced in the UI and in BetterAuth hooks, and forged role/seller
  fields are normalised server-side in `databaseHooks.user.create.before`.
- **Buyer dashboard:** overview, order history with status tabs and pagination,
  cancel / resume unpaid checkouts, checkout success and cancel pages, and profile
  settings.
- **Seller dashboard:** overview, listing management (create, edit, delete) with
  moderation states, order fulfilment queue (mark shipped with an optional
  handover note, then delivered), reviews inbox and profile settings. Sellers who
  are pending or rejected see a locked panel and can check their application via
  `/become-seller`.
- **Admin dashboard:** stats, listing moderation, seller approval/rejection,
  order oversight (detail dialog) and Stripe refunds.
- **Checkout:** Stripe Checkout redirect in BDT with confirm-on-return fallback
  and clear cancelled/failed states.
- **Editorial pages:** `/about`, `/categories`, `/contact` and `/become-seller`.

## Routes

| Area | Paths |
| --- | --- |
| Public | `/`, `/about`, `/categories`, `/contact`, `/listings`, `/listings/[id]`, `/sellers/[id]`, `/assistant`, `/become-seller` |
| Checkout | `/checkout/success`, `/checkout/cancel` |
| Auth | `/login`, `/register`, `/api/auth/[...all]` (BetterAuth handler) |
| Buyer | `/dashboard`, `/dashboard/user`, `/dashboard/user/orders`, `/dashboard/profile` |
| Seller | `/dashboard/seller`, `/dashboard/seller/listings`, `/dashboard/seller/listings/new`, `/dashboard/seller/listings/[id]/edit`, `/dashboard/seller/orders`, `/dashboard/seller/reviews` |
| Admin | `/dashboard/admin`, `/dashboard/admin/listings`, `/dashboard/admin/sellers`, `/dashboard/admin/orders` |

Dashboard pages are Server Components that call `requireRole(...)` from
`src/lib/dashboard.ts` and redirect unauthenticated or wrong-role visitors to
`/login?next=...`. Client islands then call the Express API through `authFetch`
(`src/lib/dashboard-api.ts`), which attaches a short-lived BetterAuth JWT as
`Authorization: Bearer <token>`. Public pages fetch through `src/lib/api-server.ts`
using `NEXT_PUBLIC_API_URL`.

## Design system

The palette is defined as Tailwind v4 theme tokens in `src/app/globals.css`:

| Token | Value | Use |
| --- | --- | --- |
| `brand-plum` | `#24132F` | Primary text, buttons, dark surfaces |
| `brand-violet` | `#7045A3` | Links, accents, focus rings |
| `brand-lime` | `#C8F169` | Highlights, badges, verified accents |
| `brand-cream` | `#F8F5EF` | Page background |
| `brand-surface` | `#FFFFFF` | Cards and panels |
| `brand-muted` | `#716879` | Secondary text |
| `brand-border` | `#E8E1EB` | Hairlines and borders |

Typography pairs Bricolage Grotesque (display) with DM Sans (body) and Geist Mono
for labels. Motion lives in `src/lib/motion.ts` (durations, easing, `revealUp`,
`staggerContainer`, `fadeUpSmall`, card hover and drawer variants) and animates
only transform/opacity; all motion respects `prefers-reduced-motion`. Radix
primitives and custom controls keep visible focus rings, ARIA roles and keyboard
support (for example the review dialog's star radio group and the assistant's
`role="log"` conversation).

## Project structure

```
src/
  app/                     App Router pages, layouts, globals.css and /api/auth
    (auth)/                Login and register
    (dashboard)/dashboard/ Role-guarded buyer, seller and admin dashboards
    listings/, sellers/, assistant/, checkout/, ...
  components/
    assistant/             Assistant chat island (messages, listings, follow-ups)
    auth/                  Login / register / seller application forms
    checkout/, orders/     Checkout dialog and pages, buyer orders, review dialog
    dashboard/             Dashboard shell, nav, shared header, stats, pagination
    home/, layout/, motion/, brand/, ui/   Marketing sections, header/footer, shadcn/ui
    listings/              Listing card, grid, filters, gallery, buy button
    reviews/               Star rating, rating summary panel, review card, listing reviews
    seller/, admin/        Listing form, orders, reviews inbox, moderation tables
  lib/
    auth.ts, auth-client.ts, mongodb.ts      BetterAuth server config + browser client
    api.ts, api-server.ts, dashboard-api.ts  API clients and payload normalisers
    reviews.ts, dashboard.ts, format.ts      Review types, role guards, formatters
    motion.ts, listings-params.ts, utils.ts  Motion variants, URL state helpers, cn
```

## Notes

- `next.config.ts` enables `reactCompiler`, treats `mongodb` as a server external
  package and leaves images unoptimized so arbitrary seller image URLs work.
- `AGENTS.md` is maintained by `next dev`; keep it committed with your changes.
- All secrets stay in `.env.local` (git-ignored) and server-side code. API keys
  for Stripe and Gemini belong to the server repository, never to this client.
