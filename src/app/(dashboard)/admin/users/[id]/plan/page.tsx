import { getAdminUser, isMissingUser } from '@/lib/api/admin-users-server';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { calculateMetrics } from '@/lib/calculations';
import type { SectionOneData, Goal } from '@/stores/section-one-store';
import type {
  SectionTwoData,
  StrengthItem,
  WeaknessItem,
  OpportunityItem,
  ThreatItem,
} from '@/stores/section-two-store';
import type {
  IncomePlanningSection,
  CalculatedMetrics,
  MindsetSection,
  AccountabilitySection,
  ExpenseItem,
  GoalItem,
  ProjectMatrixData,
  IdealClientProfile,
  ProspectingActivity,
  MarketingActivity,
  QuarterlyMarketing,
  CommitmentContract,
} from '@/types/business-plan';

// --- Data fetching ---

interface UserInfo {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
}

interface PlanSection {
  section_key: string;
  data: Record<string, unknown>;
  updated_at: string;
}

async function getUserAndPlan(userId: string) {
  try {
    const data = await getAdminUser(userId, true);
    return {
      user: data.user as UserInfo,
      sections: (data.planSections ?? []) as PlanSection[],
    };
  } catch (error) {
    if (!isMissingUser(error)) throw error;
    return null;
  }
}

// --- Formatting helpers ---

function formatCurrency(value: number | null | undefined): string {
  if (value === null || value === undefined) return '-';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

function formatNumber(value: number | null | undefined, decimals = 1): string {
  if (value === null || value === undefined) return '-';
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  }).format(value);
}

function formatPercent(value: number | null | undefined): string {
  if (value === null || value === undefined) return '-';
  return `${value}%`;
}

function formatDateTime(dateString: string | null): string {
  if (!dateString) return '-';
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

// --- Display helpers ---

function TextValue({ value }: { value: string | null | undefined }) {
  if (!value || !value.trim()) {
    return <span className="text-sm italic text-gray-400">Not completed</span>;
  }
  return <p className="text-sm text-gray-900 whitespace-pre-wrap">{value}</p>;
}

function NumberValue({
  value,
  format = 'number',
}: {
  value: number | null | undefined;
  format?: 'currency' | 'number' | 'percent';
}) {
  if (value === null || value === undefined) {
    return <span className="text-sm italic text-gray-400">Not completed</span>;
  }
  const formatted =
    format === 'currency'
      ? formatCurrency(value)
      : format === 'percent'
        ? formatPercent(value)
        : formatNumber(value);
  return <span className="text-sm font-medium text-gray-900">{formatted}</span>;
}

function FieldRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="py-2">
      <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">
        {label}
      </dt>
      <dd className="mt-1">{children}</dd>
    </div>
  );
}

function EmptyList() {
  return (
    <p className="text-sm italic text-gray-400 py-2">No items added</p>
  );
}

// --- Section renderers ---

function ReflectionSection({
  data,
}: {
  data: Partial<SectionOneData>;
}) {
  const productionFields: { label: string; key: keyof SectionOneData; format: 'number' | 'currency' }[] = [
    { label: 'Listings Taken', key: 'listingsTaken', format: 'number' },
    { label: 'Seller Sides Closed', key: 'sellerSidesClosed', format: 'number' },
    { label: 'Buyer Sides Closed', key: 'buyerSidesClosed', format: 'number' },
    { label: 'Renter Transactions', key: 'renterTransactions', format: 'number' },
    { label: 'Gross Closed Commissions', key: 'grossClosedCommissions', format: 'currency' },
  ];

  const reflectionFields: { label: string; key: keyof SectionOneData }[] = [
    { label: 'Did you achieve your goals?', key: 'didAchieveGoals' },
    { label: 'Biggest struggles', key: 'biggestStruggles' },
    { label: 'Biggest accomplishment', key: 'biggestAccomplishment' },
    { label: 'How did you prospect?', key: 'prospectingMethods' },
    { label: 'What went well?', key: 'wantToContinue' },
  ];

  const newYearFields: { label: string; key: keyof SectionOneData }[] = [
    { label: 'Significant achievements', key: 'significantAchievements' },
    { label: 'Challenges and how they were overcome', key: 'challengesAndOvercoming' },
    { label: 'What I learned about myself', key: 'learnedAboutSelf' },
    { label: 'Grateful for', key: 'gratefulFor' },
    { label: 'Grateful people', key: 'gratefulPeople' },
    { label: 'Joyful moments', key: 'joyfulMoments' },
    { label: 'Most fulfilled when', key: 'mostFulfilled' },
    { label: 'Least satisfied with', key: 'leastSatisfied' },
    { label: 'Overall wellbeing', key: 'overallWellbeing' },
    { label: 'Core values alignment', key: 'coreValuesAlignment' },
    { label: 'Value priorities shift', key: 'valuePrioritiesShift' },
  ];

  const growthFields: { label: string; key: keyof SectionOneData }[] = [
    { label: 'Self-care priorities', key: 'selfCarePriorities' },
    { label: 'Nurturing wellbeing', key: 'nurturingWellbeing' },
    { label: 'Self-care methods', key: 'selfCareMethods' },
    { label: 'Skills to improve', key: 'skillsToImprove' },
    { label: 'Learning commitment', key: 'learningCommitment' },
    { label: 'Giving back to community', key: 'giveBackCommunity' },
    { label: 'Positive impact', key: 'positiveImpact' },
  ];

  const closingFields: { label: string; key: keyof SectionOneData }[] = [
    { label: 'Mantra', key: 'mantra' },
    { label: 'Accountability method', key: 'accountabilityMethod' },
    { label: 'Accountability partner', key: 'accountabilityPartner' },
    { label: 'Progress tracking tools', key: 'progressTrackingTools' },
    { label: 'Celebration milestones', key: 'celebrationMilestones' },
    { label: 'Reflection frequency', key: 'reflectionFrequency' },
    { label: 'Improvements and changes', key: 'improvementsAndChanges' },
    { label: 'Core importance', key: 'coreImportance' },
  ];

  const goals = (data.goals ?? []) as Goal[];
  const filledGoals = goals.filter((g) => g.title?.trim());

  return (
    <Card>
      <CardHeader>
        <CardTitle>1. Annual Reflection & Intention Setting</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Production Numbers */}
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-2">
            Production Numbers
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {productionFields.map((f) => (
              <FieldRow key={f.key} label={f.label}>
                <NumberValue
                  value={data[f.key] as number | null | undefined}
                  format={f.format}
                />
              </FieldRow>
            ))}
          </div>
        </div>

        {/* Reflection Questions */}
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-2">
            Year in Review
          </h3>
          <dl className="space-y-3">
            {reflectionFields.map((f) => (
              <FieldRow key={f.key} label={f.label}>
                <TextValue value={data[f.key] as string | undefined} />
              </FieldRow>
            ))}
          </dl>
        </div>

        {/* New Year's Reflection */}
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-2">
            New Year&apos;s Reflection
          </h3>
          <dl className="space-y-3">
            {newYearFields.map((f) => (
              <FieldRow key={f.key} label={f.label}>
                <TextValue value={data[f.key] as string | undefined} />
              </FieldRow>
            ))}
          </dl>
        </div>

        {/* Goals */}
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-2">Goals</h3>
          {filledGoals.length === 0 ? (
            <EmptyList />
          ) : (
            <div className="space-y-4">
              {filledGoals.map((goal, idx) => (
                <div
                  key={goal.id || idx}
                  className="rounded-lg border border-gray-200 p-4"
                >
                  <p className="font-medium text-gray-900">{goal.title}</p>
                  {goal.whyImportant && (
                    <FieldRow label="Why it's important">
                      <TextValue value={goal.whyImportant} />
                    </FieldRow>
                  )}
                  {goal.howToAchieve && (
                    <FieldRow label="How to achieve it">
                      <TextValue value={goal.howToAchieve} />
                    </FieldRow>
                  )}
                  {goal.immediateSteps?.filter((s) => s.trim()).length > 0 && (
                    <FieldRow label="Immediate steps">
                      <ul className="list-disc list-inside text-sm text-gray-900">
                        {goal.immediateSteps
                          .filter((s) => s.trim())
                          .map((step, i) => (
                            <li key={i}>{step}</li>
                          ))}
                      </ul>
                    </FieldRow>
                  )}
                  {goal.obstacles && (
                    <FieldRow label="Obstacles">
                      <TextValue value={goal.obstacles} />
                    </FieldRow>
                  )}
                  {goal.strategies && (
                    <FieldRow label="Strategies">
                      <TextValue value={goal.strategies} />
                    </FieldRow>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Self-Care & Growth */}
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-2">
            Self-Care & Growth
          </h3>
          <dl className="space-y-3">
            {growthFields.map((f) => (
              <FieldRow key={f.key} label={f.label}>
                <TextValue value={data[f.key] as string | undefined} />
              </FieldRow>
            ))}
          </dl>
        </div>

        {/* Closing */}
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-2">
            Mantra, Accountability & Celebration
          </h3>
          <dl className="space-y-3">
            {closingFields.map((f) => (
              <FieldRow key={f.key} label={f.label}>
                <TextValue value={data[f.key] as string | undefined} />
              </FieldRow>
            ))}
          </dl>
        </div>
      </CardContent>
    </Card>
  );
}

function SwotSection({ data }: { data: Partial<SectionTwoData> }) {
  const strengths = (data.strengths ?? []) as StrengthItem[];
  const weaknesses = (data.weaknesses ?? []) as WeaknessItem[];
  const opportunities = (data.opportunities ?? []) as OpportunityItem[];
  const threats = (data.threats ?? []) as ThreatItem[];

  const filledStrengths = strengths.filter((s) => s.strength?.trim());
  const filledWeaknesses = weaknesses.filter((w) => w.weakness?.trim());
  const filledOpportunities = opportunities.filter((o) => o.possibility?.trim());
  const filledThreats = threats.filter((t) => t.threat?.trim());

  return (
    <Card>
      <CardHeader>
        <CardTitle>2. SWOT Analysis</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 md:grid-cols-2">
          {/* Strengths */}
          <div className="rounded-lg border border-gray-200 p-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">
              Strengths
              <Badge variant="outline" className="ml-2">
                {filledStrengths.length}
              </Badge>
            </h3>
            {filledStrengths.length === 0 ? (
              <EmptyList />
            ) : (
              <ul className="space-y-2">
                {filledStrengths.map((item, idx) => (
                  <li key={idx} className="text-sm">
                    <span className="text-gray-900">{item.strength}</span>
                    {item.useCase?.trim() && (
                      <span className="text-gray-500 ml-1">
                        &mdash; {item.useCase}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Weaknesses */}
          <div className="rounded-lg border border-gray-200 p-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">
              Weaknesses
              <Badge variant="outline" className="ml-2">
                {filledWeaknesses.length}
              </Badge>
            </h3>
            {filledWeaknesses.length === 0 ? (
              <EmptyList />
            ) : (
              <ul className="space-y-2">
                {filledWeaknesses.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start justify-between text-sm"
                  >
                    <span className="text-gray-900">{item.weakness}</span>
                    {item.action && (
                      <Badge variant="secondary" className="ml-2 text-xs shrink-0">
                        {item.action}
                      </Badge>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Opportunities */}
          <div className="rounded-lg border border-gray-200 p-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">
              Opportunities
              <Badge variant="outline" className="ml-2">
                {filledOpportunities.length}
              </Badge>
            </h3>
            {filledOpportunities.length === 0 ? (
              <EmptyList />
            ) : (
              <ul className="space-y-2">
                {filledOpportunities.map((item, idx) => (
                  <li key={idx} className="text-sm">
                    <span className="text-gray-900">{item.possibility}</span>
                    {item.actionSteps?.trim() && (
                      <span className="text-gray-500 ml-1">
                        &mdash; {item.actionSteps}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Threats */}
          <div className="rounded-lg border border-gray-200 p-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">
              Threats
              <Badge variant="outline" className="ml-2">
                {filledThreats.length}
              </Badge>
            </h3>
            {filledThreats.length === 0 ? (
              <EmptyList />
            ) : (
              <ul className="space-y-2">
                {filledThreats.map((item, idx) => (
                  <li key={idx} className="text-sm">
                    <span className="text-gray-900">{item.threat}</span>
                    {item.actionSteps?.trim() && (
                      <span className="text-gray-500 ml-1">
                        &mdash; {item.actionSteps}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function IncomePlanningSection_View({
  data,
  calculated,
}: {
  data: Partial<IncomePlanningSection>;
  calculated: CalculatedMetrics;
}) {
  const personalExpenses = (data.personalExpenses ?? []) as ExpenseItem[];
  const businessExpenses = (data.businessExpenses ?? []) as ExpenseItem[];
  const filledPersonal = personalExpenses.filter((e) => e.amount !== null);
  const filledBusiness = businessExpenses.filter((e) => e.amount !== null);

  const goalCategories: {
    label: string;
    key: keyof IncomePlanningSection;
  }[] = [
    { label: 'Family Goals', key: 'familyGoals' },
    { label: 'Financial Goals', key: 'financialGoals' },
    { label: 'Personal Goals', key: 'personalGoals' },
    { label: 'Business Goals', key: 'businessGoals' },
  ];

  const keyMetrics: { label: string; value: number; format: 'currency' | 'number' }[] = [
    { label: 'Annual Expenses', value: calculated.annualExpenses, format: 'currency' },
    { label: 'Manifest Goals Total', value: calculated.manifestGoalsTotal, format: 'currency' },
    { label: 'Target Take-Home Income', value: calculated.targetTakeHomeIncome, format: 'currency' },
    { label: 'Annual Taxable Income Needed', value: calculated.annualTaxableIncomeNeeded, format: 'currency' },
    // Same rule as the agent's own Section 3 and printed plan: with a broker
    // cap, the GCI goal is the cap plus taxable income.
    {
      label: 'GCI Needed',
      value: (data.brokerCapAmount ?? 0) > 0 ? calculated.adjustedGciNeeded : calculated.gciNeeded,
      format: 'currency',
    },
    { label: 'Total Transactions Needed', value: calculated.totalTransactionsNeeded, format: 'number' },
  ];

  const dailyMetrics: { label: string; value: number }[] = [
    { label: 'Daily Reach-Outs', value: calculated.dailyReachOuts },
    { label: 'Daily Conversations', value: calculated.dailyConversations },
    { label: 'Daily Appointments', value: calculated.dailyAppointments },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>3. Vision, Goals & Income Planning</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Personal Expenses */}
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-2">
            Monthly Personal Expenses
          </h3>
          {filledPersonal.length === 0 ? (
            <EmptyList />
          ) : (
            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    <TableHead>Expense</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filledPersonal.map((e, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="text-sm">{e.name}</TableCell>
                      <TableCell className="text-sm text-right font-medium">
                        {formatCurrency(e.amount)}
                      </TableCell>
                    </TableRow>
                  ))}
                  <TableRow className="bg-gray-50 font-semibold">
                    <TableCell className="text-sm">Total</TableCell>
                    <TableCell className="text-sm text-right">
                      {formatCurrency(calculated.monthlyPersonalTotal)}
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          )}
        </div>

        {/* Business Expenses */}
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-2">
            Monthly Business Expenses
          </h3>
          {filledBusiness.length === 0 ? (
            <EmptyList />
          ) : (
            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    <TableHead>Expense</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filledBusiness.map((e, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="text-sm">{e.name}</TableCell>
                      <TableCell className="text-sm text-right font-medium">
                        {formatCurrency(e.amount)}
                      </TableCell>
                    </TableRow>
                  ))}
                  <TableRow className="bg-gray-50 font-semibold">
                    <TableCell className="text-sm">Total</TableCell>
                    <TableCell className="text-sm text-right">
                      {formatCurrency(calculated.monthlyBusinessTotal)}
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          )}
        </div>

        {/* Manifest Goals */}
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-2">
            Manifest List
          </h3>
          {goalCategories.map((cat) => {
            const goals = (data[cat.key] ?? []) as GoalItem[];
            const filled = goals.filter(
              (g) => g.name?.trim() || g.amount !== null
            );
            if (filled.length === 0) return null;
            return (
              <div key={cat.key} className="mb-3">
                <h4 className="text-xs font-medium uppercase tracking-wide text-gray-500 mb-1">
                  {cat.label}
                </h4>
                <ul className="space-y-1">
                  {filled.map((g, idx) => (
                    <li
                      key={idx}
                      className="flex justify-between text-sm"
                    >
                      <span className="text-gray-900">
                        {g.name || 'Unnamed goal'}
                      </span>
                      <span className="font-medium text-gray-900">
                        {formatCurrency(g.amount)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>

        {/* Input Parameters */}
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-2">
            Planning Parameters
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <FieldRow label="Tax Rate">
              <NumberValue value={data.estimatedTaxRate} format="percent" />
            </FieldRow>
            <FieldRow label="Broker Split">
              <NumberValue value={data.brokerSplitPercentage} format="percent" />
            </FieldRow>
            <FieldRow label="Broker Cap">
              <NumberValue value={data.brokerCapAmount} format="currency" />
            </FieldRow>
            <FieldRow label="Avg. Sales Price">
              <NumberValue value={data.averageSalesPrice} format="currency" />
            </FieldRow>
            <FieldRow label="Avg. Commission Rate">
              {/* Stored as a fraction (0.03 is 3%), unlike tax rate and split. */}
              <NumberValue
                value={data.averageCommissionRate == null ? null : data.averageCommissionRate * 100}
                format="percent"
              />
            </FieldRow>
            <FieldRow label="Work Days/Week">
              <NumberValue value={data.workDaysPerWeek} />
            </FieldRow>
            <FieldRow label="Weeks Off">
              <NumberValue value={data.weeksOff} />
            </FieldRow>
          </div>
        </div>

        {/* Key Metrics */}
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-2">
            Calculated Metrics
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {keyMetrics.map((m) => (
              <FieldRow key={m.label} label={m.label}>
                <span className="text-sm font-semibold text-gray-900">
                  {m.format === 'currency'
                    ? formatCurrency(m.value)
                    : formatNumber(m.value, 0)}
                </span>
              </FieldRow>
            ))}
          </div>
        </div>

        {/* Daily Activity Targets */}
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-2">
            Daily Activity Targets
          </h3>
          <div className="grid grid-cols-3 gap-4">
            {dailyMetrics.map((m) => (
              <div
                key={m.label}
                className="rounded-lg bg-gray-50 p-4 text-center"
              >
                <p className="text-2xl font-bold text-gray-900">
                  {formatNumber(m.value)}
                </p>
                <p className="text-xs text-gray-500 mt-1">{m.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Commitment Text */}
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-2">
            Income Commitment
          </h3>
          <dl className="space-y-3">
            <FieldRow label="Reaching this goal means...">
              <TextValue value={data.reachingGoalMeans} />
            </FieldRow>
            <FieldRow label="Failing to reach this goal means...">
              <TextValue value={data.failingGoalMeans} />
            </FieldRow>
          </dl>
        </div>
      </CardContent>
    </Card>
  );
}

function MindsetSection_View({ data }: { data: Partial<MindsetSection> }) {
  const affirmations = (data.affirmations ?? []) as string[];
  const boundaries = (data.boundaries ?? []) as string[];
  const selfCare = (data.selfCareCommitments ?? []) as string[];
  const support = (data.supportSystem ?? []) as string[];

  const filledAffirmations = affirmations.filter((a) => a?.trim());
  const filledBoundaries = boundaries.filter((b) => b?.trim());
  const filledSelfCare = selfCare.filter((s) => s?.trim());
  const filledSupport = support.filter((s) => s?.trim());

  return (
    <Card>
      <CardHeader>
        <CardTitle>4. Mindset, Self-Care & Motivation</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Affirmations */}
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-2">
            Affirmations
          </h3>
          {filledAffirmations.length === 0 ? (
            <EmptyList />
          ) : (
            <ul className="space-y-1">
              {filledAffirmations.map((a, idx) => (
                <li key={idx} className="text-sm text-gray-900">
                  &ldquo;{a}&rdquo;
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Routines */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <FieldRow label="Morning Routine">
              <TextValue value={data.morningRoutine} />
            </FieldRow>
          </div>
          <div>
            <FieldRow label="Evening Routine">
              <TextValue value={data.eveningRoutine} />
            </FieldRow>
          </div>
        </div>

        {/* Boundaries */}
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-2">
            Boundaries
          </h3>
          {filledBoundaries.length === 0 ? (
            <EmptyList />
          ) : (
            <ul className="list-disc list-inside text-sm text-gray-900 space-y-1">
              {filledBoundaries.map((b, idx) => (
                <li key={idx}>{b}</li>
              ))}
            </ul>
          )}
        </div>

        {/* Self-Care */}
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-2">
            Self-Care Commitments
          </h3>
          {filledSelfCare.length === 0 ? (
            <EmptyList />
          ) : (
            <ul className="list-disc list-inside text-sm text-gray-900 space-y-1">
              {filledSelfCare.map((s, idx) => (
                <li key={idx}>{s}</li>
              ))}
            </ul>
          )}
        </div>

        {/* Motivation */}
        <FieldRow label="What Motivates Me">
          <TextValue value={data.whatMotivatesMe} />
        </FieldRow>

        {/* Support System */}
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-2">
            Support System
          </h3>
          {filledSupport.length === 0 ? (
            <EmptyList />
          ) : (
            <ul className="list-disc list-inside text-sm text-gray-900 space-y-1">
              {filledSupport.map((s, idx) => (
                <li key={idx}>{s}</li>
              ))}
            </ul>
          )}
        </div>

        {/* Who I Need to Become */}
        <FieldRow label="Who I Need to Become">
          <TextValue value={data.whoINeedToBecome} />
        </FieldRow>
      </CardContent>
    </Card>
  );
}

function AccountabilitySection_View({
  data,
}: {
  data: Partial<AccountabilitySection>;
}) {
  const matrix = data.projectMatrix as ProjectMatrixData | undefined;
  const currentResources = (data.currentResources ?? []) as string[];
  const neededResources = (data.neededResources ?? []) as string[];
  const idealClients = (data.idealClients ?? []) as IdealClientProfile[];
  const prospecting = (data.prospectingActivities ?? []) as ProspectingActivity[];
  const marketing = (data.marketingActivities ?? []) as MarketingActivity[];
  const quarterly = data.quarterlyMarketing as QuarterlyMarketing | undefined;
  const contract = data.commitmentContract as CommitmentContract | undefined;

  const filledCurrentResources = currentResources.filter((r) => r?.trim());
  const filledNeededResources = neededResources.filter((r) => r?.trim());
  const filledClients = idealClients.filter((c) => c.name?.trim());
  const filledProspecting = prospecting.filter((p) => p.activity?.trim());
  const filledMarketing = marketing.filter((m) => m.activity?.trim());

  const hasMatrix =
    matrix &&
    matrix.projectNames?.some((n) => n?.trim());

  return (
    <Card>
      <CardHeader>
        <CardTitle>5. Accountability & Progress Tracking</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Project Matrix */}
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-2">
            Project Matrix
          </h3>
          {!hasMatrix ? (
            <EmptyList />
          ) : (
            <div className="border rounded-lg overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    {matrix.projectNames
                      .filter((n) => n?.trim())
                      .map((name, idx) => (
                        <TableHead key={idx} className="text-xs">
                          {name}
                        </TableHead>
                      ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(matrix.tasks?.[0] || []).map((_, rowIdx) => (
                    <TableRow key={rowIdx}>
                      {matrix.projectNames
                        .map((n, colIdx) => ({ n, colIdx }))
                        .filter(({ n }) => n?.trim())
                        .map(({ colIdx }) => (
                          <TableCell key={colIdx} className="text-sm">
                            {matrix.tasks?.[colIdx]?.[rowIdx] || (
                              <span className="text-gray-300">-</span>
                            )}
                          </TableCell>
                        ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>

        {/* Resources */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <h3 className="text-sm font-semibold text-gray-700 mb-2">
              Current Resources
            </h3>
            {filledCurrentResources.length === 0 ? (
              <EmptyList />
            ) : (
              <ul className="list-disc list-inside text-sm text-gray-900 space-y-1">
                {filledCurrentResources.map((r, idx) => (
                  <li key={idx}>{r}</li>
                ))}
              </ul>
            )}
          </div>
          <div>
            <h3 className="text-sm font-semibold text-gray-700 mb-2">
              Needed Resources
            </h3>
            {filledNeededResources.length === 0 ? (
              <EmptyList />
            ) : (
              <ul className="list-disc list-inside text-sm text-gray-900 space-y-1">
                {filledNeededResources.map((r, idx) => (
                  <li key={idx}>{r}</li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Ideal Clients */}
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-2">
            Ideal Client Profiles
          </h3>
          {filledClients.length === 0 ? (
            <EmptyList />
          ) : (
            <div className="space-y-4">
              {filledClients.map((client, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-gray-200 p-4"
                >
                  <p className="font-medium text-gray-900 mb-2">
                    {client.name}
                  </p>
                  <dl className="grid gap-2 sm:grid-cols-2">
                    <FieldRow label="Who Are They?">
                      <TextValue value={client.whoAreThey} />
                    </FieldRow>
                    <FieldRow label="What Motivates Them?">
                      <TextValue value={client.whatMotivatesThem} />
                    </FieldRow>
                    <FieldRow label="Where Are They?">
                      <TextValue value={client.whereAreThey} />
                    </FieldRow>
                    <FieldRow label="How to Reach Them?">
                      <TextValue value={client.howToReachThem} />
                    </FieldRow>
                  </dl>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Prospecting Activities */}
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-2">
            Prospecting Mix
          </h3>
          {filledProspecting.length === 0 ? (
            <EmptyList />
          ) : (
            <div className="border rounded-lg overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    <TableHead>Activity</TableHead>
                    <TableHead>How</TableHead>
                    <TableHead>Who</TableHead>
                    <TableHead>When</TableHead>
                    <TableHead>Cost</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filledProspecting.map((p, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="text-sm font-medium">
                        {p.activity}
                      </TableCell>
                      <TableCell className="text-sm">{p.how || '-'}</TableCell>
                      <TableCell className="text-sm">{p.who || '-'}</TableCell>
                      <TableCell className="text-sm">
                        {p.when || '-'}
                      </TableCell>
                      <TableCell className="text-sm">
                        {p.cost !== null ? formatCurrency(p.cost) : '-'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>

        {/* Marketing Activities */}
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-2">
            Marketing Mix
          </h3>
          {filledMarketing.length === 0 ? (
            <EmptyList />
          ) : (
            <div className="border rounded-lg overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    <TableHead>Activity</TableHead>
                    <TableHead>How</TableHead>
                    <TableHead>Who</TableHead>
                    <TableHead>When</TableHead>
                    <TableHead>Cost</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filledMarketing.map((m, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="text-sm font-medium">
                        {m.activity}
                      </TableCell>
                      <TableCell className="text-sm">{m.how || '-'}</TableCell>
                      <TableCell className="text-sm">{m.who || '-'}</TableCell>
                      <TableCell className="text-sm">
                        {m.when || '-'}
                      </TableCell>
                      <TableCell className="text-sm">
                        {m.cost !== null ? formatCurrency(m.cost) : '-'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>

        {/* Quarterly Marketing */}
        {quarterly && (
          <div>
            <h3 className="text-sm font-semibold text-gray-700 mb-2">
              Quarterly Marketing Overview
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              {(['q1', 'q2', 'q3', 'q4'] as const).map((q) => {
                const s1 = quarterly[`${q}Strategy1`];
                const s2 = quarterly[`${q}Strategy2`];
                if (!s1?.trim() && !s2?.trim()) return null;
                return (
                  <div key={q} className="rounded-lg border border-gray-200 p-3">
                    <h4 className="text-xs font-semibold uppercase text-gray-500 mb-1">
                      {q.toUpperCase()}
                    </h4>
                    {s1?.trim() && (
                      <p className="text-sm text-gray-900">{s1}</p>
                    )}
                    {s2?.trim() && (
                      <p className="text-sm text-gray-900">{s2}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Commitment Contract */}
        {contract && (
          <div>
            <h3 className="text-sm font-semibold text-gray-700 mb-2">
              Commitment Contract
            </h3>
            <div className="rounded-lg border border-gray-200 p-4">
              <dl className="grid gap-3 sm:grid-cols-2">
                <FieldRow label="Agent Name">
                  <TextValue value={contract.agentName} />
                </FieldRow>
                <FieldRow label="Transaction Goal">
                  <NumberValue value={contract.transactionGoal} />
                </FieldRow>
                <FieldRow label="Reward if Achieved">
                  <TextValue value={contract.rewardIfAchieved} />
                </FieldRow>
                <FieldRow label="Consequence if Failed">
                  <TextValue value={contract.consequenceIfFailed} />
                </FieldRow>
                <FieldRow label="Accountability Partner">
                  <TextValue value={contract.accountabilityPartnerName} />
                </FieldRow>
              </dl>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// --- Main Page ---

interface PlanViewPageProps {
  params: Promise<{ id: string }>;
}

export default async function PlanViewPage({ params }: PlanViewPageProps) {
  const { id } = await params;
  const result = await getUserAndPlan(id);

  if (!result) {
    notFound();
  }

  const { user, sections } = result;

  const userName =
    user.first_name || user.last_name
      ? `${user.first_name || ''} ${user.last_name || ''}`.trim()
      : 'Unnamed User';

  const sectionMap = new Map(sections.map((s) => [s.section_key, s]));

  // Cast section data to typed interfaces
  const reflection = (sectionMap.get('reflection')?.data ?? {}) as Partial<SectionOneData>;
  const swot = (sectionMap.get('swot')?.data ?? {}) as Partial<SectionTwoData>;
  const incomePlanningData = (sectionMap.get('income-planning')?.data ?? {}) as Partial<IncomePlanningSection>;
  const mindset = (sectionMap.get('mindset')?.data ?? {}) as Partial<MindsetSection>;
  const accountability = (sectionMap.get('accountability')?.data ?? {}) as Partial<AccountabilitySection>;

  // Build a complete IncomePlanningSection with fallbacks for calculations
  const incomeForCalc: IncomePlanningSection = {
    personalExpenses: (incomePlanningData.personalExpenses ?? []) as ExpenseItem[],
    businessExpenses: (incomePlanningData.businessExpenses ?? []) as ExpenseItem[],
    familyGoals: (incomePlanningData.familyGoals ?? []) as GoalItem[],
    financialGoals: (incomePlanningData.financialGoals ?? []) as GoalItem[],
    personalGoals: (incomePlanningData.personalGoals ?? []) as GoalItem[],
    businessGoals: (incomePlanningData.businessGoals ?? []) as GoalItem[],
    estimatedTaxRate: incomePlanningData.estimatedTaxRate ?? null,
    brokerSplitPercentage: incomePlanningData.brokerSplitPercentage ?? null,
    brokerCapAmount: incomePlanningData.brokerCapAmount ?? null,
    averageSalesPrice: incomePlanningData.averageSalesPrice ?? null,
    averageCommissionRate: incomePlanningData.averageCommissionRate ?? null,
    workDaysPerWeek: incomePlanningData.workDaysPerWeek ?? null,
    weeksOff: incomePlanningData.weeksOff ?? null,
    reachingGoalMeans: (incomePlanningData.reachingGoalMeans as string) ?? '',
    failingGoalMeans: (incomePlanningData.failingGoalMeans as string) ?? '',
  };

  const calculated = calculateMetrics(incomeForCalc);

  // Find most recent update across all sections
  const lastUpdated = sections.reduce<string | null>((latest, s) => {
    if (!latest) return s.updated_at;
    return new Date(s.updated_at) > new Date(latest) ? s.updated_at : latest;
  }, null);

  const hasSections = sections.length > 0;

  return (
    <div className="space-y-6">
      {/* Back link */}
      <div>
        <Button asChild variant="ghost" size="sm">
          <Link href={`/admin/users/${id}`}>
            &larr; Back to {userName}
          </Link>
        </Button>
      </div>

      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          {userName}&apos;s Business Plan
        </h1>
        {lastUpdated && (
          <p className="text-sm text-gray-500 mt-1">
            Last updated {formatDateTime(lastUpdated)}
          </p>
        )}
      </div>

      {!hasSections ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-gray-500">
              This user has not started their business plan yet.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          <ReflectionSection data={reflection} />
          <SwotSection data={swot} />
          <IncomePlanningSection_View
            data={incomePlanningData}
            calculated={calculated}
          />
          <MindsetSection_View data={mindset} />
          <AccountabilitySection_View data={accountability} />
        </div>
      )}
    </div>
  );
}
