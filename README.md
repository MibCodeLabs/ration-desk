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
- [ ] Change 2
- [x] Optional level 2: database (Drizzle + PostgreSQL, Docker local / Neon-ready)
- [ ] Optional level 3: login

## How to run it
```
npm install
cp .env.example .env
# start local Postgres (Docker) or set DATABASE_URL to an existing Postgres DB
docker compose up -d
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
