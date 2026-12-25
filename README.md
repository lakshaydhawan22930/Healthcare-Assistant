# MediTrack

> AI-powered medical record & appointment platform for patients in India.

Patients carry their full health history in a **Medical Vault**. When they book any appointment, the doctor automatically receives an **AI-generated Patient Summary** — a scannable clinical brief with a Red Flags section highlighting allergies and dangerous drug combinations — before the consultation begins.

---

## Features

- **Medical Vault** — patients own one complete, structured health record (medications, records, history)
- **Smart Triage** — describe symptoms in plain text, get ranked specialty suggestions powered by Claude
- **AI Patient Summary** — auto-generated clinical brief sent to the doctor on every booking
- **Prescription Sync** — doctor uploads prescription photo → Claude extracts meds → auto-added to patient vault
- **Drug Interaction Alerts** — deterministic rules engine detects clashes, Claude explains them in plain bilingual (Hindi/English) language
- **Role-based app** — Patient / Doctor / Admin with dedicated screens

---

## Tech Stack

| Layer | Technology |
|---|---|
| Mobile + Web | Expo (React Native + React Native Web), expo-router, NativeWind, React Query |
| Backend | Node 20 + Express + TypeScript |
| Database | PostgreSQL 16 + Prisma (all tables in `meditrack` schema) |
| Auth | JWT access tokens + rotating refresh tokens, bcrypt |
| AI | Anthropic Claude (`claude-opus-5`), structured outputs via Zod |
| File Storage | Local disk (dev) ↔ AWS S3 presigned URLs (prod) |
| Email | Nodemailer / Ethereal (dev) ↔ Amazon SES (prod) |
| Push | Expo Push (dev) ↔ Amazon SNS (prod) |

---

## Monorepo Layout

```
meditrack/
├── packages/
│   ├── shared/          # Zod schemas + shared TypeScript types
│   └── api-client/      # Typed Axios client used by the app
├── server/
│   ├── prisma/          # schema.prisma + seed.ts
│   └── src/
│       ├── ai/          # Claude touchpoints (triage, summary, rx-extract, interaction, cleanup)
│       ├── routes/      # Express routers, one file per domain
│       ├── services/    # Business logic
│       └── middleware/  # auth, error, validate
└── app/
    └── app/
        ├── (auth)/      # login, register
        ├── (patient)/   # dashboard, vault, find-doctor, booking
        ├── (doctor)/    # dashboard, appointment detail
        └── (admin)/     # doctor verification panel
```

---

## Getting Started

### Prerequisites

- Node ≥ 20
- Docker (for local Postgres)
- An [Anthropic API key](https://console.anthropic.com) (optional — auth, vault, and booking work without it)

### Setup

```bash
# 1. Install dependencies
npm install

# 2. Build shared packages
npm run build:shared
npm run build --workspace @meditrack/api-client

# 3. Configure environment
cp .env.example server/.env
# Edit server/.env — set ANTHROPIC_API_KEY and verify DATABASE_URL

# 4. Start database and apply schema
npm run db:up
npm run prisma:migrate
npm run prisma:seed

# 5. Run
npm run dev:server    # Express API → http://localhost:4000
npm run dev:app       # Expo — press w for web, scan QR for device
```

### Seed Accounts (password: `password123`)

| Role | Email |
|---|---|
| Patient | `ramesh.kumar@meditrack.dev` |
| Doctor | `anjali.rao@meditrack.dev` (Cardiologist) |
| Admin | `admin@meditrack.dev` |

---

## AI Layer

All Claude calls are server-side only — the API key is never exposed to the app bundle.

| # | Module | What it does |
|---|---|---|
| 1 | `triage.ai.ts` | Symptom free-text → ranked specialties + urgency |
| 2 | `summary.ai.ts` | Structured patient data → clinical brief + Red Flags (triggered on booking) |
| 3 | `rxExtract.ai.ts` | Prescription photo (vision) → structured medication list |
| 4 | `interaction.ai.ts` | Drug pair + condition → bilingual plain-language explanation |

Drug interaction *detection* is deterministic (rule engine). Claude only *explains* detected clashes — it never diagnoses or prescribes.

---

## Build Status

| Phase | Status |
|---|---|
| Scaffold + Auth | ✅ Done |
| Patient Medical Vault | ⬜ Next |
| Doctor Discovery + Booking | ⬜ |
| AI Summary Generation | ⬜ |
| Prescription Upload + Vault Sync | ⬜ |
| Drug Interaction Alerts | ⬜ |
| Admin Panel | ⬜ |
| Polish + Deploy (AWS) | ⬜ |

---

## Environment Variables

```env
DATABASE_URL=postgresql://meditrack:meditrack@localhost:5432/meditrack?schema=meditrack
JWT_SECRET=
REFRESH_TOKEN_SECRET=
ANTHROPIC_API_KEY=
PORT=4000
NODE_ENV=development
```

---

## License

MIT
