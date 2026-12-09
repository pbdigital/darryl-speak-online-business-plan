/**
 * Moving around inside a plan section.
 *
 * Each section runs Overview (step 0), its parts, then Complete (the last
 * step). Plain functions only, so node tests can run them.
 */

export interface EditableStep {
  step: number;
  name: string;
}

/**
 * The parts of a section someone can go back and edit, in order. Leaves out
 * Overview (step 0) and Complete (the highest step).
 */
export function editableSteps(stepNames: Record<number, string>): EditableStep[] {
  const steps = Object.keys(stepNames)
    .map(Number)
    .filter((step) => Number.isInteger(step))
    .sort((a, b) => a - b);
  const last = steps[steps.length - 1];
  return steps
    .filter((step) => step > 0 && step !== last)
    .map((step) => ({ step, name: stepNames[step] }));
}

/**
 * The furthest step the progress stepper may jump to. A finished section
 * unlocks every step, even on a browser that never walked through it (the
 * step reached is kept per browser, the answers come from the server).
 */
export function furthestReachableStep(
  highestStepReached: number,
  totalSteps: number,
  sectionComplete: boolean
): number {
  return sectionComplete ? totalSteps - 1 : highestStepReached;
}

export const SECTION_TITLES: Record<number, string> = {
  1: "Annual Reflection",
  2: "SWOT Analysis",
  3: "Income Planning",
  4: "Mindset",
  5: "Accountability",
};

/**
 * The section to send someone to after they finish `current`: the next
 * unfinished one after it, wrapping round to the start, or null when every
 * section is finished. `finished[0]` is Section 1. Sections can be done in
 * any order, so the next number may already be finished.
 */
export function nextUnfinishedSection(current: number, finished: boolean[]): number | null {
  const total = finished.length;
  for (let offset = 1; offset < total; offset++) {
    const section = ((current - 1 + offset) % total) + 1;
    if (!finished[section - 1]) return section;
  }
  return null;
}
