"use client";

import { useSyncExternalStore } from "react";
import { useSectionProgress } from "@/hooks/use-section-progress";
import { useHydrateAllStores } from "@/hooks/use-hydrate-all-stores";
import type { SectionKey } from "@/lib/api";
import { nextUnfinishedSection, SECTION_TITLES } from "@/lib/section-navigation";

const noopSubscribe = () => () => {};

const SECTION_KEYS: Record<number, SectionKey> = {
  1: "reflection",
  2: "swot",
  3: "income-planning",
  4: "mindset",
  5: "accountability",
};

export interface NextSection {
  href: string;
  /** For the big button on the Complete page. */
  label: string;
  /** For the bottom bar. */
  shortLabel: string;
}

/**
 * Where a finished section's Continue button goes: the next unfinished
 * section, or the whole plan once all five are done.
 */
export function useNextSection(current: number): NextSection {
  // A section page only loads its own answers, so load the other four too.
  // The current one is left alone, because its store may hold unsaved edits.
  useHydrateAllStores(SECTION_KEYS[current]);
  // Progress comes from stores that differ between server and browser, so
  // use the plain next section until mounted.
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const { sectionProgress } = useSectionProgress();
  const finished = sectionProgress.map((progress) => progress === 100);
  const next = mounted
    ? nextUnfinishedSection(current, finished)
    : current < finished.length ? current + 1 : null;

  if (next === null) {
    return { href: "/plan/print", label: "View Your Whole Plan", shortLabel: "View Whole Plan" };
  }
  return {
    href: `/plan/section-${next}`,
    label: `Continue to Section ${next}: ${SECTION_TITLES[next]}`,
    shortLabel: `Continue to Section ${next}`,
  };
}
