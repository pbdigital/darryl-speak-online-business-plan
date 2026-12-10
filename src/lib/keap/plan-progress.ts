/**
 * Checks behind the Started and Member Plan tags. Pure, so they can be unit
 * tested without the plan stores.
 *
 * Member plans were copied into the new year already filled in, with every
 * section's updated_at set to the moment the plan row was created. So
 * "the agent saved something this year" means a section saved after its plan
 * was created. A brand-new free plan meets the same rule on its first save.
 */

export interface SavedSection {
  section_key: string;
  data: unknown;
  updated_at: string;
}

/** A save within this long of the plan being created counts as part of creating it. */
const CREATED_GRACE_MS = 5_000;

/** True when the value holds an answer: non-blank text, a number, true, or a list or object holding one. */
export function hasAnswer(value: unknown): boolean {
  if (typeof value === 'string') return value.trim() !== '';
  if (typeof value === 'number') return Number.isFinite(value) && value !== 0;
  if (typeof value === 'boolean') return value;
  if (Array.isArray(value)) return value.some(hasAnswer);
  if (value && typeof value === 'object') return Object.values(value).some(hasAnswer);
  return false;
}

/** True when the agent has saved at least one answer since the plan was created. */
export function hasSavedSinceCreated(planCreatedAt: string, sections: SavedSection[]): boolean {
  const created = Date.parse(planCreatedAt);
  if (Number.isNaN(created)) return false;
  return sections.some(
    (s) => Date.parse(s.updated_at) > created + CREATED_GRACE_MS && hasAnswer(s.data)
  );
}

/** True when every section key has saved data that passes `isComplete`. */
export function allSectionsComplete(
  sectionKeys: readonly string[],
  sections: SavedSection[],
  isComplete: (sectionKey: string, data: Record<string, unknown>) => boolean
): boolean {
  return sectionKeys.every((key) => {
    const section = sections.find((s) => s.section_key === key);
    const data = section?.data;
    return !!data && typeof data === 'object' && isComplete(key, data as Record<string, unknown>);
  });
}
