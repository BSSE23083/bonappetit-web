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

Without this step the site still works, but uploading product photos or custom-cake reference photos shows an error.

## 5. First login and shop setup

1. Open `https://your-site/admin` and log in with `ADMIN_EMAIL` / `ADMIN_PASSWORD`.
2. Go to **Settings** and fill in:
   - **WhatsApp number**: digits with country code, e.g. `923001234567`. This powers every WhatsApp button and the mascot.
   - **Phone**, **Instagram**, **Opening hours**, **Pickup address**
   - **Bank transfer details**: shown to customers who pick bank transfer
   - Delivery fee, free-delivery threshold, order cut-off, daily cake limit, time slots, custom-cake notice and advance %
3. Go to **Products**: replace the starter photos and prices with your real ones, and delete or hide anything you don't sell.
4. Go to **Flavours**: adjust names, notes and surcharges.
5. Place one test order from your phone, then cancel it in the panel.

## 6. Custom domain (optional)

Go to **Vercel → Project → Settings → Domains**, add `yourdomain.com`, and follow the DNS instructions from your registrar.
Then update `NEXT_PUBLIC_SITE_URL` and redeploy.

---

## Changing the database later

1. Edit `src/db/schema.ts`.
2. Run `npm run db:generate`. This writes a new SQL file to `/drizzle`.
3. Run `npm run db:setup` with `DATABASE_URL` pointing at production. This applies it.
4. Commit and push.

## Backups

Neon keeps point-in-time history (on the free plan, the last 24 hours to 7 days depending on the plan).
For your own copies, run `pg_dump "$DATABASE_URL" > backup.sql` now and then.

## Good to know / current limits

- **Payments:** cash on delivery and bank transfer only. The baker marks orders *Paid* manually. No card gateway yet. JazzCash, Easypaisa or Safepay could be added later.
- **Customer notifications:** there is no SMS or email sending. The panel has one-tap **WhatsApp** buttons with the message pre-written (order status, quote link). Customers track their order at `/order/BA-XXXXX`, or under *Track order* with the code plus the last 4 digits of their phone.
- **Customer accounts:** there are no passwords. A customer's orders and requests are remembered on their device. On a new device they can look an order up by code plus phone.
- **Phone numbers** assume Pakistan (+92).
- **One admin login**, set via environment variables. To change the password, update `ADMIN_PASSWORD` in Vercel and redeploy.
- **Security:** prices are always recalculated on the server, so the cart can't be tampered with. The admin cookie is signed and httpOnly. Every admin action re-checks the login. There is no rate limiting beyond a short delay on wrong passwords, so use a strong password.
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
