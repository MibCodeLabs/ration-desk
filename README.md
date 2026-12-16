# Ration Desk

<!-- Fill this in at the end. Keep it short. -->

**Live app:** (add Vercel link)

## What it does
Ration Desk helps a welfare desk manage family registration, eligibility, stock, and monthly ration distribution.
It keeps records for areas/families, checks stock before handout, and generates monthly reports with masked CNICs.

## Features
- [x] Feature 1: Families
- [x] Feature 2: Stock
- [x] Feature 3: Distribution day
- [x] Feature 4: Monthly report
- [x] Change 1 (UI polish + UI refinements)
- [x] Change 2 (login, roles, verification, protected API actions)
- [x] Optional level 2: database (Drizzle + PostgreSQL, Docker local / Neon-ready)
- [x] Optional level 3: login

## How to run it
```
npm install
cp .env.example .env
# set DATABASE_URL to your local Postgres (Docker or existing Postgres)
# keep real passwords local; do not commit .env
# set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD in .env for the first admin
docker compose up -d   # optional, if using Docker Postgres
npm run db:push
npm run db:seed
npm run dev
```
Then open http://localhost:3000

## How to run the tests
```
npm test
```

## Made by
Muhammad Ibrahim, roll no:Redacted SMIT BootCamp 8.0
