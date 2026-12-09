"use client";

import { Pencil } from "lucide-react";
import { editableSteps } from "@/lib/section-navigation";

interface EditAnswersPanelProps {
  /** The section's step names, Overview and Complete included. */
  stepNames: Record<number, string>;
  onEdit?: (step: number) => void;
}

/**
 * Shown on a finished section's Complete page, so going back in to change an
 * answer doesn't depend on finding the check marks at the top.
 */
export function EditAnswersPanel({ stepNames, onEdit }: EditAnswersPanelProps) {
  const steps = editableSteps(stepNames);
  if (!onEdit || steps.length === 0) return null;

  return (
    <section
      aria-labelledby="edit-answers-heading"
      className="mb-10 rounded-3xl border-2 border-slate-100 bg-white p-8 shadow-sm"
    >
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e8f4f8]">
          <Pencil className="h-5 w-5 text-[#1a2744]" />
        </div>
        <div>
          <h2 id="edit-answers-heading" className="text-lg font-bold text-slate-900">
            Edit Your Answers
          </h2>
          <p className="text-sm text-slate-500">
            Pick a part to change. Your changes save as you go.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        {steps.map(({ step, name }) => (
          <button
            key={step}
            type="button"
            onClick={() => onEdit(step)}
            className="inline-flex items-center gap-2 rounded-full border-2 border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:border-[#1a2744] hover:bg-slate-50 hover:text-slate-900"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit {name}
          </button>
        ))}
      </div>
    </section>
  );
}
