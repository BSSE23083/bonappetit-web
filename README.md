# Bon Appétit — home bakery shop

Customer website + baker panel (admin) + database for Bon Appétit.
Built with Next.js 16, Tailwind CSS 4, Motion, Drizzle ORM and Postgres.

- **Customer site:** shop cakes by occasion (priced by size in lb, flavour as an option) and brownies, cart, pickup-only checkout (from tomorrow) with Pakistani mobile validation, a "send order on WhatsApp" link, order tracking, custom-cake requests with reference photos and size-aware budgets, and quote accept/decline.
- **Baker panel (`/admin`):** dashboard, orders (status flow, paid, WhatsApp, print ticket), custom requests and a quote builder, products (photos, sizes, flavours, occasions, sold-out sizes), flavours (Classic, Seasonal, Signature), availability calendar (daily cake limits, closed days), and shop settings. New orders are emailed and sent to WhatsApp (see DEPLOY.md, step 5).

## Run it on your laptop

```bash
npm install
npm run dev
```

Open http://localhost:3000. The admin panel is at http://localhost:3000/admin.

- **Dev login:** `admin@bonappetit.local` / `bakery123` (only works when `ADMIN_*` is not set and you are not in production).
- **Local database:** no setup needed. An embedded Postgres (PGlite) is created in `./.data/pglite` and filled with starter products and flavours on first run. Delete the `.data` folder to start fresh.
- **Local uploads:** photos are saved to `public/uploads`.

## Useful scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / server |
| `npm run lint` / `npm run typecheck` | Checks |
| `npm run db:setup` | Creates tables and starter data in the database from `DATABASE_URL` (or the local one) |
| `npm run db:generate` | After editing `src/db/schema.ts`, generates a new migration in `/drizzle` |

## Deploying

See **[DEPLOY.md](DEPLOY.md)**.

## Where things live

```
src/app/(shop)/        customer pages (home, cakes, brownies, custom, cart, checkout, order, request, account, contact)
src/app/admin/         baker panel; login is outside the (panel) group
src/app/actions/       customer server actions (place order, custom request, quote reply, tracking)
src/app/admin/actions.ts  admin server actions (all protected by requireAdmin)
src/db/                schema, connection, starter data
src/lib/               pricing, dates, availability, auth, uploads, queries
src/components/        UI (shop, cart, custom, admin, motion)
drizzle/               SQL migrations
scripts/db-setup.ts    migrate + seed
src/proxy.ts           sends signed-out visitors from /admin to the login page
```
