# MediTrack — Technical Specification

## Stack

| Layer | Technology |
|---|---|
| Mobile + Web app | Expo 51 (React Native + React Native Web), expo-router v3, NativeWind 4, React Query 5 |
| Backend | Node 20 + Express + TypeScript, `serverless-http` (runs locally and as AWS Lambda) |
| Database | PostgreSQL 16 + Prisma (all tables in `meditrack` schema, not `public`) |
| Auth | JWT access tokens + rotating refresh tokens, bcrypt, single `users` table with `role` enum |
| AI | `@anthropic-ai/sdk` (Anthropic API directly — not Bedrock), `claude-opus-5` |
| File storage | Local disk (dev) ↔ S3 presigned URLs (prod) via a storage interface |
| Email | Nodemailer + Ethereal (dev) ↔ Amazon SES (prod) |
| Push notifications | Expo Push (dev) ↔ Amazon SNS (prod) |
| Shared types | `@meditrack/shared` — Zod schemas + TS types used by both server and app |
| API client | `@meditrack/api-client` — typed Axios wrapper consumed by the app |

## Monorepo Layout

```
meditrack/
├── packages/
│   ├── shared/          # Zod schemas, enums, shared TypeScript types
│   └── api-client/      # Typed Axios client — single source of truth for API calls
├── server/
│   ├── prisma/          # schema.prisma + seed.ts
│   └── src/
│       ├── ai/          # Claude touchpoints (client, prompts/, 4 AI modules)
│       ├── routes/      # Express routers, one file per domain
│       ├── services/    # Business logic, one file per domain
│       ├── middleware/  # auth, error, validate
│       ├── lib/         # asyncHandler, errors, jwt, password, code
│       └── storage/     # local.ts + s3.ts behind a common interface
└── app/
    ├── app/             # expo-router file-based routes
    │   ├── (auth)/      # login, register
    │   ├── (patient)/   # dashboard, find-doctor, book, vault, medications, history
    │   ├── (doctor)/    # dashboard, appointment detail, edit-profile
    │   └── (admin)/     # admin panel
    └── src/
        ├── components/  # shared UI primitives
        ├── context/     # AuthContext
        ├── lib/         # RoleGate
        └── i18n/        # en.ts + hi.ts (English + Hindi)
```

## Database Schema (key tables)

- **User** — id, role (patient/doctor/admin), email, passwordHash, name, phone
- **PatientProfile** — age, bloodGroup, allergies[], familyHistory JSON, chronicConditions JSON; linked 1:1 to User
- **Doctor** — specialty, hospital, city, area, rating, consultationFee, verified; linked 1:1 to User
- **DoctorAvailability** — weekday (0-6), startTime, endTime, slotMinutes (default 30)
- **MedicalRecord** — type (surgery/hospitalization/vaccination/lab_report/past_illness), title, details JSON, fileUrl, recordDate
- **Medication** — name, dosage, frequency, startDate, endDate, isActive
- **Appointment** — patientId, doctorId, slotStart, slotEnd, status (booked/completed/cancelled), symptomText, suggestedSpecialties[]
- **PatientSummary** — 1:1 with Appointment; status (pending/ready/failed), contentJson, contentMarkdown, redFlags JSON
- **Prescription** — 1:1 with Appointment; diagnosisNotes, items JSON, fileUrl
- **Notification** — type enum, title, body, payload JSON, readAt
- **SpecialtyMap** — keyword → specialty (used for deterministic triage routing)

## AI Touchpoints (server/src/ai/)

All Claude calls are server-side only. Structured output via `output_config.format` + Zod schema validation from `@meditrack/shared`.

| # | File | Input → Output | Trigger |
|---|---|---|---|
| 1 | `triage.ai.ts` | Symptom free-text → ranked specialties + urgency | `POST /appointments/triage` |
| 2 | `summary.ai.ts` | Structured patient JSON → clinical brief + Red Flags | On appointment booking (async job) |
| 3 | `rxExtract.ai.ts` | Prescription photo (vision) → structured medication list | Doctor uploads prescription image |
| 4 | `interaction.ai.ts` | Drug pair + condition → bilingual plain-language explanation | Rules engine detects clash, Claude explains |

Interaction *detection* is deterministic (`interaction-rules.ts`). Claude only explains the detected clash — it never classifies.

## Auth Flow

1. `POST /auth/register` — creates User + role-specific profile, returns `{ accessToken, refreshToken }`
2. `POST /auth/login` — same response shape
3. `POST /auth/refresh` — rotates refresh token, issues new access token
4. `POST /auth/logout` — revokes refresh token
5. All protected routes use `requireAuth` middleware (Bearer JWT) + `requireRole(role)` for role checks

Access token: short-lived JWT (15 min). Refresh token: hashed in DB, 30-day expiry, single-use rotation.

## Slot Booking Flow

1. Patient describes symptoms → `POST /appointments/triage` → ranked specialties
2. Patient picks specialty → browses doctors (`GET /doctors?specialty=...&city=...`)
3. Patient picks doctor → `GET /appointments/doctor/:id/slots` → available 30-min slots (next 10 days)
4. Patient books slot → `POST /appointments/` → creates Appointment + pending PatientSummary + notifications → enqueues AI summary generation
5. AI summary runs async → `PatientSummary.status` flips to `ready`
6. Doctor fetches `GET /appointments/:id/summary` before consultation

## Environment Variables

```
DATABASE_URL=postgresql://meditrack:meditrack@localhost:5432/meditrack?schema=meditrack
JWT_SECRET=
REFRESH_TOKEN_SECRET=
ANTHROPIC_API_KEY=
PORT=4000
NODE_ENV=development
```

## API Base URL

Server runs on `http://localhost:4000`. All routes are prefixed per domain:
- `/auth` — authentication
- `/profile` — patient/doctor profile read/update
- `/doctors` — doctor discovery
- `/appointments` — triage, slots, booking, summary
- `/prescriptions` — create/read prescriptions
- `/notifications` — list/mark-read
- `/uploads` — file upload (returns URL)
- `/admin` — doctor verification, platform stats
