"use client";

import { useState, useEffect } from "react";
import { SectionsCompleteCount } from "@/components/business-plan/sections-complete-count";
import Link from "next/link";
import { EditAnswersPanel } from "@/components/business-plan/ui/edit-answers-panel";
import { useNextSection } from "@/hooks/use-next-section";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Trophy,
  DollarSign,
  Target,
  Phone,
  ListChecks,
  AlertCircle,
  ChevronRight,
} from "lucide-react";
import { useBusinessPlanStore, STEP_NAMES, type IncompleteStep } from "@/stores/business-plan-store";
import { PrintPlanLink } from "@/components/business-plan/print/print-plan-link";
import { useSectionDoneEvent } from "@/lib/keap/track";
import { createClient } from "@/lib/supabase/client";
import { COACHING_CALL_URL, joinUrl } from "@/config/power-agent-offer";
import { StepContainer } from "@/components/business-plan/ui";
import { CURRENT_PLAN_YEAR } from "@/lib/constants";

interface StepCompleteProps {
  startTime?: number;
  onNavigateToStep?: (step: number) => void;
}

// Almost There View - shown when steps 1-8 are not all complete
function AlmostThereView({
  incompleteSteps,
  onNavigateToStep
}: {
  incompleteSteps: IncompleteStep[];
  onNavigateToStep?: (step: number) => void;
}) {
  const firstIncompleteStep = incompleteSteps[0];

  return (
    <StepContainer>
      {/* Header */}
      <header className="relative mb-10">
        <div className="relative z-10 mb-4">
          <span className="inline-flex items-center gap-2 rounded-full bg-amber-500 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-white">
            <AlertCircle className="h-3 w-3" />
            Almost There
          </span>
        </div>

        <h1 className="relative z-10 mb-3 text-4xl font-black tracking-tight text-slate-900 md:text-5xl">
          A Few Things{" "}
          <span className="relative">
            <span className="relative z-10">Left</span>
            <span className="absolute bottom-1 left-0 -z-0 h-3 w-full bg-amber-100" />
          </span>
        </h1>

        <p className="relative z-10 max-w-lg text-lg text-slate-600">
          Complete these items to finish your Income Plan.
        </p>
      </header>

      {/* Incomplete Steps List */}
      <div className="mb-10 overflow-hidden rounded-3xl border-2 border-amber-200 bg-white shadow-sm">
        <div className="border-b border-amber-100 bg-amber-50 px-8 py-5">
          <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-amber-700">
            <AlertCircle className="h-4 w-4" />
            {incompleteSteps.length} {incompleteSteps.length === 1 ? 'Step' : 'Steps'} Remaining
          </h3>
        </div>
        <div className="divide-y divide-slate-100">
          {incompleteSteps.map((step) => (
            <button
              key={step.stepNumber}
              onClick={() => onNavigateToStep?.(step.stepNumber)}
              className="flex w-full items-center justify-between px-8 py-5 text-left transition-colors hover:bg-slate-50"
            >
              <div className="flex items-center gap-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 text-sm font-bold text-amber-700">
                  {step.stepNumber}
                </div>
                <div>
                  <div className="font-semibold text-slate-900">
                    Step {step.stepNumber}: {step.stepName}
                  </div>
                  <div className="text-sm text-slate-500">
                    {step.missingCount} {step.missingCount === 1 ? 'item' : 'items'} remaining
                  </div>
                </div>
              </div>
              <ChevronRight className="h-5 w-5 text-slate-400" />
            </button>
          ))}
        </div>
      </div>

      {/* Primary CTA */}
      <div className="text-center">
        <button
          onClick={() => onNavigateToStep?.(firstIncompleteStep.stepNumber)}
          className="group inline-flex items-center gap-2 rounded-full bg-[#1a2744] px-8 py-4 text-sm font-bold uppercase tracking-wider text-white shadow-lg transition-all hover:scale-[1.02] hover:bg-slate-700 hover:shadow-xl active:scale-[0.98]"
        >
          Go to Step {firstIncompleteStep.stepNumber}: {firstIncompleteStep.stepName}
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </button>
        <p className="mt-4 text-sm text-slate-400">
          Or return to the{" "}
          <Link href="/plan" className="text-slate-600 underline hover:text-slate-800">
            dashboard
          </Link>
        </p>
      </div>
    </StepContainer>
  );
}

// "Now get help hitting it": free users are invited to coaching (or to join),
// members get the coaching-call link when one is set.
function CoachingCard({ transactions }: { transactions: number }) {
  const [viewer, setViewer] = useState<{
    isMember: boolean;
    email: string;
    firstName: string | null;
    lastName: string | null;
  } | null>(null);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return;
      const { data: profile } = await supabase
        .from("profiles")
        .select("account_type, first_name, last_name")
        .eq("id", user.id)
        .single();
      setViewer({
        isMember: profile?.account_type === "member",
        email: user.email ?? "",
        firstName: profile?.first_name ?? null,
        lastName: profile?.last_name ?? null,
      });
    });
  }, []);

  if (!viewer) return null;
  if (viewer.isMember && !COACHING_CALL_URL) return null;

  const href =
    COACHING_CALL_URL ||
    joinUrl({
      placement: "section-3",
      person: { email: viewer.email, firstName: viewer.firstName, lastName: viewer.lastName },
    });
  const goal =
    transactions > 0
      ? `You've set a goal of ${transactions} ${transactions === 1 ? "transaction" : "transactions"}.`
      : "You've set your goal.";

  return (
    <section className="mb-10 overflow-hidden rounded-3xl bg-[#1a2744] p-8 text-white shadow-lg">
      <p className="mb-2 text-xs font-bold uppercase tracking-widest text-blue-200">Now get help hitting it</p>
      <h2 className="mb-3 text-2xl font-bold">{goal}</h2>
      <p className="mb-6 max-w-xl text-slate-300">
        {viewer.isMember
          ? "Bring your numbers to a live coaching call with Darryl and leave with a plan for this week."
          : "Darryl coaches POWER AGENTS live every week on exactly this."}
      </p>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="group inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold uppercase tracking-wider text-[#1a2744] transition-colors hover:bg-[#e8f4f8]"
      >
        {COACHING_CALL_URL ? "Join a live coaching call" : "Become a POWER AGENT"}
        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
      </a>
    </section>
  );
}

// Section Complete View - shown when all steps 1-8 are complete
function SectionCompleteView({
  startTime,
  onNavigateToStep,
}: {
  startTime?: number;
  onNavigateToStep?: (step: number) => void;
}) {
  const next = useNextSection(3);
  const { calculated, incomePlanning } = useBusinessPlanStore();

  const hasCap = (incomePlanning.brokerCapAmount || 0) > 0;
  const finalGci = hasCap ? calculated.adjustedGciNeeded : calculated.gciNeeded;

  // Calculate time spent
  const timeSpent = startTime
    ? Math.round((Date.now() - startTime) / 1000 / 60)
    : 0;

  return (
    <StepContainer>
      {/* Header */}
      <header className="relative mb-10">
        <div className="absolute -right-4 top-0 hidden opacity-10 md:right-0 md:block">
          <Trophy className="h-32 w-32 text-[#1a2744]" strokeWidth={1} />
        </div>

        <div className="relative z-10 mb-4">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#1a2744] px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-white">
            Complete
          </span>
        </div>

        <h1 className="relative z-10 mb-3 text-4xl font-black tracking-tight text-slate-900 md:text-5xl">
          Section{" "}
          <span className="relative">
            <span className="relative z-10">Complete</span>
            <span className="absolute bottom-1 left-0 -z-0 h-3 w-full bg-[#e8f4f8]" />
          </span>
        </h1>

        <p className="relative z-10 max-w-lg text-lg text-slate-600">
          You&apos;ve mapped out your entire income plan for {CURRENT_PLAN_YEAR}. Now it&apos;s time to make it happen.
        </p>
      </header>

      {/* Summary Card */}
      <div className="mb-10 overflow-hidden rounded-3xl border-2 border-slate-100 bg-white shadow-sm">
        <div className="border-b border-slate-100 bg-[#e8f4f8]/30 px-8 py-5">
          <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-[#1a2744]">
            <Trophy className="h-4 w-4" /> Your Income Plan Summary
          </h3>
        </div>
        <div className={`grid gap-6 p-8 ${timeSpent > 0 ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e8f4f8]">
              <DollarSign className="h-5 w-5 text-[#1a2744]" />
            </div>
            <div>
              <div className="text-2xl font-bold text-slate-900">
                {new Intl.NumberFormat("en-US", {
                  style: "currency",
                  currency: "USD",
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 0,
                }).format(finalGci)}
              </div>
              <div className="text-xs text-slate-500">GCI Goal</div>
            </div>
          </div>
          {timeSpent > 0 && (
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e8f4f8]">
                <Clock className="h-5 w-5 text-[#1a2744]" />
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900">
                  ~{timeSpent}
                </div>
                <div className="text-xs text-slate-500">Minutes Invested</div>
              </div>
            </div>
          )}
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e8f4f8]">
              <CheckCircle2 className="h-5 w-5 text-[#1a2744]" />
            </div>
            <div>
              <div className="text-2xl font-bold text-slate-900"><SectionsCompleteCount /></div>
              <div className="text-xs text-slate-500">Sections Complete</div>
            </div>
          </div>
        </div>
      </div>

      {/* Key Metrics */}
      <section className="mb-10">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e8f4f8]">
            <Target className="h-5 w-5 text-[#1a2744]" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">Your Key Numbers</h2>
            <p className="text-sm text-slate-500">The metrics that will drive your success</p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border-2 border-slate-100 bg-white p-6 text-center">
            <div className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#e8f4f8]">
              <DollarSign className="h-5 w-5 text-[#1a2744]" />
            </div>
            <p className="mb-1 text-xs font-bold uppercase tracking-wide text-slate-500">
              GCI Goal
            </p>
            <p className="text-2xl font-extrabold text-[#1a2744]">
              {new Intl.NumberFormat("en-US", {
                style: "currency",
                currency: "USD",
                minimumFractionDigits: 0,
                maximumFractionDigits: 0,
              }).format(finalGci)}
            </p>
          </div>
          <div className="rounded-2xl border-2 border-slate-100 bg-white p-6 text-center">
            <div className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#e8f4f8]">
              <Target className="h-5 w-5 text-[#1a2744]" />
            </div>
            <p className="mb-1 text-xs font-bold uppercase tracking-wide text-slate-500">
              Transactions Needed
            </p>
            <p className="text-2xl font-extrabold text-[#1a2744]">
              {calculated.totalTransactionsNeeded}
            </p>
          </div>
          <div className="rounded-2xl border-2 border-slate-100 bg-white p-6 text-center">
            <div className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#e8f4f8]">
              <Phone className="h-5 w-5 text-[#1a2744]" />
            </div>
            <p className="mb-1 text-xs font-bold uppercase tracking-wide text-slate-500">
              Daily Reach-Outs
            </p>
            <p className="text-2xl font-extrabold text-[#1a2744]">
              {calculated.dailyReachOuts.toFixed(0)}
            </p>
          </div>
        </div>
      </section>

      {/* Next Steps */}
      <section className="mb-10">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e8f4f8]">
            <ListChecks className="h-5 w-5 text-[#1a2744]" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">What&apos;s Next?</h2>
            <p className="text-sm text-slate-500">Your path to achieving these goals</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-start gap-4 rounded-2xl border-2 border-slate-100 bg-white p-5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1a2744] text-sm font-bold text-white">
              1
            </span>
            <div>
              <p className="font-semibold text-slate-900">Section 4: Mindset, Self-Care & Motivation</p>
              <p className="text-sm text-slate-500">Build the mental foundation for success</p>
            </div>
          </div>
          <div className="flex items-start gap-4 rounded-2xl border-2 border-slate-100 bg-white p-5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1a2744] text-sm font-bold text-white">
              2
            </span>
            <div>
              <p className="font-semibold text-slate-900">Section 5: Accountability & Progress Tracking</p>
              <p className="text-sm text-slate-500">Create your action plan and tracking systems</p>
            </div>
          </div>
          <div className="flex items-start gap-4 rounded-2xl border-2 border-slate-100 bg-white p-5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1a2744] text-sm font-bold text-white">
              3
            </span>
            <div>
              <p className="font-semibold text-slate-900">Start Tracking Daily Activities</p>
              <p className="text-sm text-slate-500">Review your progress weekly to stay on track</p>
            </div>
          </div>
        </div>
      </section>

      <CoachingCard transactions={calculated.totalTransactionsNeeded} />

      <EditAnswersPanel stepNames={STEP_NAMES} onEdit={onNavigateToStep} />

      {/* Continue to Section 4 CTA */}
      <footer className="mt-12 rounded-2xl bg-gradient-to-r from-[#e8f4f8] to-white p-8 text-center">
        <p className="mb-4 text-sm font-medium text-slate-500">Ready for the next step?</p>
        <Link
          href={next.href}
          className="group inline-flex items-center gap-2 rounded-full bg-[#1a2744] px-8 py-4 text-sm font-bold uppercase tracking-wider text-white shadow-lg transition-all hover:scale-[1.02] hover:bg-slate-700 hover:shadow-xl active:scale-[0.98]"
        >
          {next.label}
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </Link>
        <p className="mt-4 text-sm text-slate-400">
          Or return to the{" "}
          <Link href="/plan" className="text-slate-600 underline hover:text-slate-800">
            dashboard
          </Link>
        </p>
        <div className="mt-4">
          <PrintPlanLink />
        </div>
      </footer>
    </StepContainer>
  );
}

export function StepComplete({ startTime, onNavigateToStep }: StepCompleteProps) {
  // Report the section as done once it's complete and saved (fire-and-forget).
  const sectionDone = useBusinessPlanStore((state) => state.getProgress() === 100 && !state.isDirty);
  useSectionDoneEvent("income-planning", sectionDone);
  const [showReveal, setShowReveal] = useState(true);
  const [revealPhase, setRevealPhase] = useState(0);

  // Get completion state from store - get function reference to avoid infinite loop
  const getIncompleteSteps = useBusinessPlanStore((state) => state.getIncompleteSteps);
  const incompleteSteps = getIncompleteSteps();

  // Check if all steps 1-8 are complete
  const allPriorStepsComplete = incompleteSteps.length === 0;

  // Elegant reveal sequence (only show if all prior steps are complete)
  useEffect(() => {
    if (!allPriorStepsComplete) {
      setShowReveal(false);
      return;
    }

    const timers = [
      setTimeout(() => setRevealPhase(1), 300),
      setTimeout(() => setRevealPhase(2), 800),
      setTimeout(() => setRevealPhase(3), 1300),
      setTimeout(() => setShowReveal(false), 2200),
    ];

    return () => timers.forEach(clearTimeout);
  }, [allPriorStepsComplete]);

  // Show "Almost There" view if prior steps are incomplete
  if (!allPriorStepsComplete) {
    return (
      <AlmostThereView
        incompleteSteps={incompleteSteps}
        onNavigateToStep={onNavigateToStep}
      />
    );
  }

  // Show reveal animation for celebration
  if (showReveal) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center bg-gradient-to-b from-[#e8f4f8]/30 via-white to-white px-4">
        <div
          className={`mb-6 transition-all duration-500 ${
            revealPhase >= 1
              ? "scale-100 opacity-100"
              : "scale-75 opacity-0"
          }`}
        >
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#1a2744]">
            {revealPhase >= 2 ? (
              <svg
                className="h-10 w-10 text-white"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.5}
              >
                <path
                  className="animate-draw-check"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M5 13l4 4L19 7"
                  style={{
                    strokeDasharray: 24,
                    strokeDashoffset: 24,
                  }}
                />
              </svg>
            ) : (
              <div className="h-10 w-10" />
            )}
          </div>
        </div>

        <h2
          className={`text-center text-2xl font-bold text-slate-900 transition-all duration-500 ${
            revealPhase >= 3
              ? "translate-y-0 opacity-100"
              : "translate-y-4 opacity-0"
          }`}
        >
          Section Complete
        </h2>
      </div>
    );
  }

  // Show full completion view
  return <SectionCompleteView startTime={startTime} onNavigateToStep={onNavigateToStep} />;
}
