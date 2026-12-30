# Auto Parts Admin

A small admin panel for an auto parts shop. Staff use it to enter parts with their category, brand, country of origin, car make and model, left/right/center, price, stock and photos. There is a dashboard, a search box, staff logins, an Excel export and a backup download.

The app runs on Vercel and the data lives in a Neon (PostgreSQL) database.

## Deploying

1. On [vercel.com/new](https://vercel.com/new) import this repo. Set the framework to "Other", leave the build settings empty and deploy. The panel will say the database is not connected until the next step. That is normal.
2. In the new Vercel project go to Storage, create a Neon database and connect it to the project. Pick Singapore, because the app runs there too (see `vercel.json`). Also switch on a separate database branch for Preview deployments, so test deploys never touch the real data.
3. Redeploy the latest deployment from the Deployments tab.
4. Open `https://YOUR-PROJECT.vercel.app/api/ping`. It should return `{"app":"autoparts-admin"}`. Then open the main address and create the owner account.

The setup page asks for a setup code. By default that is the Vercel Project ID (Settings, General, Project ID, it starts with `prj_`). If you want your own code, add an environment variable called `SETUP_CODE` with at least 8 characters.

On the first visit the app creates its own tables and fills in a starter list of categories, cars and brands. You can change all of them later.

### Domain

Add it in Vercel under Settings, Domains, then copy the DNS record to wherever the domain was bought. I would use `admin.yourshop.com` for this panel and keep `yourshop.com` for the public site.

### Cost

The free Hobby plan on Vercel is only for non-commercial use, so a real shop needs the Pro plan ([pricing](https://vercel.com/pricing)) or some other host that can run `npm start`. Neon has a free plan to begin with.

## The customer website

It is part of this app, at `/shop`, and reads the same database. It stays closed until the owner ticks "Website is open for everyone" in Settings and enters a WhatsApp number. Orders arrive under "Orders and bills". The screens are in `public/shop/`, and `lib/shop.js` decides what a visitor may see: never add buying price, wholesale price, shelf or notes there.

On your own domain `yourshop.com` opens the customer website by itself. The panel is at `admin.yourshop.com` (add both domains in Vercel) and at the `vercel.app` address.

## Showing the data on a public website

A website can read the same database. Use the view `shop_items`. It leaves out the buying price, wholesale price, shelf and notes, and it skips hidden items.

```sql
SELECT code, category, part, brand, made_in, side, sell_price, qty, cars, photos
FROM shop_items
WHERE qty > 0
ORDER BY id DESC
LIMIT 24;
```

Give the website its own read-only login. Run this once in the Neon SQL editor:

```sql
CREATE ROLE website_reader LOGIN PASSWORD 'put-a-long-random-password-here';
GRANT SELECT ON shop_items TO website_reader;
GRANT SELECT (file, data) ON photos TO website_reader;  -- only if the site shows photos
```

Keep that connection string on the server side of the website, never in browser code. The `photos` column holds file names like `ab/abc….jpg`. The image bytes are in `photos.data`, or in file storage under the same name (see below).

## Photos

By default photos are shrunk in the browser and stored in the database, up to `DB_PHOTO_LIMIT_MB` (500 MB unless you change it). One photo is roughly 150 KB. If the shop will have a lot of photos, connect S3-compatible storage such as Neon Object Storage or Cloudflare R2. Create a bucket, set the variables below and redeploy.

```
AWS_ENDPOINT_URL_S3=   AWS_ACCESS_KEY_ID=   AWS_SECRET_ACCESS_KEY=
AWS_REGION=            S3_BUCKET=photos
```

File storage is only used when `S3_BUCKET` is set. The Neon connection on Vercel can add the `AWS_` keys on its own, so they alone do not switch it on. Photos saved earlier stay in the database and keep working.

## Backups

On Neon's free plan you can only go back a few hours. So once a week, log in as the owner, go to Settings, press "Download backup file" and keep the file somewhere else (Google Drive, a USB stick). It contains items, lists, stock history and accounts without passwords. It does not contain the photos.

To restore into a new, empty database, put its address in `.env` and run:

```
npm run restore -- auto-parts-backup-2026-12-30.json
npm run reset-password
```

If you forget the owner password, `npm run reset-password` sets a new one.

## Running it locally

You need Node.js 22 or newer.

```
npm install
cp .env.example .env      # fill in DATABASE_URL
npm start                 # http://localhost:3000
```

For `DATABASE_URL` use a Neon development branch, not the live shop database.

## Changing the code

Make a new branch and push it. Vercel builds a preview. Check the preview, then merge into `main`, which is what the shop actually uses.

Please keep these rules, they protect the shop's data:

- Never commit `.env` or a backup file.
- Database changes go in as a new step at the end of `MIGRATIONS` in `lib/db.js`. Don't edit old steps, and only add things (no renaming, no deleting).

## Tests

```
TEST_DATABASE_URL=postgresql://user:password@localhost:5432/postgres npm test
```

The database user must be allowed to create databases, because the tests create temporary ones and drop them afterwards. The file-storage test only runs when `S3_TEST_ENDPOINT` points at a fake S3 server, for example `moto_server -p 5055`.
