# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Install (run from repo root meditrack/)
npm install

# Build shared packages first — server and app both depend on them
npm run build:shared
npm run build --workspace @meditrack/api-client

# Database
npm run db:up           # start Postgres in Docker
npm run prisma:migrate  # apply schema (confirm with user before running)
npm run prisma:seed     # seed test accounts (confirm with user before running)
npm run prisma:studio   # Prisma Studio GUI

# Dev servers
npm run dev:server      # Express on http://localhost:4000
npm run dev:app         # Expo — press w for web, scan QR for device

# Type-check
npm run typecheck --workspace server
```

## Architecture

This is a monorepo with three workspaces: `packages/shared`, `packages/api-client`, and `server` + `app`.

**Data flow:** `app` → `api-client` (typed Axios) → `server` (Express) → `prisma` (PostgreSQL). All AI calls are server-side only via `server/src/ai/`.

**Shared types are the contract.** `packages/shared` holds Zod schemas and TypeScript types used by both server and app. Any new API shape starts here, not in the route file. The `api-client` wraps every endpoint in a typed function — the app never calls `axios` directly.

**Server structure:** `routes/` — thin Express routers, validate input, call service. `services/` — all business logic, calls Prisma and AI modules. `ai/` — four Claude touchpoints, each with its own prompt file in `ai/prompts/`. Interaction *detection* is deterministic in `services/interaction-rules.ts`; Claude only explains detected clashes.

**App structure:** expo-router file-based routing with four route groups: `(auth)`, `(patient)`, `(doctor)`, `(admin)`. `RoleGate.tsx` enforces role-based screen access. All server calls go through `@meditrack/api-client`.

**Auth:** JWT access token (15 min) + rotating refresh token (30 days, hashed in DB). `requireAuth` + `requireRole(role)` middleware on all protected routes.

**AI rules:**
- All five Claude touchpoints are in `server/src/ai/` — never call the Anthropic SDK from the app
- Use structured output (`output_config.format`) + Zod validation for every AI response
- Missing patient data → "Not recorded", never estimated or invented
- Claude does not diagnose, prescribe, or classify drug interactions — it only explains what the rules engine detected

## Database

All tables live in the `meditrack` schema (not `public`). `DATABASE_URL` must include `?schema=meditrack`.

Never run migrations, seeds, or any write SQL against the database without explicit per-operation confirmation from the user.

## Build Phase Status

See `plan.md` for the full build order. Phase 1 (scaffold + auth) is complete. Phase 2 (Patient Medical Vault) is next.

## Seed Accounts (password: `password123`)

| Role | Email |
|---|---|
| Patient | `ramesh.kumar@meditrack.dev` |
| Doctor | `anjali.rao@meditrack.dev` (Cardiologist) |
| Admin | `admin@meditrack.dev` |
