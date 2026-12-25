# MediTrack — Intent

## The Problem

In India, a patient seeing a new doctor arrives with no usable record. They recall what they remember, the doctor asks the same questions they've answered a dozen times, and critical details — a drug allergy, a past surgery, a chronic condition — get missed because the patient forgot or didn't know it mattered. The result is wasted consultation time and avoidable clinical risk.

## What MediTrack Fixes

Patients own a **Medical Vault**: a single, structured health record that travels with them. When they book any appointment on the platform, the doctor automatically receives an **AI-generated Patient Summary** — a clinical brief they can read in under two minutes — before the patient even walks in. The Red Flags section surfaces allergies and dangerous drug combinations immediately, so the doctor can focus on the visit rather than the history-taking.

## Who It's For

| User | Core job-to-be-done |
|---|---|
| **Patient** | Keep one complete health record; find the right doctor; never repeat history again |
| **Doctor** | Arrive at every appointment already briefed; write prescriptions that sync back to the patient's vault |
| **Admin** | Verify doctors and keep the platform trustworthy |

## Design Principles

- **No diagnosis by AI.** Claude triage routes patients to the right specialty and explains drug interactions in plain language — it never prescribes or diagnoses.
- **Missing data is stated, never estimated.** Every AI output shows "Not recorded" for absent fields rather than filling gaps.
- **India-first.** Hindi/English bilingual UI, Indian doctor specialties, local hospital context, INR pricing, Expo Push over APNs/FCM.
- **Patient data sovereignty.** Patients add their own records; doctors can only add entries for appointments they own.

## What Success Looks Like

A patient books a cardiology appointment. By the time the doctor opens their dashboard, MediTrack has already assembled: the patient's current medications (with a flag for a known statin-allergy clash), their family history of heart disease, and their reason for visit in their own words. The consultation starts 10 minutes earlier and ends with a prescription that automatically appears in the patient's vault.
