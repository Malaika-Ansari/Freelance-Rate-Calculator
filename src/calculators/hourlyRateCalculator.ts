import Decimal from 'decimal.js';
import type { HourlyRateInput, HourlyRateResult } from '../types';
import {
  isWithinSafeRange,
  safeDivide,
  toDecimal,
  toSafeNumber,
} from '../utils/calculations';

const HUNDRED = new Decimal(100);
const TWELVE = new Decimal(12);
const ONE = new Decimal(1);
const ZERO = new Decimal(0);

function createEmptyResult(errors: string[]): HourlyRateResult {
  return {
    isValid: false,
    errors,
    totalAnnualHours: 0,
    billableHoursPerYear: 0,
    nonBillableHoursPerYear: 0,
    effectiveBillableHoursPerDay: 0,
    effectiveBillableHoursPerWeek: 0,
    annualExpenses: 0,
    desiredAnnualIncome: 0,
    preTaxIncomeNeeded: 0,
    baseRequiredGrossRevenue: 0,
    bufferAmount: 0,
    requiredGrossRevenue: 0,
    monthlyRevenueTarget: 0,
    recommendedHourlyRate: 0,
    baseHourlyRate: 0,
    bufferHourlyImpact: 0,
    dailyRate: 0,
    fullDayHourlyRate: 0,
    weeklyRate: 0,
    estimatedPlatformFees: 0,
    estimatedPaymentFees: 0,
    totalFees: 0,
    revenueAfterFees: 0,
    profitBeforeTax: 0,
    estimatedAnnualTaxes: 0,
    estimatedNetIncome: 0,
    bufferNetCushion: 0,
    effectiveTaxRateOfGross: 0,
    effectiveFeeRateOfGross: 0,
    exact: {
      recommendedHourlyRate: '0',
      baseHourlyRate: '0',
      bufferHourlyImpact: '0',
      dailyRate: '0',
      weeklyRate: '0',
      monthlyRevenueTarget: '0',
      requiredGrossRevenue: '0',
      baseRequiredGrossRevenue: '0',
      bufferAmount: '0',
      annualExpenses: '0',
      estimatedAnnualTaxes: '0',
      estimatedPlatformFees: '0',
      estimatedPaymentFees: '0',
      totalFees: '0',
      estimatedNetIncome: '0',
      billableHoursPerYear: '0',
      nonBillableHoursPerYear: '0',
    },
  };
}

/**
 * Core Freelance Hourly Rate Financial Engine (Decimal.js precision)
 *
 * Formulas:
 * 1. Billable hours/year = Working weeks * Working days * Working hours * (Billable utilization / 100)
 * 2. Annual expenses     = Monthly business expenses * 12
 * 3. Pre-tax income      = Desired annual income / (1 - Tax rate)
 * 4. Base gross revenue  = (Annual expenses + Pre-tax income) / (1 - Platform fee rate - Payment fee rate)
 * 5. Additional buffer   = Base gross revenue * (Buffer % / 100)   [applied separately so impact is explicit]
 * 6. Total gross revenue = Base gross revenue + Additional buffer
 * 7. Recommended hourly  = Total gross revenue / Billable hours/year
 *
 * Accounting check (at 0% buffer):
 *   Gross - PlatformFee - PaymentFee - Expenses - Taxes === Desired annual income (exact)
 */
export function calculateHourlyRate(input: HourlyRateInput): HourlyRateResult {
  const errors: string[] = [];

  const monthlyIncome = toDecimal(input.desiredMonthlyIncome);
  const annualIncomeRaw = toDecimal(input.desiredAnnualIncome);
  // Use desiredAnnualIncome when provided/positive, otherwise derive from monthly * 12
  const desiredAnnualIncome =
    annualIncomeRaw.gt(ZERO) || monthlyIncome.isZero()
      ? annualIncomeRaw
      : monthlyIncome.mul(TWELVE);

  const monthlyExpenses = toDecimal(input.monthlyBusinessExpenses);
  const workingDays = toDecimal(input.workingDaysPerWeek);
  const workingHours = toDecimal(input.workingHoursPerDay);
  const workingWeeks = toDecimal(input.workingWeeksPerYear);
  const utilizationPct = toDecimal(input.billableUtilizationPct);
  const taxPct = toDecimal(input.taxReservePct);
  const platformPct = toDecimal(input.platformCommissionPct);
  const paymentPct = toDecimal(input.paymentProcessingPct);
  const bufferPct = toDecimal(input.additionalBufferPct);

  // Validation guards
  if (desiredAnnualIncome.lt(ZERO) || monthlyIncome.lt(ZERO)) {
    errors.push('Desired income cannot be negative.');
  }
  if (monthlyExpenses.lt(ZERO)) {
    errors.push('Monthly business expenses cannot be negative.');
  }
  if (workingDays.lte(ZERO) || workingDays.gt(7)) {
    errors.push('Working days per week must be between 0.5 and 7.');
  }
  if (workingHours.lte(ZERO) || workingHours.gt(24)) {
    errors.push('Working hours per day must be between 0.5 and 24.');
  }
  if (workingWeeks.lte(ZERO) || workingWeeks.gt(52)) {
    errors.push('Working weeks per year must be between 1 and 52.');
  }
  if (utilizationPct.lte(ZERO) || utilizationPct.gt(100)) {
    errors.push('Billable utilization must be greater than 0% and at most 100%.');
  }
  if (taxPct.lt(ZERO) || taxPct.gte(100)) {
    errors.push('Tax reserve percentage must be at least 0% and strictly less than 100%.');
  }
  if (platformPct.lt(ZERO) || platformPct.gte(100)) {
    errors.push('Platform commission percentage must be at least 0% and less than 100%.');
  }
  if (paymentPct.lt(ZERO) || paymentPct.gte(100)) {
    errors.push('Payment processing fee percentage must be at least 0% and less than 100%.');
  }
  if (platformPct.plus(paymentPct).gte(100)) {
    errors.push('Combined platform commission and payment fee must be strictly less than 100%.');
  }
  if (bufferPct.lt(ZERO)) {
    errors.push('Additional financial buffer percentage cannot be negative.');
  }
  if (!isWithinSafeRange(desiredAnnualIncome) || !isWithinSafeRange(monthlyExpenses)) {
    errors.push('Input values exceed the safe financial calculation range.');
  }

  if (errors.length > 0) {
    return createEmptyResult(errors);
  }

  const utilizationRate = utilizationPct.div(HUNDRED);
  const taxRate = taxPct.div(HUNDRED);
  const platformRate = platformPct.div(HUNDRED);
  const paymentRate = paymentPct.div(HUNDRED);
  const combinedFeeRate = platformRate.plus(paymentRate);
  const bufferRate = bufferPct.div(HUNDRED);

  // Hours
  const totalAnnualHours = workingWeeks.mul(workingDays).mul(workingHours);
  const billableHoursPerYear = totalAnnualHours.mul(utilizationRate);
  const nonBillableHoursPerYear = totalAnnualHours.minus(billableHoursPerYear);
  const effectiveBillableHoursPerDay = workingHours.mul(utilizationRate);
  const effectiveBillableHoursPerWeek = effectiveBillableHoursPerDay.mul(workingDays);

  if (billableHoursPerYear.lte(ZERO)) {
    return createEmptyResult(['Annual billable hours must be greater than zero.']);
  }

  // Revenue model
  const annualExpenses = monthlyExpenses.mul(TWELVE);
  const preTaxIncomeNeeded = safeDivide(desiredAnnualIncome, ONE.minus(taxRate));
  const netBeforeFeesNeeded = annualExpenses.plus(preTaxIncomeNeeded);
  const baseRequiredGrossRevenue = safeDivide(netBeforeFeesNeeded, ONE.minus(combinedFeeRate));

  // Separate buffer application so users clearly see its exact effect
  const bufferAmount = baseRequiredGrossRevenue.mul(bufferRate);
  const requiredGrossRevenue = baseRequiredGrossRevenue.plus(bufferAmount);

  if (!requiredGrossRevenue.isFinite()) {
    return createEmptyResult(['Resulting revenue exceeds safe numeric limits.']);
  }

  // Rates
  const baseHourlyRate = safeDivide(baseRequiredGrossRevenue, billableHoursPerYear);
  const recommendedHourlyRate = safeDivide(requiredGrossRevenue, billableHoursPerYear);
  const bufferHourlyImpact = recommendedHourlyRate.minus(baseHourlyRate);

  const monthlyRevenueTarget = requiredGrossRevenue.div(TWELVE);
  const weeklyRate = safeDivide(requiredGrossRevenue, workingWeeks);
  const dailyRate = safeDivide(weeklyRate, workingDays);
  const fullDayHourlyRate = recommendedHourlyRate.mul(workingHours);

  // Balanced waterfall accounting breakdown on total required gross revenue
  const estimatedPlatformFees = requiredGrossRevenue.mul(platformRate);
  const estimatedPaymentFees = requiredGrossRevenue.mul(paymentRate);
  const totalFees = estimatedPlatformFees.plus(estimatedPaymentFees);
  const revenueAfterFees = requiredGrossRevenue.minus(totalFees);
  const profitBeforeTax = revenueAfterFees.minus(annualExpenses);
  const estimatedAnnualTaxes = profitBeforeTax.gt(ZERO) ? profitBeforeTax.mul(taxRate) : ZERO;
  const estimatedNetIncome = profitBeforeTax.minus(estimatedAnnualTaxes);
  const bufferNetCushion = estimatedNetIncome.minus(desiredAnnualIncome);

  const effectiveTaxRateOfGross = safeDivide(estimatedAnnualTaxes, requiredGrossRevenue).mul(HUNDRED);
  const effectiveFeeRateOfGross = safeDivide(totalFees, requiredGrossRevenue).mul(HUNDRED);

  return {
    isValid: true,
    errors: [],
    totalAnnualHours: toSafeNumber(totalAnnualHours),
    billableHoursPerYear: toSafeNumber(billableHoursPerYear),
    nonBillableHoursPerYear: toSafeNumber(nonBillableHoursPerYear),
    effectiveBillableHoursPerDay: toSafeNumber(effectiveBillableHoursPerDay),
    effectiveBillableHoursPerWeek: toSafeNumber(effectiveBillableHoursPerWeek),
    annualExpenses: toSafeNumber(annualExpenses),
    desiredAnnualIncome: toSafeNumber(desiredAnnualIncome),
    preTaxIncomeNeeded: toSafeNumber(preTaxIncomeNeeded),
    baseRequiredGrossRevenue: toSafeNumber(baseRequiredGrossRevenue),
    bufferAmount: toSafeNumber(bufferAmount),
    requiredGrossRevenue: toSafeNumber(requiredGrossRevenue),
    monthlyRevenueTarget: toSafeNumber(monthlyRevenueTarget),
    recommendedHourlyRate: toSafeNumber(recommendedHourlyRate),
    baseHourlyRate: toSafeNumber(baseHourlyRate),
    bufferHourlyImpact: toSafeNumber(bufferHourlyImpact),
    dailyRate: toSafeNumber(dailyRate),
    fullDayHourlyRate: toSafeNumber(fullDayHourlyRate),
    weeklyRate: toSafeNumber(weeklyRate),
    estimatedPlatformFees: toSafeNumber(estimatedPlatformFees),
    estimatedPaymentFees: toSafeNumber(estimatedPaymentFees),
    totalFees: toSafeNumber(totalFees),
    revenueAfterFees: toSafeNumber(revenueAfterFees),
    profitBeforeTax: toSafeNumber(profitBeforeTax),
    estimatedAnnualTaxes: toSafeNumber(estimatedAnnualTaxes),
    estimatedNetIncome: toSafeNumber(estimatedNetIncome),
    bufferNetCushion: toSafeNumber(bufferNetCushion),
    effectiveTaxRateOfGross: toSafeNumber(effectiveTaxRateOfGross),
    effectiveFeeRateOfGross: toSafeNumber(effectiveFeeRateOfGross),
    exact: {
      recommendedHourlyRate: recommendedHourlyRate.toFixed(6),
      baseHourlyRate: baseHourlyRate.toFixed(6),
      bufferHourlyImpact: bufferHourlyImpact.toFixed(6),
      dailyRate: dailyRate.toFixed(6),
      weeklyRate: weeklyRate.toFixed(6),
      monthlyRevenueTarget: monthlyRevenueTarget.toFixed(6),
      requiredGrossRevenue: requiredGrossRevenue.toFixed(6),
      baseRequiredGrossRevenue: baseRequiredGrossRevenue.toFixed(6),
      bufferAmount: bufferAmount.toFixed(6),
      annualExpenses: annualExpenses.toFixed(6),
      estimatedAnnualTaxes: estimatedAnnualTaxes.toFixed(6),
      estimatedPlatformFees: estimatedPlatformFees.toFixed(6),
      estimatedPaymentFees: estimatedPaymentFees.toFixed(6),
      totalFees: totalFees.toFixed(6),
      estimatedNetIncome: estimatedNetIncome.toFixed(6),
      billableHoursPerYear: billableHoursPerYear.toFixed(4),
      nonBillableHoursPerYear: nonBillableHoursPerYear.toFixed(4),
    },
  };
}

/**
 * Helper to keep monthly and annual income synchronized precisely.
 */
export function monthlyToAnnual(monthly: number | string): number {
  return toSafeNumber(toDecimal(monthly).mul(TWELVE).toDecimalPlaces(2));
}

export function annualToMonthly(annual: number | string): number {
  return toSafeNumber(toDecimal(annual).div(TWELVE).toDecimalPlaces(2));
}
