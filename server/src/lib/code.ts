/**
 * Human-readable ID for a doctor or patient: ID(4)-JOIN_MONTH(2)-JOIN_YEAR(2).
 * `id` is the row's own autoincrement primary key (unique by construction, race-condition-safe);
 * month/year come from the row's own `createdAt` (= when they joined the app).
 */
export function formatEntityCode(id: number, createdAt: Date): string {
  const mm = String(createdAt.getMonth() + 1).padStart(2, "0");
  const yy = String(createdAt.getFullYear()).slice(-2);
  return `${String(id).padStart(4, "0")}-${mm}-${yy}`;
}
