import type { PatientSummary } from "@meditrack/shared";
import { Prisma } from "@prisma/client";
import { prisma } from "../db";
import { aiEnabled, AI_MODEL } from "../ai/client";
import { aiPatientSummary, type PatientBundle } from "../ai/summary.ai";
import { notify } from "./notification.service";

/** Assemble the structured patient bundle the summary is generated from. */
async function buildBundle(appointmentId: number): Promise<{
  bundle: PatientBundle;
  doctorUserId: number;
  patientName: string;
}> {
  const appt = await prisma.appointment.findUnique({
    where: { id: appointmentId },
    include: {
      doctor: { select: { userId: true } },
      patient: {
        include: {
          user: { select: { name: true } },
          medications: {
            where: { isActive: true },
            include: { prescribedByDoctor: { include: { user: { select: { name: true } } } } },
          },
          medicalRecords: { orderBy: { recordDate: "desc" } },
        },
      },
    },
  });
  if (!appt) throw new Error(`appointment ${appointmentId} not found`);

  const p = appt.patient;
  const family = (p.familyHistory as { condition: string; relation: string }[]) ?? [];
  const chronic =
    (p.chronicConditions as { name: string; since?: string; controlled?: boolean }[]) ?? [];

  const pastIllnesses = p.medicalRecords
    .filter((r) => r.type === "past_illness" || r.type === "surgery" || r.type === "hospitalization")
    .map((r) => {
      const d = (r.details ?? {}) as Record<string, unknown>;
      return {
        name: r.title,
        year: String(new Date(r.recordDate).getFullYear()),
        outcome: typeof d.outcome === "string" ? d.outcome : undefined,
      };
    });

  const recentLabResults = p.medicalRecords
    .filter((r) => r.type === "lab_report")
    .slice(0, 6)
    .map((r) => {
      const d = (r.details ?? {}) as Record<string, unknown>;
      return {
        test: r.title,
        value: typeof d.value === "string" ? d.value : JSON.stringify(d),
        date: new Date(r.recordDate).toISOString().slice(0, 10),
        flag: typeof d.flag === "string" ? d.flag : "unknown",
      };
    });

  const bundle: PatientBundle = {
    patient: {
      name: p.user.name,
      age: p.age,
      bloodGroup: p.bloodGroup && p.bloodGroup !== "unknown" ? p.bloodGroup : "Not recorded",
      allergies: p.allergies ?? [],
    },
    familyHistory: family,
    chronicConditions: chronic,
    pastIllnesses,
    currentMedications: p.medications.map((m) => ({
      name: m.name,
      dose: m.dosage,
      frequency: m.frequency,
      prescribedBy: m.prescribedByDoctor?.user.name ?? "Not recorded",
    })),
    recentLabResults,
    reasonForVisit: appt.symptomText,
    todayISO: new Date().toISOString().slice(0, 10),
  };

  return { bundle, doctorUserId: appt.doctor.userId, patientName: p.user.name };
}

/** No-LLM summary — still a usable brief, built straight from the structured data. */
function deterministicSummary(b: PatientBundle): PatientSummary {
  const redFlags: PatientSummary["redFlags"] = [];
  for (const a of b.patient.allergies) {
    redFlags.push({
      severity: "high",
      item: `Drug/substance allergy: ${a}`,
      detail: `Patient has a recorded allergy to ${a}. Avoid prescribing it or related agents.`,
      sourceField: "allergies",
    });
  }
  for (const c of b.chronicConditions) {
    if (c.controlled === false) {
      redFlags.push({
        severity: "moderate",
        item: `Uncontrolled ${c.name}`,
        detail: `${c.name}${c.since ? ` (since ${c.since})` : ""} is recorded as not currently controlled.`,
        sourceField: "chronicConditions",
      });
    }
  }
  for (const l of b.recentLabResults) {
    if (l.flag && l.flag.toLowerCase() === "high") {
      redFlags.push({
        severity: "moderate",
        item: `Abnormal lab: ${l.test}`,
        detail: `${l.test} = ${l.value} (flagged high) on ${l.date}.`,
        sourceField: "recentLabResults",
      });
    }
  }

  const line = (s: string) => s || "Not recorded";
  const md = `## Patient Summary — ${b.patient.name}

_Generated ${b.todayISO} · non-AI summary_

### Red Flags / Alerts
${redFlags.length ? redFlags.map((r) => `- **${r.severity.toUpperCase()}** — ${r.item}: ${r.detail}`).join("\n") : "- None identified from recorded data."}

### Patient Snapshot
- Name: ${b.patient.name}
- Age: ${b.patient.age ?? "Not recorded"}
- Blood group: ${b.patient.bloodGroup}
- Known allergies: ${b.patient.allergies.length ? b.patient.allergies.join(", ") : "None recorded"}

### Genetic / Family History
${b.familyHistory.length ? b.familyHistory.map((f) => `- ${f.condition} (${f.relation})`).join("\n") : "- Not recorded"}

### Chronic Conditions
${b.chronicConditions.length ? b.chronicConditions.map((c) => `- ${c.name}${c.since ? `, since ${c.since}` : ""}${c.controlled === false ? " — not controlled" : c.controlled ? " — controlled" : ""}`).join("\n") : "- None recorded"}

### Past Illnesses & Treatments
${b.pastIllnesses.length ? b.pastIllnesses.map((i) => `- ${i.name}${i.year ? ` (${i.year})` : ""}${i.outcome ? ` — ${i.outcome}` : ""}`).join("\n") : "- Not recorded"}

### Current Medications
${b.currentMedications.length ? b.currentMedications.map((m) => `- ${m.name} ${m.dose}, ${m.frequency} (prescribed by ${m.prescribedBy})`).join("\n") : "- None recorded"}

### Recent Lab Results
${b.recentLabResults.length ? b.recentLabResults.map((l) => `- ${l.test}: ${l.value} (${l.flag}) — ${l.date}`).join("\n") : "- None recorded"}

### Reason for Today's Visit
${line(b.reasonForVisit)}
`;

  return {
    snapshot: {
      name: b.patient.name,
      age: b.patient.age ?? "Not recorded",
      bloodGroup: b.patient.bloodGroup,
      knownAllergies: b.patient.allergies,
    },
    familyHistory: b.familyHistory.map((f) => `${f.condition} (${f.relation})`),
    chronicConditions: b.chronicConditions.map(
      (c) => `${c.name}${c.since ? `, since ${c.since}` : ""}${c.controlled === false ? " (not controlled)" : ""}`
    ),
    pastIllnesses: b.pastIllnesses.map((i) => `${i.name}${i.year ? ` (${i.year})` : ""}${i.outcome ? ` — ${i.outcome}` : ""}`),
    currentMedications: b.currentMedications,
    recentLabResults: b.recentLabResults,
    reasonForVisit: b.reasonForVisit,
    redFlags,
    markdown: md,
  };
}

/** Job body: generate + persist the summary for one appointment, then notify the doctor. */
export async function generateSummary(appointmentId: number): Promise<void> {
  const { bundle, doctorUserId, patientName } = await buildBundle(appointmentId);

  let summary: PatientSummary;
  let modelUsed: string;
  try {
    if (aiEnabled) {
      summary = await aiPatientSummary(bundle);
      modelUsed = AI_MODEL;
    } else {
      summary = deterministicSummary(bundle);
      modelUsed = "deterministic";
    }
  } catch (err) {
    await prisma.patientSummary.update({
      where: { appointmentId },
      data: { status: "failed", error: (err as Error).message },
    });
    throw err; // let the job queue retry
  }

  await prisma.patientSummary.update({
    where: { appointmentId },
    data: {
      status: "ready",
      contentJson: summary as unknown as Prisma.InputJsonValue,
      contentMarkdown: summary.markdown,
      redFlags: summary.redFlags as unknown as Prisma.InputJsonValue,
      modelUsed,
      error: null,
      generatedAt: new Date(),
    },
  });

  await notify(
    doctorUserId,
    "summary_ready",
    "Patient summary ready",
    `The AI summary for ${patientName} is ready to view.`,
    { appointmentId }
  );
}
