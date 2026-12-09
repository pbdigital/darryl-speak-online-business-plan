import type {
  IncomePlanningSection,
  CalculatedMetrics,
} from '@/types/business-plan';

// Conversion ratios (constants from the PDF)
export const APPOINTMENTS_PER_TRANSACTION = 5;
export const CONVERSATIONS_PER_APPOINTMENT = 16;
export const REACHOUTS_PER_CONVERSATION = 12.5;
export const WEEKS_PER_YEAR = 52;

export const sumAmounts = (items: { amount: number | null }[]): number => {
  return items.reduce((sum, item) => sum + (item.amount || 0), 0);
};

export function calculateMetrics(
  incomePlanning: IncomePlanningSection
): CalculatedMetrics {
  // Part 3A: Calculate expense totals
  const monthlyPersonalTotal = sumAmounts(incomePlanning.personalExpenses);
  const monthlyBusinessTotal = sumAmounts(incomePlanning.businessExpenses);
  const combinedMonthlyTotal = monthlyPersonalTotal + monthlyBusinessTotal;
  const annualExpenses = combinedMonthlyTotal * 12;

  // Part 3B: Calculate the Next Level Goals total
  const manifestGoalsTotal =
    sumAmounts(incomePlanning.familyGoals) +
    sumAmounts(incomePlanning.financialGoals) +
    sumAmounts(incomePlanning.personalGoals) +
    sumAmounts(incomePlanning.businessGoals);

  // Part 3C: Target take-home income
  const targetTakeHomeIncome = annualExpenses + manifestGoalsTotal;

  // Part 3D: Account for taxes
  const taxRate = incomePlanning.estimatedTaxRate || 0;
  const taxMultiplier = 1 - taxRate / 100;
  const annualTaxableIncomeNeeded =
    taxMultiplier > 0 ? targetTakeHomeIncome / taxMultiplier : 0;

  // Part 3E: Account for broker split
  const brokerSplit = incomePlanning.brokerSplitPercentage || 0;
  const agentShare = 1 - brokerSplit / 100;
  const gciNeeded =
    agentShare > 0 ? annualTaxableIncomeNeeded / agentShare : 0;

  // Adjusted GCI if broker has a cap
  const brokerCap = incomePlanning.brokerCapAmount || 0;
  const adjustedGciNeeded =
    brokerCap > 0 ? brokerCap + annualTaxableIncomeNeeded : gciNeeded;

  // Part 3F: Calculate transactions needed
  const avgPrice = incomePlanning.averageSalesPrice || 0;
  const avgRate = incomePlanning.averageCommissionRate || 0;
  const averageCommissionPerTransaction = avgPrice * avgRate;
  const finalGci = brokerCap > 0 ? adjustedGciNeeded : gciNeeded;
  const totalTransactionsNeeded =
    averageCommissionPerTransaction > 0
      ? Math.ceil(finalGci / averageCommissionPerTransaction)
      : 0;

  // Part 3G: Reverse engineer daily activities
  const appointmentsNeeded =
    totalTransactionsNeeded * APPOINTMENTS_PER_TRANSACTION;
  const conversationsNeeded =
    appointmentsNeeded * CONVERSATIONS_PER_APPOINTMENT;
  const reachOutsNeeded = conversationsNeeded * REACHOUTS_PER_CONVERSATION;

  // Calculate working days
  const daysPerWeek = incomePlanning.workDaysPerWeek || 5;
  const weeksOff = incomePlanning.weeksOff || 0;
  const workingDays = daysPerWeek * WEEKS_PER_YEAR - daysPerWeek * weeksOff;

  // Daily targets
  const dailyReachOuts = workingDays > 0 ? reachOutsNeeded / workingDays : 0;
  const dailyConversations =
    workingDays > 0 ? conversationsNeeded / workingDays : 0;
  const dailyAppointments =
    workingDays > 0 ? appointmentsNeeded / workingDays : 0;

  return {
    monthlyPersonalTotal,
    monthlyBusinessTotal,
    combinedMonthlyTotal,
    annualExpenses,
    manifestGoalsTotal,
    targetTakeHomeIncome,
    annualTaxableIncomeNeeded,
    gciNeeded,
    adjustedGciNeeded,
    averageCommissionPerTransaction,
    totalTransactionsNeeded,
    appointmentsNeeded,
    conversationsNeeded,
    reachOutsNeeded,
    workingDays,
    dailyReachOuts,
    dailyConversations,
    dailyAppointments,
  };
}
