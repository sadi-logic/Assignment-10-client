# Bechedaw.com - Client

Next.js 16 (App Router) front end for **Bechedaw.com**, a community buy-and-sell
marketplace in Bangladesh. Visitors browse admin-approved listings, ask the
Gemini-powered shopping assistant for live picks, and pay through Stripe Checkout.
Signed-in members get role-based dashboards: buyers track orders, wishlist items,
reviews and payments; sellers manage listings, sales and purchases; admins moderate
users, sellers, listings, categories, orders, transactions and reviews - all with
charts backed by MongoDB aggregation pipelines.

- **Repository:** <https://github.com/sadi-logic/Assignment-10-client>
- **Live site URL:** _to be added after the Vercel deployment_ (see [Deploying to Vercel](#deploying-to-vercel); locally `http://localhost:3000`)
- **API repository:** <https://github.com/sadi-logic/Assignment-10-server> (local API: `http://localhost:5000/api`)

This app owns authentication (BetterAuth) and renders every page with Server
Components, hydrating only the interactive islands. The Express/MongoDB API lives in
the sibling repository (`Bechedaw server`).

## Tech stack

| Area | Choice |
| --- | --- |
| Framework | Next.js 16.5 (App Router, React Compiler enabled, Turbopack) |
| Language | TypeScript (strict), React 19.3 |
| Styling | Tailwind CSS v4, shadcn/ui primitives on Radix UI, `cn` helper |
| Charts | Recharts through the shadcn `ChartContainer` wrapper (`src/components/ui/chart.tsx`) |
| Motion | `motion/react` with shared variants in `src/lib/motion.ts` |
| Auth | BetterAuth 1.7 (MongoDB adapter, email + password, JWT plugin) |
| Forms | react-hook-form + `@hookform/resolvers` + Zod 4 |
| Icons / toasts | lucide-react, sonner |

## Getting started

1. Start the API server first (see `../Bechedaw server/README.md`) so it listens on
   `http://localhost:5000/api`, and make sure MongoDB is reachable.
2. Copy `.env.example` to `.env.local` and fill in your own values.
3. Install and run:

```bash
npm install
npm run dev          # http://localhost:3000
```

To populate categories, the demo accounts and sample listings, run `npm run seed` in
the `Bechedaw server` folder while this client is running (BetterAuth creates the
demo accounts through `/api/auth/sign-up/email`).

### Environment variables

| Variable | Required | Notes |
| --- | --- | --- |
| `BETTER_AUTH_SECRET` | yes | Random secret, 32+ characters; signs sessions and JWTs |
| `BETTER_AUTH_URL` | yes | Public base URL of this app (default `http://localhost:3000`); must match the server's `BETTER_AUTH_URL` |
| `MONGODB_URI` | yes | MongoDB connection string; same database/cluster as the server |
| `NEXT_PUBLIC_APP_URL` | yes | Base URL used by the browser auth client and copy links |
| `NEXT_PUBLIC_API_URL` | yes | Express API base, e.g. `http://localhost:5000/api` |

Never commit `.env.local`. `.env.example` only contains placeholders. Cloudinary,
Stripe and Gemini credentials belong to the server repository, never to this client.

### Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the dev server (Turbopack) |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint (`eslint-config-next`) |

Type-checking is done with `npx tsc --noEmit`.

## Test accounts

Created by the server's `npm run seed` (see the server README). All three roles can be
tested end to end with these accounts.

| Role | Email | Password | Where they land after login |
| --- | --- | --- | --- |
| Buyer | `buyer@bechedaw.test` | `BechedawBuyer1` | `/dashboard/user` (orders, wishlist, reviews, payments, become a seller, profile) |
| Seller | `seller@bechedaw.test` | `BechedawSeller1` | `/dashboard/seller` (listings, My Sales, My Purchases, reviews, payments, profile) |
| Admin | value of `ADMIN_EMAIL` in `Bechedaw server/.env` | value of `ADMIN_PASSWORD` in `Bechedaw server/.env` | `/dashboard/admin` (users, sellers, listings, categories, orders, transactions, reviews, profile) |

The real admin credentials are kept out of the repository. To sign in as a specific
role directly, open `/login?next=/dashboard/user`, `/login?next=/dashboard/seller` or
`/login?next=/dashboard/admin`; dashboard links in the app always preserve `?next=`.
Signing in from a plain `/login` visit lands on the home page, where the avatar menu
links to the signed-in user's dashboard. Wrong-role visits to a dashboard are sent to
`/unauthorized`.

## Features

### Public site

- **Home page:** hero, category tiles, featured listings and a "What our community
  says" testimonials section that is rendered only when real reviews exist
  (`GET /api/reviews/testimonials`; nothing is hard-coded and the section stays hidden
  while there are no qualifying reviews).
- **Catalogue:** `/listings` with search, category, price range, condition, location,
  featured filter and sorting; listing detail with gallery, seller card, verified
  reviews (average, count, 1-5 star distribution) and related items. Only `approved` /
  `active` listings are ever shown.
- **AI shopping assistant (`/assistant`):** free-form chat that posts to
  `POST /api/assistant` and renders the model's reply, up to four live listings as
  cards and up to three clickable follow-up questions. Includes starter prompts, a
  "Searching live listings" state, retry on failed turns, a 500-character counter and
  a "New chat" reset. History is capped at the last 8 messages and never includes the
  greeting or error bubbles.
- **Editorial pages:** `/about`, `/categories`, `/contact`, `/terms` (Terms &
  Conditions, linked from the footer and referenced on the register form) and
  `/become-seller`.
- **Header & footer:** header with search, notifications bell and account menu (or
  Log in / Create account links that carry the current `?next=` path); the avatar uses
  `profileImage || image`. Footer includes the Terms link and a newsletter form with
  client-side email validation and a confirmation message (the list provider is not
  wired up yet - it is UI only).
- **Notifications:** signed-in members get a bell with an unread badge, a panel that
  lists notifications, "Mark all read" and Escape-to-close; on mobile the same bell
  is available inline inside the menu.

### Authentication

- `/login` and `/register` backed by BetterAuth (email + password) with safe `?next=`
  redirect handling (`src/lib/auth-redirect.ts` rejects off-site targets and auth
  loops). Registration collects name, email, password + confirmation, a Buy/Sell role
  choice and an optional profile photo URL, and links to the Terms page. After
  signing up, sellers land on `/become-seller` (to submit their shop application) and
  buyers land on the home page - or on the safe `?next=` target when one was given.
- Registration allows only `user` (Buy) or `seller` (Sell); sellers start with
  `sellerStatus: "pending"`. The password policy (min 6 chars, at least one uppercase
  and one lowercase letter) is enforced in the UI and in BetterAuth hooks, and forged
  role/seller fields are normalised server-side in `databaseHooks.user.create.before`.
- The BetterAuth `before` hook rejects any `/update-user` call that tries to change
  `role` or `sellerStatus`.
- Profile saves refresh the session so the header name/avatar update immediately;
  signing out clears the persisted wishlist state and sends the visitor home.

### Buyer experience (`user` role, sellers can buy too)

- **Overview** (`/dashboard/user`, alias `/dashboard`): welcome header, stat cards
  (orders, spend, wishlist count, reviews) and charts (spending trend, order status
  mix) from `GET /api/analytics/buyer`.
- **My Orders** (`/dashboard/user/orders`): status tabs, search/pagination, order
  detail (`/dashboard/user/orders/[id]`) with receipt download, cancel unpaid
  checkouts, resume checkout and confirm delivery once the seller has shipped the
  paid order, then leave one verified review from the order.
- **Wishlist** (`/dashboard/user/wishlist`): heart any listing from the catalogue or
  listing page; saved items are persisted for signed-in members through
  `GET/POST/DELETE /api/wishlist` and re-synced after sign-in.
- **Reviews** (`/dashboard/user/reviews`): every review written with rating summary
  and linked listings.
- **Payments** (`/dashboard/user/payments`): payment history rows plus summary
  metrics from `GET /api/payments/mine`.
- **Become a seller** (`/become-seller`): application form with business name,
  description and a private NID / business document upload; shows application status
  (pending / approved / rejected with reason) and lets rejected applicants resubmit.
- **Profile settings** (`/dashboard/profile`): name, phone, address and a real
  profile photo upload (Cloudinary through `POST /api/uploads/avatar`) that is saved
  with "Save changes".

### Seller experience (`seller` role with `sellerStatus: "approved"`)

- **Overview** (`/dashboard/seller`): listing/order/revenue stats and pending
  shipments, a monthly revenue trend chart, listing status distribution, popular
  categories and recent orders from `GET /api/analytics/seller`.
- **My Listings** (`/dashboard/seller/listings`): moderation states (pending,
  approved/live, rejected with reason, sold, removed), create (`/listings/new`) and
  edit (`/listings/[id]/edit`) forms with up to six listing photos uploaded to
  Cloudinary (`POST /api/uploads/listing`), cover photo selection, removal and
  image upload validation (JPG/PNG/WebP, max 4 MB). Edits re-enter moderation.
- **My Sales** (`/dashboard/seller/sales`): paid orders queue with status tabs; mark
  orders shipped (optional handover note) and delivered, with buyer/shipping details.
  The legacy `/dashboard/seller/orders` route redirects here.
- **My Purchases** (`/dashboard/seller/purchases`): the full buyer order experience
  (list, detail at `/dashboard/seller/purchases/[id]`, deliver, review, receipt) for
  sellers who buy from other shops; own listings cannot be bought.
- **Reviews** (`/dashboard/seller/reviews`): reviews left for the shop with average
  rating and rating breakdown.
- **Payments** (`/dashboard/seller/payments`): sales payment history plus summary
  metrics from `GET /api/payments/seller`.
- **Profile settings:** shared profile page, including the business name and
  description fields for sellers.

### Admin experience (`admin` role)

- **Overview** (`/dashboard/admin`): platform KPI cards (members, revenue, orders,
  pending seller applications) and five charts - monthly revenue, monthly orders,
  monthly listings, listing status, order status, popular categories, seller
  application funnel - plus top sellers, payments summary, pending seller/listing
  queues and recent orders, all from `GET /api/analytics/admin` and the admin queues.
- **Users** (`/dashboard/admin/users`): search, role filter and pagination; member
  detail dialog with ban/unban and promote-to-admin actions.
- **Sellers** (`/dashboard/admin/sellers`): applications queue with status tabs;
  application detail with business info, NID / business text or a "View document"
  action that requests a 5-minute signed Cloudinary link
  (`GET /api/admin/sellers/:userId/document`) and shows the expiry in the UI;
  approve/reject and suspend/unsuspend/ban/unban seller access.
- **Moderate Listings** (`/dashboard/admin/listings`): status tabs and listing detail
  with approve, reject (with reason), feature/unfeature and remove.
- **Categories** (`/dashboard/admin/categories`): create, edit (name, slug,
  description, icon, active state) and delete categories; categories that still have
  listings are protected from deletion.
- **Orders** (`/dashboard/admin/orders`): search, status filter and date-range filter,
  order detail and full Stripe refunds.
- **Transactions** (`/dashboard/admin/transactions`): payment ledger with status,
  search and date filters plus summary cards.
- **Reviews** (`/dashboard/admin/reviews`): search, paginate and delete abusive
  reviews.
- **Profile settings:** shared profile page.
- **Sidebar/header links:** every admin page is reachable from the admin sidebar;
  the header's user menu and mobile menu include the dashboard entry for the role.

### Uploads (Cloudinary)

- Profile photo, listing photos and the seller verification document are all
  uploaded as multipart `FormData` to the API (`/api/uploads/avatar`,
  `/api/uploads/listing`, `/api/uploads/document`), not stored as URLs typed by the
  user. The client never sends an arbitrary image URL for these fields.
- Client-side checks: per-file type (images only) and size (max 4 MB), inline error
  messages, upload progress states and disabled controls while uploading.
- `authFetch` omits the JSON `Content-Type` for `FormData` bodies and attaches the
  BetterAuth bearer token; if the server has no Cloudinary credentials yet the
  inline error shows the API's setup message instead of failing silently.
- Seller documents are private: the API only returns `"Uploaded document"` +
  `documentUploaded`, and the signed link for admins is fetched on demand, never
  embedded in page data.

### Design & accessibility

- Palette tokens in `src/app/globals.css`: `brand-plum` `#24132F` (primary),
  `brand-violet` `#7045A3` (secondary), `brand-lime` `#C8F169` (accent), `brand-cream`
  `#F8F5EF` (background), `brand-surface` `#FFFFFF`, `brand-muted` `#716879`,
  `brand-border` `#E8E1EB`.
- Typography pairs Bricolage Grotesque (display) with DM Sans (body) and Geist Mono
  for labels.
- Motion lives in `src/lib/motion.ts` (durations, easing, `revealUp`,
  `staggerContainer`, `fadeUpSmall`, card hover and drawer variants) and animates only
  transform/opacity; all motion respects `prefers-reduced-motion`.
- Radix primitives and custom controls keep visible focus rings, ARIA roles and
  keyboard support (dialogs, star radio groups, the assistant's `role="log"`
  conversation, accessible notification bell).
- Dashboards and new pages include loading skeletons, empty states and error states
  with retry; layouts are responsive down to 390px with no horizontal overflow.

## Routes

| Area | Paths |
| --- | --- |
| Public | `/`, `/about`, `/terms`, `/categories`, `/contact`, `/listings`, `/listings/[id]`, `/sellers/[id]`, `/assistant`, `/become-seller`, `/unauthorized` |
| Checkout | `/checkout/success`, `/checkout/cancel` |
| Auth | `/login`, `/register`, `/api/auth/[...all]` (BetterAuth handler, including `/api/auth/jwks`) |
| Buyer | `/dashboard` (redirects to role home), `/dashboard/user`, `/dashboard/user/orders`, `/dashboard/user/orders/[id]`, `/dashboard/user/wishlist`, `/dashboard/user/reviews`, `/dashboard/user/payments` |
| Seller | `/dashboard/seller`, `/dashboard/seller/listings`, `/dashboard/seller/listings/new`, `/dashboard/seller/listings/[id]/edit`, `/dashboard/seller/sales`, `/dashboard/seller/purchases`, `/dashboard/seller/purchases/[id]`, `/dashboard/seller/reviews`, `/dashboard/seller/payments`, `/dashboard/seller/orders` (redirects to `/sales`) |
| Admin | `/dashboard/admin`, `/dashboard/admin/users`, `/dashboard/admin/sellers`, `/dashboard/admin/listings`, `/dashboard/admin/categories`, `/dashboard/admin/orders`, `/dashboard/admin/transactions`, `/dashboard/admin/reviews` |
| Shared | `/dashboard/profile` |

Dashboard pages are Server Components that call `requireRole(...)` / `requireUser(...)`
from `src/lib/dashboard.ts` and redirect guests to `/login?next=...` and wrong-role
visitors to `/unauthorized`. Client islands then call the Express API through
`authFetch` (`src/lib/dashboard-api.ts`), which attaches a short-lived BetterAuth JWT
as `Authorization: Bearer <token>` and normalises every payload. Public pages fetch
through `src/lib/api-server.ts` using `NEXT_PUBLIC_API_URL`.

## Deploying to Vercel

1. Push this repository to GitHub and import it at <https://vercel.com/new>; Vercel
   auto-detects Next.js (build command `npm run build`).
2. Add the environment variables from the table above to the Vercel project:
   - `BETTER_AUTH_SECRET` - 32+ random characters
   - `BETTER_AUTH_URL=https://<your-client>.vercel.app`
   - `NEXT_PUBLIC_APP_URL=https://<your-client>.vercel.app`
   - `MONGODB_URI` - the same database the API uses
   - `NEXT_PUBLIC_API_URL=https://<your-server>.vercel.app/api`
3. Deploy the API project first (or at the same time) from the server repository, then
   set `BETTER_AUTH_URL` and `CLIENT_URL` in the server project to this client's URL so
   JWKS verification and CORS work.
4. Deploy this app and open the live URL. In Stripe, point the webhook at
   `https://<your-server>.vercel.app/api/payments/webhook`.
5. Seed the database once with `npm run seed` in the server folder (client and API
   reachable at their deployed URLs), then update the live URL placeholders at the
   top of both READMEs.

## npm packages

**Runtime dependencies**

| Package | Why it is used |
| --- | --- |
| `next`, `react`, `react-dom` | App Router framework, Server Components and React 19 |
| `better-auth` | Authentication (email + password, MongoDB adapter, JWT plugin) |
| `mongodb` | MongoDB driver used by the BetterAuth adapter and `jwks` storage |
| `recharts` | Chart primitives behind the shadcn chart wrapper used on all dashboards |
| `motion` | `motion/react` animations (reduced-motion aware) |
| `radix-ui` | Accessible primitives (dialogs, dropdowns, tabs, popovers...) styled as shadcn/ui |
| `lucide-react` | Icon set |
| `sonner` | Toast notifications |
| `react-hook-form`, `@hookform/resolvers`, `zod` | Form state and schema validation |
| `class-variance-authority`, `clsx`, `tailwind-merge` | shadcn/ui variants and the `cn` helper |
| `next-themes`, `tw-animate-css`, `shadcn` | Theme plumbing, animation utilities and the shadcn CLI |
| `cn` | Small class-name helper kept for compatibility |

**Dev dependencies**

| Package | Why it is used |
| --- | --- |
| `typescript`, `@types/node`, `@types/react`, `@types/react-dom` | TypeScript and type definitions |
| `tailwindcss`, `@tailwindcss/turbopack` | Tailwind CSS v4 with the Turbopack loader |
| `babel-plugin-react-compiler` | React Compiler support in Next.js |
| `eslint`, `eslint-config-next` | Linting |

## Project structure

```
src/
  app/                     App Router pages, layouts, globals.css and /api/auth
    (auth)/                Login and register
    (dashboard)/dashboard/ Role-guarded buyer, seller and admin dashboards
    become-seller/, terms/, unauthorized/, listings/, sellers/, assistant/, checkout/, ...
  components/
    admin/                 Overview, members, sellers, listings, categories, orders, transactions, reviews
    assistant/             Assistant chat island (messages, listings, follow-ups)
    auth/                  Login / register forms
    buyer/                 Buyer overview, orders manager, wishlist helper components
    checkout/, orders/     Checkout dialog and pages, order detail, review dialog, receipt
    dashboard/             Dashboard shell, nav, charts, profile form, notifications bell, shared UI
    home/                  Hero, categories, featured listings, testimonials, newsletter...
    layout/                Header, footer, account menu, mobile menu
    listings/              Listing card, grid, filters, gallery, buy button
    payments/              Payment history table + summary
    reviews/               Star rating, rating summary panel, review card, listing reviews
    seller/                Listing form, listing manager, become-seller form, sales, purchases
    ui/                    shadcn/ui primitives (button, dialog, chart, table, ...)
  lib/
    auth.ts, auth-client.ts, mongodb.ts      BetterAuth server config + browser client
    auth-redirect.ts, dashboard.ts           Safe ?next= handling and role guards
    api.ts, api-server.ts, dashboard-api.ts  API clients, upload helpers and payload normalisers
    reviews.ts, wishlist.ts, format.ts       Review types, persisted wishlist store, formatters
    motion.ts, listings-params.ts, utils.ts  Motion variants, URL state helpers, cn
```

## Notes

- `next.config.ts` enables `reactCompiler`, treats `mongodb` as a server external
  package and leaves images unoptimized so remote listing images work.
- `AGENTS.md` is maintained by `next dev`; keep it committed with your changes.
- All secrets stay in `.env.local` (git-ignored) and server-side code. API keys
  for Stripe, Gemini and Cloudinary belong to the server repository, never to this
  client.
- The newsletter form and the Terms page are UI/editorial features; the newsletter
  does not call an external mailing-list provider.
