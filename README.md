# Bon Appétit — home bakery shop

Customer website + baker panel (admin) + database for Bon Appétit.
Built with Next.js 16, Tailwind CSS 4, Motion, Drizzle ORM and Postgres.

- **Customer site:** shop cakes by occasion (priced by size in lb, flavour as an option) and brownies, an "Our flavours" section, and custom-cake requests. Orders aren't stored: **Order on WhatsApp** opens a chat with the bakery with the whole order typed out, and **Instagram** copies it and opens a DM. Pickup only, from tomorrow.
- **Baker panel (`/admin`):** products (photos, sizes, flavours, occasions, sold-out sizes), flavours (Classic, Seasonal, Signature) and shop settings (WhatsApp number, Instagram, pickup rules).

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
src/app/(shop)/        customer pages (home, cakes, brownies, custom, contact)
src/app/admin/         baker panel; login is outside the (panel) group
src/app/admin/actions.ts  admin server actions (all protected by requireAdmin)
src/db/                schema, connection, starter data
src/lib/               order messages, dates, auth, uploads, queries
src/components/        UI (shop, custom, order buttons, admin, motion)
drizzle/               SQL migrations
scripts/db-setup.ts    migrate + seed
scripts/intro-frames.mjs  rebuilds the home-page cake opening (public/intro) from a turntable video
scripts/intro-soft.mjs    then this: makes the blurred stills the cake fades into
scripts/intro-motion.py   then run this: measures the turn so slow scrolling stays smooth
src/proxy.ts           sends signed-out visitors from /admin to the login page
```
