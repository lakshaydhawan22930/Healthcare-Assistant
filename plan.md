# MediTrack — Build Plan

Phases are sequential. Each phase must be working end-to-end (server + app screens) before moving to the next.

---

## ✅ Phase 1 — Scaffold + Auth (DONE)

- Monorepo setup: `packages/shared`, `packages/api-client`, `server/`, `app/`
- Prisma schema + all migrations
- Seed: 3 patients, 5 doctors, 1 admin (password: `password123`)
- Auth: register, login, refresh, logout (JWT + rotating refresh tokens)
- App screens: Login, Register with role-based redirect
- Role gates: `RoleGate.tsx`, `ProtectedRoute`, `requireRole` middleware

---

## ⬜ Phase 2 — Patient Medical Vault

**Server**
- `GET /profile/me` — full patient profile with records + medications
- `POST /profile/records` — add MedicalRecord (patient only)
- `PUT /profile/records/:id` — edit own record
- `DELETE /profile/records/:id` — delete own record
- `POST /profile/medications` — add Medication
- `PUT /profile/medications/:id/deactivate` — mark inactive

**App screens**
- `(patient)/dashboard.tsx` — summary cards: active meds count, upcoming appointments, last record
- `(patient)/add-record.tsx` — form: type picker, title, details, date, file upload
- `(patient)/add-medication.tsx` — form: name, dosage, frequency, start/end date
- `(patient)/history.tsx` — scrollable timeline of all MedicalRecords grouped by type

---

## ⬜ Phase 3 — Doctor Discovery + Appointment Booking

**Server**
- `GET /doctors` — filter by specialty, city, verified; paginated
- `GET /doctors/:id` — full doctor profile + availability windows
- `GET /appointments/doctor/:id/slots` — available 30-min slots for next 10 days *(already implemented)*
- `POST /appointments/triage` — symptom text → ranked specialties + urgency *(already implemented)*
- `POST /appointments/` — book slot *(already implemented, needs app wiring)*

**App screens**
- `(patient)/find-doctor.tsx` — symptom input → triage result → specialty filter → doctor cards
- `(patient)/book/[doctorId].tsx` — slot picker calendar + confirm booking
- `(patient)/dashboard.tsx` — upcoming appointment card with status

---

## ⬜ Phase 4 — AI Patient Summary

**Server** *(summary generation is scaffolded — needs wiring)*
- `summary.service.ts` — assemble full patient JSON → call `summary.ai.ts` → store `PatientSummary`
- Async job in `jobs.ts` triggered on booking
- `GET /appointments/:id/summary` — doctor fetches ready summary *(route exists, needs service completion)*

**App screens**
- `(doctor)/dashboard.tsx` — appointment list with summary-ready indicator
- `(doctor)/appointment/[id].tsx` — full appointment view: patient summary (Red Flags prominent), notes field

---

## ⬜ Phase 5 — Doctor Dashboard + Prescription → Vault Sync

**Server**
- `POST /prescriptions` — doctor creates Prescription for completed appointment
- `POST /uploads` — file upload endpoint (prescription photo)
- `POST /prescriptions/:id/extract` — calls `rxExtract.ai.ts` on uploaded photo → returns structured med list
- `GET /prescriptions/:appointmentId` — patient fetches own prescription

**App screens**
- `(doctor)/appointment/[id].tsx` — add diagnosis notes + prescription items (or upload photo → AI extract)
- `(patient)/prescription/[appointmentId].tsx` — view prescription, one-tap "Add to Vault" for each med
- `(patient)/dashboard.tsx` — prescription badge on past appointments

---

## ⬜ Phase 6 — Drug Interaction Alerts

**Server**
- After any medication is added (vault or prescription sync), run `interaction-rules.ts` against active meds
- If clash detected → call `interaction.ai.ts` for bilingual explanation → create Notification
- `GET /notifications` — list unread notifications
- `POST /notifications/:id/read` — mark read

**App screens**
- `(patient)/notifications.tsx` — notification list with interaction alert cards
- In-app alert banner when interaction detected on add-medication screen

---

## ⬜ Phase 7 — Admin Panel

**Server**
- `GET /admin/doctors/pending` — unverified doctors
- `POST /admin/doctors/:id/verify` — set `verified: true`
- `GET /admin/stats` — platform counts

**App screens**
- `(admin)/index.tsx` — pending doctor verification queue + verify button
- Basic platform stats dashboard

---

## ⬜ Phase 8 — Polish + Deploy

- Push notifications: Expo Push tokens registered on login, sent on appointment_booked + interaction_alert
- i18n: wire all new screens to `en.ts` / `hi.ts` translation keys
- Error boundaries + loading skeletons on all screens
- AWS deploy: Lambda + API Gateway, RDS t4g.micro, S3, SES, SST v3

---

## Notes

- Never call `prisma.$executeRaw` or run migrations without explicit confirmation.
- AI calls are always server-side — never expose `ANTHROPIC_API_KEY` to the app bundle.
- Drug interaction *detection* stays in `interaction-rules.ts` (deterministic). Claude only explains.
- Slot generation is in-process (no queue needed at this scale). Summary generation uses the `jobs.ts` async runner.
