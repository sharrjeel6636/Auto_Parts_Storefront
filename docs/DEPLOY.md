# Deploy guide: Neon and Vercel

## 1. Database (Neon)

1. Create a project on [neon.tech](https://neon.tech), in the region closest to your Vercel functions.
2. Press **Connect**, turn **Connection pooling** on and copy the string. The host of a pooled string contains `-pooler`:
   ```
   postgresql://USER:PASSWORD@ep-example-pooler.REGION.aws.neon.tech/DBNAME?sslmode=require
   ```
   Each serverless instance opens its own connections (5 at most), so without the pooler a busy day can use them all.

Do not run `npm run dev` with this string. Development changes tables directly, and after that production migrations no longer run. Use a local database or a separate Neon branch.

## 2. PAYLOAD_SECRET

It signs the login tokens and must have at least 32 characters. Without it the production server refuses to start the admin.

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Use a different value for every environment and never commit it. Changing it logs everybody out.

## 3. Vercel

Import the GitHub repository and add these under **Settings > Environment Variables**:

| Name | Value | Needed |
| --- | --- | --- |
| `DATABASE_URI` | The pooled string from step 1 | Yes |
| `PAYLOAD_SECRET` | The secret from step 2 | Yes |
| `NEXT_PUBLIC_SHOP_NAME` | Shop name used until Settings is filled in | Recommended |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | WhatsApp number used until Settings is filled in | Recommended |
| `MEILISEARCH_HOST`, `MEILISEARCH_MASTER_KEY` | Search server | No |
| `SENTRY_DSN` | Error tracking | No |
| `STAGING_BASIC_AUTH` | `user:password`, puts a login in front of the whole site | Staging only |

If preview deployments are on, give **Preview** its own database, or a preview will migrate the live one.

Deploy, then open `https://YOUR-DOMAIN/api/health`. The first request that needs the database creates the tables, so it can take a few seconds. Expect status 200 with `"database":"ok"`. A 503 means the database cannot be reached: check `DATABASE_URI` and the function logs.

## 4. First admin

Open `https://YOUR-DOMAIN/admin` **straight after the first deploy**. While there are no users it shows "Create first user", and whoever fills it in becomes the admin, so do not leave it open. The role field there does not matter: the first account is always an admin.

Never run `npm run seed` for a live shop. It creates accounts with a public password, and it refuses to run in production or against a hosted database.

## 5. Staff accounts

Log in as admin, open **Users > Create New**, enter an email and password and choose the role:

| Role | Can do |
| --- | --- |
| Data Entry | Add and edit categories, brands, vehicles and parts; import CSV files; add fitment (always unverified) |
| Checker | Verify fitment that somebody else added; edit parts; import CSV files |
| Orders | See and handle orders and customers; view parts |
| Admin | Everything, including users and settings |

Choose the role yourself: the default is Customer, which cannot open `/admin`. Fitment needs two people, so create a Data Entry and a Checker account.

## 6. Order to add data

Each step needs the ones before it.

1. **Settings** (admin): shop name and WhatsApp number
2. **Categories**: parents first, then sub-categories
3. **Brands**: the slug is made from the name
4. **Vehicle Makes**, then **Vehicle Models**, then **Vehicles**
5. **Parts**: by hand or with a CSV, see [IMPORT.md](IMPORT.md). Imported parts are drafts
6. **Fitment**: by hand or with a CSV. A Checker then verifies it
7. Add a photo to each part and set its status to **Published**. A part needs a photo and a price above 0

## Photos

A part's photos are web addresses. Files uploaded under **Media** are written to the server's disk, which Vercel does not keep, so host photos elsewhere until object storage (R2) is connected.

## Changing the data model later

Every change to a collection's fields needs a new migration in `src/migrations`, committed with the change:

```bash
npx payload migrate:create short-name
```

Pending migrations run by themselves when the new version first uses the database.

If that command fails on your Node version, add a temporary route that calls `payload.db.createMigration({ payload, migrationName: 'short-name' })`, open it once under `npm run dev`, then delete the route.
