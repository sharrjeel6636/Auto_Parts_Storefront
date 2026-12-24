# H.M TRADERS - Online Auto Parts Store Pakistan

Welcome to H.M TRADERS, an online auto parts store built for the Pakistani market with vehicle-first fitment verification, WhatsApp click-to-chat integration, and Phase 1 payments (COD & Bank Transfer).

---

## Prerequisites
- **Node.js**: v20+ recommended
- **Docker & Docker Compose**: For running PostgreSQL and Meilisearch locally

---

## First Run
1. Copy the environment variables template:
   ```bash
   cp .env.example .env
   ```
   Set `PAYLOAD_SECRET` in it to at least 32 random characters.
2. Start all services (App, PostgreSQL, Meilisearch) with Docker Compose:
   ```bash
   docker compose up --build
   ```
3. Open your browser:
   - Storefront Home: [http://localhost:3000](http://localhost:3000)
   - Payload CMS Admin Panel: [http://localhost:3000/admin](http://localhost:3000/admin)
   - Health Check API: [http://localhost:3000/api/health](http://localhost:3000/api/health)

---

## Available Scripts
- `npm run dev`: Start Next.js development server
- `npm run build`: Build production application
- `npm run start`: Start production server
- `npm run lint`: Run ESLint checks
- `npm run typecheck`: Run TypeScript type checking (`tsc --noEmit`)
- `npm run test`: Run Vitest unit tests
- `npm run test:e2e`: Run Playwright E2E tests
- `npm run db:migrate`: Run Payload CMS database migrations
- `npm run seed`: Run seed data script

---

## Folder Map
```
auto_parts/
├── src/
│   ├── app/(site)/          # Storefront pages
│   ├── app/(payload)/       # Payload admin (/admin) and REST API (/api)
│   ├── app/api/health/      # Health check
│   ├── collections/         # Payload CMS Collections (Vehicles, Parts, Categories, Orders, etc.)
│   ├── components/          # Shared UI components (FitmentBadge, WhatsAppButton, BottomNav, StickyBar)
│   ├── lib/                 # Domain logic (Access rules, Fitment engine, Part number normalizer, Sentry)
│   ├── migrations/          # Database migrations, run on the first database use in production
│   └── i18n/                # Language files (en.json, ur.json)
├── tests/
│   └── unit/                # Vitest unit tests
├── .env.example             # Environment variables template
├── docker-compose.yml       # Local Docker services
└── README.md
```

---

## Shop Name and WhatsApp Number
The shop name, tagline and WhatsApp number come from the **Settings** global. If it is empty or the database cannot be read, `NEXT_PUBLIC_SHOP_NAME` and `NEXT_PUBLIC_WHATSAPP_NUMBER` are used, then the defaults in `src/lib/shop.ts`.

---

## Deploying
See [docs/DEPLOY.md](docs/DEPLOY.md) for Neon, Vercel, the first admin and the order to add data.

---

## How to Add an Environment Variable
1. Add the variable to `.env.example` with a placeholder value (no secrets!).
2. Add your local value to `.env` (which is gitignored).
3. If used on the client side, prefix the variable with `NEXT_PUBLIC_`.
4. Update `docker-compose.yml` under the `app` service environment block if needed.
