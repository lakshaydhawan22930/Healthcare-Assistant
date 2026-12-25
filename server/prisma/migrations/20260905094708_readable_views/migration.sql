-- Read-only convenience views for browsing in pgAdmin: show the human-readable
-- doctor/patient `code` instead of the internal cuid foreign keys. Purely for
-- inspection — the app and all real relations are untouched.

CREATE OR REPLACE VIEW meditrack.prescription_readable AS
SELECT
  rx.id                           AS prescription_id,
  d.code                          AS doctor_code,
  d.name                          AS doctor_name,
  p.code                          AS patient_code,
  p.name                          AS patient_name,
  rx."diagnosisNotes"             AS diagnosis_notes,
  rx.items,
  rx."fileUrl"                    AS file_url,
  rx."createdAt"                  AS created_at
FROM meditrack."Prescription" rx
JOIN meditrack."Doctor" d          ON d.id = rx."doctorId"
JOIN meditrack."PatientProfile" p  ON p.id = rx."patientId";

CREATE OR REPLACE VIEW meditrack.appointment_readable AS
SELECT
  a.id                             AS appointment_id,
  d.code                           AS doctor_code,
  d.name                           AS doctor_name,
  p.code                           AS patient_code,
  p.name                           AS patient_name,
  a.status,
  a."slotStart"                    AS slot_start,
  a."slotEnd"                      AS slot_end,
  a."symptomText"                  AS symptom_text,
  a."createdAt"                    AS created_at
FROM meditrack."Appointment" a
JOIN meditrack."Doctor" d          ON d.id = a."doctorId"
JOIN meditrack."PatientProfile" p  ON p.id = a."patientId";
