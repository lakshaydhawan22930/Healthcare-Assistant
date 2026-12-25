import { DANGEROUS_PAIRS, DRUG_CLASS_ALIASES } from "./interaction-rules";

export interface InteractionFinding {
  severity: "critical" | "high" | "moderate";
  drug: string;
  against: string;
  reason: string;
  kind: "allergy" | "drug-drug";
}

const norm = (s: string) => s.toLowerCase().trim();

/**
 * Deterministic interaction/allergy detection — the model never decides what's dangerous,
 * it only explains a finding this function already made. See interaction-rules.ts.
 */
export function checkInteractions(
  newDrugs: string[],
  activeMedications: string[],
  allergies: string[]
): InteractionFinding[] {
  const findings: InteractionFinding[] = [];

  for (const newDrug of newDrugs) {
    const nd = norm(newDrug);
    if (!nd) continue;

    for (const allergy of allergies) {
      const a = norm(allergy);
      if (!a) continue;
      const sameClass = DRUG_CLASS_ALIASES.some(
        (group) => group.some((g) => nd.includes(g)) && group.some((g) => a.includes(g))
      );
      if (nd.includes(a) || a.includes(nd) || sameClass) {
        findings.push({
          severity: "critical",
          drug: newDrug,
          against: `allergy: ${allergy}`,
          reason: `Patient has a recorded allergy to ${allergy}.`,
          kind: "allergy",
        });
      }
    }

    for (const active of activeMedications) {
      const am = norm(active);
      if (!am || am === nd) continue;
      for (const [a, b, reason] of DANGEROUS_PAIRS) {
        if ((nd.includes(a) && am.includes(b)) || (nd.includes(b) && am.includes(a))) {
          findings.push({ severity: "high", drug: newDrug, against: active, reason, kind: "drug-drug" });
        }
      }
    }
  }

  return findings;
}
