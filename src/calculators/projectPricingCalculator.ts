import Decimal from 'decimal.js';
import type {
  ProjectCategory,
  ProjectComplexity,
  ProjectPricingInput,
  ProjectPricingResult,
} from '../types';
import {
  isWithinSafeRange,
  safeDivide,
  toDecimal,
  toSafeNumber,
} from '../utils/calculations';

const HUNDRED = new Decimal(100);
const ZERO = new Decimal(0);

export const PROJECT_CATEGORIES: ProjectCategory[] = [
  'Website Development',
  'Graphic Design',
  'Social Media Marketing',
  'SEO Services',
  'Content Writing',
  'AI Automation',
  'Data Analysis',
  'Consulting',
  'Other',
];

export const COMPLEXITY_PRESETS: Record<
  ProjectComplexity,
  { label: string; multiplier: number; description: string }
> = {
  low: {
    label: 'Standard / Low',
    multiplier: 1.0,
    description: 'Clear requirements, proven workflow, minimal risk.',
  },
  medium: {
    label: 'Moderate / Medium',
    multiplier: 1.2,
    description: 'Custom features, moderate integration or research.',
  },
  high: {
    label: 'Complex / High',
    multiplier: 1.45,
    description: 'Multi-system architecture, high ambiguity, or specialized skill.',
  },
  expert: {
    label: 'Enterprise / Expert',
    multiplier: 1.75,
    description: 'Mission-critical, niche expertise, senior strategic ownership.',
  },
};

function createEmptyProjectResult(errors: string[]): ProjectPricingResult {
  return {
    isValid: false,
    errors,
    baseProjectPrice: 0,
    complexityAdjustment: 0,
    complexityAdjustedPrice: 0,
    revisionCharges: 0,
    subtotalBeforeSurcharges: 0,
    urgentDeliveryCharge: 0,
    scopeCreepBuffer: 0,
    additionalExpenses: 0,
    totalClientQuotation: 0,
    platformFeeAmount: 0,
    paymentFeeAmount: 0,
    totalFees: 0,
    earningsAfterFeesOnly: 0,
    estimatedFreelancerEarnings: 0,
    effectiveHourlyRate: 0,
    profitMarginPct: 0,
    exact: {
      baseProjectPrice: '0',
      complexityAdjustment: '0',
      revisionCharges: '0',
      urgentDeliveryCharge: '0',
      scopeCreepBuffer: '0',
      additionalExpenses: '0',
      totalClientQuotation: '0',
      platformFeeAmount: '0',
      paymentFeeAmount: '0',
      totalFees: '0',
      estimatedFreelancerEarnings: '0',
      effectiveHourlyRate: '0',
    },
  };
}

/**
 * Core Project Quotation Pricing Engine (Decimal.js precision)
 *
 * Formulas:
 * - Base project price        = Estimated hours * Hourly rate
 * - Complexity adjustment     = Base project price * (Complexity multiplier - 1)
 * - Revision charges          = Number of revisions * Additional revision cost
 * - Subtotal                  = Base + Complexity adjustment + Revision charges
 * - Urgent delivery charge    = Subtotal * (Urgent delivery surcharge % / 100)
 * - Scope creep buffer        = Subtotal * (Scope creep buffer % / 100)
 * - Total client quotation    = Subtotal + Urgent charge + Scope buffer + Additional expenses
 * - Platform / Payment fees   = Total client quotation * fee %
 * - Estimated net earnings    = Total client quotation - Total fees - Additional expenses
 */
export function calculateProjectPricing(
  input: ProjectPricingInput
): ProjectPricingResult {
  const errors: string[] = [];

  const hours = toDecimal(input.estimatedHours);
  const hourlyRate = toDecimal(input.hourlyRate);
  const multiplier = toDecimal(
    input.complexityMultiplier || COMPLEXITY_PRESETS[input.complexity]?.multiplier || 1
  );
  const revisions = toDecimal(input.numberOfRevisions);
  const revisionCost = toDecimal(input.additionalRevisionCost);
  const urgentPct = toDecimal(input.urgentDeliveryPct);
  const scopePct = toDecimal(input.scopeCreepBufferPct);
  const expenses = toDecimal(input.additionalExpenses);
  const platformPct = toDecimal(input.platformCommissionPct);
  const paymentPct = toDecimal(input.paymentProcessingPct);

  if (hours.lte(ZERO)) errors.push('Estimated working hours must be greater than zero.');
  if (hourlyRate.lt(ZERO)) errors.push('Hourly rate cannot be negative.');
  if (multiplier.lt(1) || multiplier.gt(5)) {
    errors.push('Complexity multiplier must be between 1.0 and 5.0.');
  }
  if (revisions.lt(ZERO) || !revisions.isInteger()) {
    errors.push('Number of revisions must be a non-negative whole number.');
  }
  if (revisionCost.lt(ZERO)) errors.push('Additional revision cost cannot be negative.');
  if (urgentPct.lt(ZERO)) errors.push('Urgent delivery surcharge cannot be negative.');
  if (scopePct.lt(ZERO)) errors.push('Scope creep buffer cannot be negative.');
  if (expenses.lt(ZERO)) errors.push('Additional expenses cannot be negative.');
  if (platformPct.lt(ZERO) || platformPct.gte(100)) {
    errors.push('Platform commission must be between 0% and 99.9%.');
  }
  if (paymentPct.lt(ZERO) || paymentPct.gte(100)) {
    errors.push('Payment processing fee must be between 0% and 99.9%.');
  }
  if (platformPct.plus(paymentPct).gte(100)) {
    errors.push('Combined platform and payment fees must be less than 100%.');
  }
  if (!isWithinSafeRange(hours.mul(hourlyRate))) {
    errors.push('Calculated project price exceeds safe numeric bounds.');
  }

  if (errors.length > 0) {
    return createEmptyProjectResult(errors);
  }

  const baseProjectPrice = hours.mul(hourlyRate);
  const complexityAdjustment = baseProjectPrice.mul(multiplier.minus(1));
  const complexityAdjustedPrice = baseProjectPrice.plus(complexityAdjustment);
  const revisionCharges = revisions.mul(revisionCost);
  const subtotalBeforeSurcharges = complexityAdjustedPrice.plus(revisionCharges);
  const urgentDeliveryCharge = subtotalBeforeSurcharges.mul(urgentPct.div(HUNDRED));
  const scopeCreepBuffer = subtotalBeforeSurcharges.mul(scopePct.div(HUNDRED));

  const totalClientQuotation = subtotalBeforeSurcharges
    .plus(urgentDeliveryCharge)
    .plus(scopeCreepBuffer)
    .plus(expenses);

  const platformFeeAmount = totalClientQuotation.mul(platformPct.div(HUNDRED));
  const paymentFeeAmount = totalClientQuotation.mul(paymentPct.div(HUNDRED));
  const totalFees = platformFeeAmount.plus(paymentFeeAmount);

  const earningsAfterFeesOnly = totalClientQuotation.minus(totalFees);
  const estimatedFreelancerEarnings = earningsAfterFeesOnly.minus(expenses);
  const effectiveHourlyRate = safeDivide(estimatedFreelancerEarnings, hours);
  const profitMarginPct = safeDivide(estimatedFreelancerEarnings, totalClientQuotation).mul(HUNDRED);

  return {
    isValid: true,
    errors: [],
    baseProjectPrice: toSafeNumber(baseProjectPrice),
    complexityAdjustment: toSafeNumber(complexityAdjustment),
    complexityAdjustedPrice: toSafeNumber(complexityAdjustedPrice),
    revisionCharges: toSafeNumber(revisionCharges),
    subtotalBeforeSurcharges: toSafeNumber(subtotalBeforeSurcharges),
    urgentDeliveryCharge: toSafeNumber(urgentDeliveryCharge),
    scopeCreepBuffer: toSafeNumber(scopeCreepBuffer),
    additionalExpenses: toSafeNumber(expenses),
    totalClientQuotation: toSafeNumber(totalClientQuotation),
    platformFeeAmount: toSafeNumber(platformFeeAmount),
    paymentFeeAmount: toSafeNumber(paymentFeeAmount),
    totalFees: toSafeNumber(totalFees),
    earningsAfterFeesOnly: toSafeNumber(earningsAfterFeesOnly),
    estimatedFreelancerEarnings: toSafeNumber(estimatedFreelancerEarnings),
    effectiveHourlyRate: toSafeNumber(effectiveHourlyRate),
    profitMarginPct: toSafeNumber(profitMarginPct),
    exact: {
      baseProjectPrice: baseProjectPrice.toFixed(6),
      complexityAdjustment: complexityAdjustment.toFixed(6),
      revisionCharges: revisionCharges.toFixed(6),
      urgentDeliveryCharge: urgentDeliveryCharge.toFixed(6),
      scopeCreepBuffer: scopeCreepBuffer.toFixed(6),
      additionalExpenses: expenses.toFixed(6),
      totalClientQuotation: totalClientQuotation.toFixed(6),
      platformFeeAmount: platformFeeAmount.toFixed(6),
      paymentFeeAmount: paymentFeeAmount.toFixed(6),
      totalFees: totalFees.toFixed(6),
      estimatedFreelancerEarnings: estimatedFreelancerEarnings.toFixed(6),
      effectiveHourlyRate: effectiveHourlyRate.toFixed(6),
    },
  };
}
