# Deploying Bon Appétit

Recommended free-tier setup: **Vercel** (hosting) + **Neon** (Postgres database) + **Vercel Blob** (photos).
Total time is about 20 minutes. Do the steps in order: the database has to exist before the first deploy, because the build reads products from it.

---

## 1. Put the code on GitHub

1. Create a **private** repository on github.com, for example `bonappetit-web`.
2. Commit and push this folder to it. `.env.local`, `.data/` and `public/uploads/` are already git-ignored.

## 2. Create the database (Neon)

1. Sign up at **neon.tech**, then create a project. Pick the region closest to your customers (for Pakistan, e.g. *AWS Asia Pacific – Singapore*).
2. Go to **Dashboard → Connect**, tick **Connection pooling**, and copy the connection string. It looks like
   `postgresql://user:pass@ep-xxxx-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require`
3. On your laptop, create a file named `.env.local` in the project folder:
   ```
   DATABASE_URL=postgresql://...your pooled string...
   ```
4. Create the tables and starter products:
   ```bash
   npm run db:setup
   ```
   You should see `› Running migrations on ep-xxxx…`, then `› Inserted starter products, flavours and settings`, then `✓ Done`. It is safe to run again: it never overwrites existing data.

> Supabase works too. Use its **Transaction pooler** connection string (port 6543).

## 3. Create the Vercel project

1. Sign up at **vercel.com** with GitHub, click **Add New → Project**, and import the repository.
2. Leave the framework (Next.js) and build settings as they are.
3. Before clicking Deploy, open **Environment Variables** and add:

| Name | Value |
| --- | --- |
| `DATABASE_URL` | the pooled Neon string from step 2 |
| `ADMIN_EMAIL` | the email you'll log in to /admin with |
| `ADMIN_PASSWORD` | a strong password (12+ characters) |
| `AUTH_SECRET` | a random 64-character string (see below) |
| `NEXT_PUBLIC_SITE_URL` | `https://your-domain.com` (or the `*.vercel.app` URL for now) |
| `NEXT_PUBLIC_TIMEZONE` | `Asia/Karachi` (optional, this is the default) |

To generate `AUTH_SECRET`, run:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

4. Click **Deploy**.

## 4. Turn on photo uploads (Vercel Blob)

1. In the Vercel project, go to **Storage → Create → Blob**, name it e.g. `bonappetit-photos`, and **connect it to the project** for all environments.
   This adds `BLOB_READ_WRITE_TOKEN` automatically.
2. Go to **Deployments → ⋯ → Redeploy** so the new variable takes effect.

Without this step the site still works, but uploading product photos in the admin panel shows an error.

## 5. How orders reach you

The website does not store orders. When a customer taps **Order on WhatsApp**, WhatsApp opens a chat with the bakery number (Settings → WhatsApp number) with the cake, size, flavour, message, price and pickup date already typed. They press send and the order arrives in the bakery's WhatsApp like any other message.

**Order on Instagram** opens a DM with the Instagram account in Settings (`bonappetit_pk`) and copies the same order text, because Instagram doesn't let websites pre-fill a message. The customer pastes it and sends.

Custom cake requests work the same way. Customers send their reference photos in the WhatsApp chat.

## 6. First login and shop setup

1. Open `https://your-site/admin` and log in with `ADMIN_EMAIL` / `ADMIN_PASSWORD`.
2. Go to **Settings** and fill in:
   - **WhatsApp number**: digits with country code, e.g. `923227776944`. Every order button opens a chat with this number.
   - **Instagram**: `bonappetit_pk`. The Instagram order button opens a DM with this account.
   - **Order notice** (1 day = pickup from tomorrow), **Opening hours**, **Pickup address**, custom-cake notice and **Phone**
3. Go to **Products**: replace the starter photos and prices with your real ones, and delete or hide anything you don't sell.
4. Go to **Flavours**: adjust names, notes, surcharges and the group (Classic, Seasonal, Signature).
5. Order a cake from your phone and check the message arrives on the bakery's WhatsApp.

## 7. Custom domain (optional)

Go to **Vercel → Project → Settings → Domains**, add `yourdomain.com`, and follow the DNS instructions from your registrar.
Then update `NEXT_PUBLIC_SITE_URL` and redeploy.

---

## Catalogue updates

Databases created before the v2 catalogue (21 named cakes, walnut & cranberry brownies, occasions, pickup only) are upgraded automatically the first time the app or `npm run db:setup` connects. The upgrade replaces products and flavours once and fills in the Instagram username if it's empty. Later upgrades only move the cake photos to new file names (/images/menu/) so old cached copies are never shown. Each upgrade is recorded in the settings, so it never runs twice.

The database only holds the menu (products, flavours) and settings. Older versions also stored orders; those tables are still in the database but nothing uses them any more.

## Changing the database later

1. Edit `src/db/schema.ts`.
2. Run `npm run db:generate`. This writes a new SQL file to `/drizzle`.
3. Run `npm run db:setup` with `DATABASE_URL` pointing at production. This applies it.
4. Commit and push.

## Backups

Neon keeps point-in-time history (on the free plan, the last 24 hours to 7 days depending on the plan).
For your own copies, run `pg_dump "$DATABASE_URL" > backup.sql` now and then.

## Good to know / current limits

- **Pickup only:** there is no delivery. Orders need at least one day, so the earliest pickup is tomorrow.
- **Orders live in WhatsApp / Instagram**, not on the website. Price, pickup time and payment are agreed in the chat.
- **One admin login**, set via environment variables. To change the password, update `ADMIN_PASSWORD` in Vercel and redeploy.
- **Prices in the message** come from the menu, but they're only a starting point: confirm the final price in the chat. The admin cookie is signed and httpOnly. Every admin action re-checks the login. There is no rate limiting beyond a short delay on wrong passwords, so use a strong password.
- **Image sizes:** photos are shrunk in the browser to 1600px before upload. The upload limit is 8 MB per request.
- **`npm audit`** may report a moderate issue in a sub-dependency of `@vercel/blob`. It does not affect how this app uses it.

## Running somewhere other than Vercel

Any Node 20+ host works (Railway, Render, a VPS):

```bash
npm ci
npm run build
npm start      # serves on port 3000
```

Set the same environment variables. Without `BLOB_READ_WRITE_TOKEN`, uploads are written to `public/uploads` on that server's disk. That only works on hosts with a persistent disk.
