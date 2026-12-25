/** Drug-class groups — lets "Amoxicillin" match a recorded "penicillin" allergy, etc. */
export const DRUG_CLASS_ALIASES: string[][] = [
  ["penicillin", "amoxicillin", "ampicillin", "augmentin", "amoxyclav", "amoxiclav"],
  ["nsaid", "ibuprofen", "aspirin", "naproxen", "diclofenac"],
  ["sulfa", "sulfamethoxazole", "co-trimoxazole", "bactrim", "cotrimoxazole"],
  ["cephalosporin", "cefixime", "cefpodoxime", "ceftriaxone"],
];

/** Known dangerous drug-drug combinations: [substring A, substring B, reason]. */
export const DANGEROUS_PAIRS: [string, string, string][] = [
  ["warfarin", "aspirin", "Increased bleeding risk when combined with an anticoagulant."],
  ["warfarin", "ibuprofen", "NSAIDs increase bleeding risk in patients on warfarin."],
  ["warfarin", "naproxen", "NSAIDs increase bleeding risk in patients on warfarin."],
  ["lisinopril", "spironolactone", "Combination can cause dangerously high potassium levels (hyperkalemia)."],
  ["enalapril", "spironolactone", "Combination can cause dangerously high potassium levels (hyperkalemia)."],
  ["ramipril", "spironolactone", "Combination can cause dangerously high potassium levels (hyperkalemia)."],
  ["metformin", "contrast", "Risk of lactic acidosis when combined with iodinated contrast dye."],
  ["sildenafil", "nitrate", "Can cause a severe, dangerous drop in blood pressure."],
  ["tadalafil", "nitrate", "Can cause a severe, dangerous drop in blood pressure."],
];
