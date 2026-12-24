import { mean, median, std } from 'mathjs';
import type {
  ExpenseItem,
  HourlyRateResult,
  IncomeEntry,
  IncomeExpenseSummary,
  SavedCalculation,
  SavedProjectCalculation,
} from '../types';
import { toDecimal, toSafeNumber } from '../utils/calculations';

export interface ProjectComparisonPoint {
  id: string;
  name: string;
  category: string;
  quotation: number;
  earnings: number;
  fees: number;
  hourlyEffective: number;
}

export interface AnalyticsStats {
  averageProjectQuote: number;
  medianProjectQuote: number;
  projectQuoteStdDev: number;
  totalProjectQuotesValue: number;
  totalProjectNetEarnings: number;
  hasIncomeOrExpenseData: boolean;
  hasProjectData: boolean;
  hasHourlyData: boolean;
  incomeVsExpenseChart: Array<{
    name: string;
    income: number;
    expenses: number;
    net: number;
  }>;
  monthlyRevenueTrend: Array<{
    month: string;
    income: number;
    expenses: number;
    net: number;
  }>;
  expenseDistribution: Array<{
    name: string;
    value: number;
    sharePct: number;
  }>;
  projectComparison: ProjectComparisonPoint[];
  billableBreakdown: Array<{
    name: string;
    hours: number;
  }>;
}

/**
 * Derive real analytics datasets exclusively from live application state & saved history.
 * Uses math.js for statistical aggregations (mean, median, standard deviation).
 * Never injects hardcoded placeholder data.
 */
export function buildFinancialAnalytics(params: {
  hourlyResult: HourlyRateResult | null;
  incomeExpenseSummary: IncomeExpenseSummary;
  expenses: ExpenseItem[];
  incomes: IncomeEntry[];
  savedCalculations: SavedCalculation[];
}): AnalyticsStats {
  const { hourlyResult, incomeExpenseSummary, expenses, incomes, savedCalculations } = params;

  const projectCalcs = savedCalculations.filter(
    (c): c is SavedProjectCalculation => c.type === 'project' && c.result.isValid
  );

  const projectQuotes = projectCalcs.map((p) => p.result.totalClientQuotation);
  const averageProjectQuote =
    projectQuotes.length > 0 ? Number(mean(projectQuotes)) : 0;
  const medianProjectQuote =
    projectQuotes.length > 0 ? Number(median(projectQuotes)) : 0;
  const projectQuoteStdDev =
    projectQuotes.length > 1 ? Number(std(projectQuotes)) : 0;

  let totalQuotesDec = toDecimal(0);
  let totalEarningsDec = toDecimal(0);
  for (const p of projectCalcs) {
    totalQuotesDec = totalQuotesDec.plus(toDecimal(p.result.totalClientQuotation));
    totalEarningsDec = totalEarningsDec.plus(toDecimal(p.result.estimatedFreelancerEarnings));
  }

  const projectComparison: ProjectComparisonPoint[] = projectCalcs
    .slice(0, 12)
    .map((p) => ({
      id: p.id,
      name: p.name.length > 18 ? `${p.name.slice(0, 17)}…` : p.name,
      category: p.input.projectCategory,
      quotation: p.result.totalClientQuotation,
      earnings: p.result.estimatedFreelancerEarnings,
      fees: p.result.totalFees,
      hourlyEffective: p.result.effectiveHourlyRate,
    }));

  const expenseDistribution = incomeExpenseSummary.categoryBreakdown
    .filter((item) => item.annual > 0)
    .map((item) => ({
      name: item.category,
      value: item.annual,
      sharePct: item.sharePct,
    }));

  const hasIncomeOrExpenseData = expenses.length > 0 || incomes.length > 0;
  const hasHourlyData = Boolean(hourlyResult && hourlyResult.isValid && hourlyResult.requiredGrossRevenue > 0);
  const hasProjectData = projectCalcs.length > 0;

  // Income vs Expenses bar series (annualized comparison from actual records, or target model if no ledger records)
  const incomeVsExpenseChart: AnalyticsStats['incomeVsExpenseChart'] = [];
  if (hasIncomeOrExpenseData) {
    incomeVsExpenseChart.push({
      name: 'Monthly Avg',
      income: incomeExpenseSummary.monthlyIncomeEstimate,
      expenses: incomeExpenseSummary.monthlyRecurringExpenses,
      net: incomeExpenseSummary.netIncomeMonthly,
    });
    incomeVsExpenseChart.push({
      name: 'Annual Est.',
      income: incomeExpenseSummary.annualIncomeEstimate,
      expenses: incomeExpenseSummary.annualExpenses,
      net: incomeExpenseSummary.netIncomeAnnual,
    });
  } else if (hasHourlyData && hourlyResult) {
    incomeVsExpenseChart.push({
      name: 'Monthly Target',
      income: hourlyResult.monthlyRevenueTarget,
      expenses: toSafeNumber(toDecimal(hourlyResult.annualExpenses).div(12)),
      net: toSafeNumber(toDecimal(hourlyResult.estimatedNetIncome).div(12)),
    });
    incomeVsExpenseChart.push({
      name: 'Annual Target',
      income: hourlyResult.requiredGrossRevenue,
      expenses: hourlyResult.annualExpenses,
      net: hourlyResult.estimatedNetIncome,
    });
  }

  // Monthly trend strictly from recorded ledger data
  const monthlyRevenueTrend = incomeExpenseSummary.monthlyTrend
    .filter((point) => point.income > 0 || point.expenses > 0)
    .length > 0
    ? incomeExpenseSummary.monthlyTrend.map((pt) => ({
        month: pt.month,
        income: pt.income,
        expenses: pt.expenses,
        net: pt.net,
      }))
    : [];

  const billableBreakdown =
    hasHourlyData && hourlyResult
      ? [
          { name: 'Billable Hours', hours: hourlyResult.billableHoursPerYear },
          { name: 'Non-Billable Hours', hours: hourlyResult.nonBillableHoursPerYear },
        ]
      : [];

  return {
    averageProjectQuote: Number.isFinite(averageProjectQuote) ? averageProjectQuote : 0,
    medianProjectQuote: Number.isFinite(medianProjectQuote) ? medianProjectQuote : 0,
    projectQuoteStdDev: Number.isFinite(projectQuoteStdDev) ? projectQuoteStdDev : 0,
    totalProjectQuotesValue: toSafeNumber(totalQuotesDec),
    totalProjectNetEarnings: toSafeNumber(totalEarningsDec),
    hasIncomeOrExpenseData,
    hasProjectData,
    hasHourlyData,
    incomeVsExpenseChart,
    monthlyRevenueTrend,
    expenseDistribution,
    projectComparison,
    billableBreakdown,
  };
}
