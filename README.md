# Auto parts admin panel

The shop adds its items here: categories, part names, car companies and models, brands,
country of origin, left/right/center, prices, stock and photos. It has a dashboard, search,
staff accounts, an Excel download and a backup file.

It runs on **Vercel** (the app) and **Neon** (the database, PostgreSQL).

## Put it online

1. Go to [vercel.com/new](https://vercel.com/new) and import this repository.
   Framework: **Other**. Leave the build settings empty. Press **Deploy**.
   (Until step 2 is done the panel says the database is not connected. That is expected.)
2. In the Vercel project open **Storage**, create a **Neon** database and connect it to this
   project. Choose the **Singapore** region (the app runs there too; see `vercel.json`).
   Turn on a separate database branch for **Preview** deployments, so trying out changes
   never touches the shop's real data.
3. In **Deployments**, redeploy the latest one.
4. Open `https://YOUR-PROJECT.vercel.app/api/ping`. It should show `{"app":"autoparts-admin"}`.
   Then open the main address and create the owner account. The **setup code** it asks for is
   your Project ID (**Settings → General → Project ID**, starts with `prj_`). To use your own
   code instead, add an environment variable `SETUP_CODE` (8 characters or more).

The tables are created by themselves on the first visit, along with a starting set of
categories, cars and brands that can all be changed.

### Your own domain

In the Vercel project: **Settings → Domains → Add**, then copy the DNS record it shows to
the place where the domain was bought. A good split is `admin.yourshop.com` for this panel
and `yourshop.com` for the public website.

### Cost

Vercel's free *Hobby* plan is for non-commercial use only. A shop needs the *Pro* plan
(see [vercel.com/pricing](https://vercel.com/pricing)), or another host that can run
`npm start`. Neon has a free plan to start with.

## Connect the public website to the same data

The website can read the same Neon database, so new items and stock changes show up there
at once. Read from the view `shop_items`: it has no buying price, wholesale price, shelf or
notes, and leaves out hidden items.

```sql
SELECT code, category, part, brand, made_in, side, sell_price, qty, cars, photos
FROM shop_items
WHERE qty > 0
ORDER BY id DESC
LIMIT 24;
```

Give the website its own login that can only read (run once in Neon's SQL editor):

```sql
CREATE ROLE website_reader LOGIN PASSWORD 'put-a-long-random-password-here';
GRANT SELECT ON shop_items TO website_reader;
GRANT SELECT (file, data) ON photos TO website_reader;  -- only if it shows photos
```

Keep that connection string on the website's **server**, never in the browser.
`photos` holds file names such as `ab/abc….jpg`. The bytes are in `photos.data`, or in file
storage under the same name (see below).

## Photos

Photos are shrunk in the browser and kept in the database (up to `DB_PHOTO_LIMIT_MB`,
500 MB unless you change it; a photo is about 150 KB). For a shop with many photos connect
S3-compatible file storage, for example Neon Object Storage or Cloudflare R2: create a bucket,
set these environment variables, then redeploy. File storage is used only when `S3_BUCKET` is
set, because the Neon connection on Vercel may add the `AWS_` keys by itself.

```
AWS_ENDPOINT_URL_S3=   AWS_ACCESS_KEY_ID=   AWS_SECRET_ACCESS_KEY=
AWS_REGION=            S3_BUCKET=photos
```

Photos saved before stay in the database and keep working.

## Safety copies

Neon's free plan can only go back a few hours. **Every week**, log in as owner and use
**Settings → Download backup file**, then keep the file somewhere else (Google Drive, USB).
The file has all items, lists, stock history and accounts (without passwords), not the
photos themselves.

To restore into a **new, empty** database: put its address in `.env`, then

```
npm run restore -- auto-parts-backup-2026-12-30.json
npm run reset-password
```

Forgot the owner password? `npm run reset-password`.

## Run it on your computer

Needs Node.js 22 or newer.

```
npm install
cp .env.example .env      # then fill in DATABASE_URL
npm start                 # http://localhost:3000
```

Use a Neon **development branch** for `DATABASE_URL`, not the shop's live database.

## Making changes

1. Work on a new branch and push it. Vercel builds a preview of it.
2. Check the preview, then merge into `main`. `main` is what the shop uses.

Rules that keep the shop's data safe:

- Never upload `.env` or a backup file to GitHub.
- Database changes go in a **new** step at the end of `MIGRATIONS` in `lib/db.js`.
  Never edit an old step, and only add things (no renaming or deleting).

## Tests

```
TEST_DATABASE_URL=postgresql://user:password@localhost:5432/postgres npm test
```

The database user needs permission to create databases; the tests make temporary ones and
remove them. The file-storage test runs only when `S3_TEST_ENDPOINT` points to a fake S3
server (for example `moto_server -p 5055`).
