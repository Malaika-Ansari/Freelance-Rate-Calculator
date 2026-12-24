import Decimal from 'decimal.js';
import { format, parseISO, isValid, subMonths, startOfMonth } from 'date-fns';
import type {
  ExpenseCategory,
  ExpenseItem,
  IncomeEntry,
  IncomeExpenseSummary,
} from '../types';
import { safeDivide, toDecimal, toSafeNumber } from '../utils/calculations';

const TWELVE = new Decimal(12);
const HUNDRED = new Decimal(100);
const ZERO = new Decimal(0);

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Software subscriptions',
  'Internet',
  'Electricity',
  'Equipment',
  'Marketing',
  'Education',
  'Office expenses',
  'Other',
];

function getExpenseAnnualDecimal(item: ExpenseItem): Decimal {
  const amt = toDecimal(item.amount);
  if (amt.lt(ZERO)) return ZERO;
  if (item.frequency === 'monthly') return amt.mul(TWELVE);
  // Both annual and one-time contribute directly to total annual expenditure
  return amt;
}

function getExpenseMonthlyDecimal(item: ExpenseItem): Decimal {
  const amt = toDecimal(item.amount);
  if (amt.lt(ZERO)) return ZERO;
  if (item.frequency === 'monthly') return amt;
  if (item.frequency === 'annual') return amt.div(TWELVE);
  return ZERO; // one-time costs are amortized in annual totals, not monthly recurring
}

/**
 * Income & Expense Financial Engine (Decimal.js precision)
 */
export function calculateIncomeExpenseSummary(
  expenses: ExpenseItem[],
  incomes: IncomeEntry[],
  taxReservePct: number,
  savingsTargetPct: number,
  targetMonthlyIncomeFallback = 0
): IncomeExpenseSummary {
  const taxRate = safeDivide(toDecimal(taxReservePct).clamp(0, 99.9), HUNDRED);
  const savingsRate = safeDivide(toDecimal(savingsTargetPct).clamp(0, 100), HUNDRED);

  let monthlyRecurringExpenses = ZERO;
  let annualExpenses = ZERO;

  const categoryMap = new Map<ExpenseCategory, { monthly: Decimal; annual: Decimal }>();
  for (const cat of EXPENSE_CATEGORIES) {
    categoryMap.set(cat, { monthly: ZERO, annual: ZERO });
  }

  for (const item of expenses) {
    const monthly = getExpenseMonthlyDecimal(item);
    const annual = getExpenseAnnualDecimal(item);
    monthlyRecurringExpenses = monthlyRecurringExpenses.plus(monthly);
    annualExpenses = annualExpenses.plus(annual);

    const bucket = categoryMap.get(item.category) ?? { monthly: ZERO, annual: ZERO };
    bucket.monthly = bucket.monthly.plus(monthly);
    bucket.annual = bucket.annual.plus(annual);
    categoryMap.set(item.category, bucket);
  }

  // Sum recorded income entries
  let totalRecordedIncome = ZERO;
  const distinctMonths = new Set<string>();
  const monthlyIncomeMap = new Map<string, Decimal>();

  for (const entry of incomes) {
    const amt = toDecimal(entry.amount);
    if (amt.lte(ZERO)) continue;
    totalRecordedIncome = totalRecordedIncome.plus(amt);

    const parsed = parseISO(entry.date);
    if (isValid(parsed)) {
      const key = format(parsed, 'yyyy-MM');
      distinctMonths.add(key);
      monthlyIncomeMap.set(key, (monthlyIncomeMap.get(key) ?? ZERO).plus(amt));
    }
  }

  // Monthly & Annual income estimates:
  // If user recorded incomes, compute monthly average over distinct months (or use recorded total when <= 1 month),
  // otherwise fallback to 0 unless explicitly passed.
  const monthCount = Math.max(distinctMonths.size, 1);
  const hasRecordedIncome = totalRecordedIncome.gt(ZERO);

  const monthlyIncomeEstimate = hasRecordedIncome
    ? totalRecordedIncome.div(monthCount)
    : toDecimal(targetMonthlyIncomeFallback);

  const annualIncomeEstimate = hasRecordedIncome
    ? monthlyIncomeEstimate.mul(TWELVE)
    : monthlyIncomeEstimate.mul(TWELVE);

  const netBeforeTaxAnnual = annualIncomeEstimate.minus(annualExpenses);
  const netBeforeTaxMonthly = netBeforeTaxAnnual.div(TWELVE);

  const taxReserveAnnual = netBeforeTaxAnnual.gt(ZERO)
    ? netBeforeTaxAnnual.mul(taxRate)
    : ZERO;
  const taxReserveMonthly = taxReserveAnnual.div(TWELVE);

  const netIncomeAnnual = netBeforeTaxAnnual.minus(taxReserveAnnual);
  const netIncomeMonthly = netIncomeAnnual.div(TWELVE);

  const savingsTargetAnnual = netIncomeAnnual.gt(ZERO)
    ? netIncomeAnnual.mul(savingsRate)
    : ZERO;
  const savingsTargetMonthly = savingsTargetAnnual.div(TWELVE);

  const disposableMonthly = netIncomeMonthly.minus(savingsTargetMonthly);
  const expenseRatioPct = safeDivide(annualExpenses, annualIncomeEstimate).mul(HUNDRED);

  // Category breakdown (sorted largest annual first)
  const categoryBreakdown = EXPENSE_CATEGORIES.map((category) => {
    const bucket = categoryMap.get(category) ?? { monthly: ZERO, annual: ZERO };
    const sharePct = safeDivide(bucket.annual, annualExpenses).mul(HUNDRED);
    return {
      category,
      monthly: toSafeNumber(bucket.monthly),
      annual: toSafeNumber(bucket.annual),
      sharePct: toSafeNumber(sharePct),
    };
  }).sort((a, b) => b.annual - a.annual);

  // Build trailing 6-month trend using actual income records & recurring expenses (+ one-time by month)
  const now = startOfMonth(new Date());
  const oneTimeByMonth = new Map<string, Decimal>();
  for (const exp of expenses) {
    if (exp.frequency !== 'one-time') continue;
    const parsed = parseISO(exp.date);
    if (isValid(parsed)) {
      const key = format(parsed, 'yyyy-MM');
      oneTimeByMonth.set(key, (oneTimeByMonth.get(key) ?? ZERO).plus(toDecimal(exp.amount)));
    }
  }

  const monthlyTrend: IncomeExpenseSummary['monthlyTrend'] = [];
  for (let i = 5; i >= 0; i--) {
    const monthDate = subMonths(now, i);
    const key = format(monthDate, 'yyyy-MM');
    const label = format(monthDate, 'MMM yy');
    const inc = monthlyIncomeMap.get(key) ?? ZERO;
    const exp = monthlyRecurringExpenses.plus(oneTimeByMonth.get(key) ?? ZERO);
    const net = inc.minus(exp);
    monthlyTrend.push({
      month: label,
      monthKey: key,
      income: toSafeNumber(inc),
      expenses: toSafeNumber(exp),
      net: toSafeNumber(net),
    });
  }

  return {
    monthlyRecurringExpenses: toSafeNumber(monthlyRecurringExpenses),
    annualExpenses: toSafeNumber(annualExpenses),
    totalRecordedIncome: toSafeNumber(totalRecordedIncome),
    monthlyIncomeEstimate: toSafeNumber(monthlyIncomeEstimate),
    annualIncomeEstimate: toSafeNumber(annualIncomeEstimate),
    totalExpenditure: toSafeNumber(annualExpenses),
    netBeforeTaxAnnual: toSafeNumber(netBeforeTaxAnnual),
    netBeforeTaxMonthly: toSafeNumber(netBeforeTaxMonthly),
    taxReserveAnnual: toSafeNumber(taxReserveAnnual),
    taxReserveMonthly: toSafeNumber(taxReserveMonthly),
    netIncomeAnnual: toSafeNumber(netIncomeAnnual),
    netIncomeMonthly: toSafeNumber(netIncomeMonthly),
    savingsTargetAnnual: toSafeNumber(savingsTargetAnnual),
    savingsTargetMonthly: toSafeNumber(savingsTargetMonthly),
    disposableMonthly: toSafeNumber(disposableMonthly),
    expenseRatioPct: toSafeNumber(expenseRatioPct),
    categoryBreakdown,
    monthlyTrend,
  };
}
