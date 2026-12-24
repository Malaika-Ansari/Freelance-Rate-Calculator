import { describe, it, expect, beforeEach } from 'vitest';
import Decimal from 'decimal.js';
import {
  calculateHourlyRate,
  monthlyToAnnual,
  annualToMonthly,
} from '../calculators/hourlyRateCalculator';
import { calculateProjectPricing } from '../calculators/projectPricingCalculator';
import { calculateIncomeExpenseSummary } from '../calculators/incomeExpenseCalculator';
import { buildFinancialAnalytics } from '../calculators/financialAnalytics';
import { formatCurrency, convertCurrency } from '../utils/currency';
import { toDecimal, safeDivide } from '../utils/calculations';
import {
  saveCalculationsList,
  loadSavedCalculations,
  clearAllAppData,
} from '../services/storage';
import {
  buildCalculationsExportRows,
  generateCsvContent,
  formatQuotationPlainText,
} from '../services/exportService';
import type { HourlyRateInput, ProjectPricingInput, SavedCalculation } from '../types';

const baseHourlyInput: HourlyRateInput = {
  desiredMonthlyIncome: 5000,
  desiredAnnualIncome: 60000,
  monthlyBusinessExpenses: 500,
  workingDaysPerWeek: 5,
  workingHoursPerDay: 8,
  workingWeeksPerYear: 48,
  billableUtilizationPct: 70,
  taxReservePct: 25,
  platformCommissionPct: 10,
  paymentProcessingPct: 2.9,
  additionalBufferPct: 0,
};

const baseProjectInput: ProjectPricingInput = {
  projectName: 'Corporate Website',
  clientName: 'Acme Corp',
  projectCategory: 'Website Development',
  projectDescription: 'Responsive 5-page marketing website',
  deliveryDays: 14,
  estimatedHours: 40,
  complexity: 'medium',
  complexityMultiplier: 1.2,
  hourlyRate: 80,
  numberOfRevisions: 2,
  additionalRevisionCost: 150,
  urgentDeliveryPct: 0,
  scopeCreepBufferPct: 10,
  additionalExpenses: 200,
  platformCommissionPct: 10,
  paymentProcessingPct: 2.9,
};

describe('Hourly Rate Calculator — Mathematical Verification', () => {
  it('1. Normal hourly rate calculation matches independently verified formula', () => {
    const res = calculateHourlyRate(baseHourlyInput);
    expect(res.isValid).toBe(true);

    // Independent manual math:
    // Billable hours = 48 * 5 * 8 * 0.70 = 1344
    // Annual expenses = 500 * 12 = 6000
    // Pre-tax income = 60000 / (1 - 0.25) = 80000
    // Base gross = (6000 + 80000) / (1 - 0.10 - 0.029) = 86000 / 0.871 = 98737.0838117...
    // Hourly rate = 98737.0838117... / 1344 = 73.4650921218...
    expect(res.billableHoursPerYear).toBeCloseTo(1344, 6);
    expect(res.nonBillableHoursPerYear).toBeCloseTo(576, 6);
    expect(res.annualExpenses).toBe(6000);
    expect(res.preTaxIncomeNeeded).toBeCloseTo(80000, 6);
    expect(res.requiredGrossRevenue).toBeCloseTo(86000 / 0.871, 6);
    expect(res.recommendedHourlyRate).toBeCloseTo(86000 / 0.871 / 1344, 6);

    // Accounting identity check: Gross - Fees - Expenses - Taxes === Desired net income (60,000)
    const netCheck = new Decimal(res.exact.requiredGrossRevenue)
      .minus(res.exact.estimatedPlatformFees)
      .minus(res.exact.estimatedPaymentFees)
      .minus(res.exact.annualExpenses)
      .minus(res.exact.estimatedAnnualTaxes);
    expect(netCheck.toNumber()).toBeCloseTo(60000, 4);

    // Schedule consistency check: daily * days * weeks === annual target
    expect(res.dailyRate * 5 * 48).toBeCloseTo(res.requiredGrossRevenue, 4);
    expect(res.weeklyRate * 48).toBeCloseTo(res.requiredGrossRevenue, 4);
    expect(res.monthlyRevenueTarget * 12).toBeCloseTo(res.requiredGrossRevenue, 4);
  });

  it('2. High monthly income target scales accurately without overflow or NaN', () => {
    const res = calculateHourlyRate({
      ...baseHourlyInput,
      desiredMonthlyIncome: 50000,
      desiredAnnualIncome: 600000,
    });
    expect(res.isValid).toBe(true);
    expect(Number.isFinite(res.recommendedHourlyRate)).toBe(true);
    expect(res.estimatedNetIncome).toBeCloseTo(600000, 2);
  });

  it('3. Zero business expenses', () => {
    const res = calculateHourlyRate({
      ...baseHourlyInput,
      monthlyBusinessExpenses: 0,
      taxReservePct: 20,
      platformCommissionPct: 0,
      paymentProcessingPct: 0,
    });
    expect(res.isValid).toBe(true);
    expect(res.annualExpenses).toBe(0);
    // 60000 / 0.8 = 75000
    expect(res.requiredGrossRevenue).toBeCloseTo(75000, 6);
    expect(res.estimatedAnnualTaxes).toBeCloseTo(15000, 6);
    expect(res.estimatedNetIncome).toBeCloseTo(60000, 6);
  });

  it('4. Zero tax rate', () => {
    const res = calculateHourlyRate({
      ...baseHourlyInput,
      taxReservePct: 0,
      platformCommissionPct: 0,
      paymentProcessingPct: 0,
    });
    expect(res.isValid).toBe(true);
    expect(res.estimatedAnnualTaxes).toBe(0);
    expect(res.requiredGrossRevenue).toBeCloseTo(66000, 6);
    expect(res.estimatedNetIncome).toBeCloseTo(60000, 6);
  });

  it('5. Zero platform fees and payment processing fees', () => {
    const res = calculateHourlyRate({
      ...baseHourlyInput,
      platformCommissionPct: 0,
      paymentProcessingPct: 0,
    });
    expect(res.isValid).toBe(true);
    expect(res.totalFees).toBe(0);
    expect(res.requiredGrossRevenue).toBeCloseTo(86000, 6);
  });

  it('6. High platform commission (e.g., 50% platform + 5% payment)', () => {
    const res = calculateHourlyRate({
      ...baseHourlyInput,
      platformCommissionPct: 50,
      paymentProcessingPct: 5,
    });
    expect(res.isValid).toBe(true);
    // 86000 / (1 - 0.55) = 86000 / 0.45 = 191111.111...
    expect(res.requiredGrossRevenue).toBeCloseTo(86000 / 0.45, 5);
    expect(res.estimatedNetIncome).toBeCloseTo(60000, 3);
  });

  it('6b. Rejects combined fees >= 100% (prevents division by zero / negative)', () => {
    const res = calculateHourlyRate({
      ...baseHourlyInput,
      platformCommissionPct: 90,
      paymentProcessingPct: 10,
    });
    expect(res.isValid).toBe(false);
    expect(res.errors.length).toBeGreaterThan(0);
    expect(res.recommendedHourlyRate).toBe(0);
  });

  it('7. Low billable utilization increases hourly rate proportionally', () => {
    const highUtil = calculateHourlyRate({ ...baseHourlyInput, billableUtilizationPct: 80 });
    const lowUtil = calculateHourlyRate({ ...baseHourlyInput, billableUtilizationPct: 25 });
    expect(lowUtil.isValid).toBe(true);
    expect(lowUtil.recommendedHourlyRate / highUtil.recommendedHourlyRate).toBeCloseTo(80 / 25, 6);
  });

  it('8. Invalid negative inputs are rejected safely', () => {
    const res = calculateHourlyRate({
      ...baseHourlyInput,
      desiredMonthlyIncome: -1000,
      desiredAnnualIncome: -12000,
      monthlyBusinessExpenses: -200,
      taxReservePct: -5,
    });
    expect(res.isValid).toBe(false);
    expect(res.errors.length).toBeGreaterThanOrEqual(3);
    expect(Number.isNaN(res.recommendedHourlyRate)).toBe(false);
  });

  it('9. Zero working hours or zero weeks rejected (no division by zero or Infinity)', () => {
    const zeroHours = calculateHourlyRate({ ...baseHourlyInput, workingHoursPerDay: 0 });
    const zeroWeeks = calculateHourlyRate({ ...baseHourlyInput, workingWeeksPerYear: 0 });
    const zeroUtil = calculateHourlyRate({ ...baseHourlyInput, billableUtilizationPct: 0 });

    for (const r of [zeroHours, zeroWeeks, zeroUtil]) {
      expect(r.isValid).toBe(false);
      expect(Number.isFinite(r.recommendedHourlyRate)).toBe(true);
      expect(r.recommendedHourlyRate).toBe(0);
    }
  });

  it('Additional buffer is applied separately and impact is explicitly tracked', () => {
    const noBuffer = calculateHourlyRate({ ...baseHourlyInput, additionalBufferPct: 0 });
    const withBuffer = calculateHourlyRate({ ...baseHourlyInput, additionalBufferPct: 15 });

    expect(withBuffer.baseHourlyRate).toBeCloseTo(noBuffer.recommendedHourlyRate, 6);
    expect(withBuffer.bufferAmount).toBeCloseTo(noBuffer.requiredGrossRevenue * 0.15, 4);
    expect(withBuffer.requiredGrossRevenue).toBeCloseTo(noBuffer.requiredGrossRevenue * 1.15, 4);
    expect(withBuffer.bufferHourlyImpact).toBeCloseTo(noBuffer.recommendedHourlyRate * 0.15, 5);
    expect(withBuffer.recommendedHourlyRate).toBeCloseTo(
      withBuffer.baseHourlyRate + withBuffer.bufferHourlyImpact,
      6
    );
  });

  it('Monthly ↔ Annual synchronization helpers are exact', () => {
    expect(monthlyToAnnual(5000)).toBe(60000);
    expect(annualToMonthly(60000)).toBe(5000);
    expect(annualToMonthly(100000)).toBe(8333.33);
  });
});

describe('Project Pricing Calculator', () => {
  it('10. Project pricing with multiple revisions and complexity multiplier', () => {
    const res = calculateProjectPricing({
      ...baseProjectInput,
      estimatedHours: 40,
      hourlyRate: 80,
      complexityMultiplier: 1.2,
      numberOfRevisions: 4,
      additionalRevisionCost: 150,
      urgentDeliveryPct: 0,
      scopeCreepBufferPct: 10,
      additionalExpenses: 200,
    });
    expect(res.isValid).toBe(true);
    // Base = 40 * 80 = 3200
    // Complexity adj = 3200 * 0.2 = 640
    // Revisions = 4 * 150 = 600
    // Subtotal = 3200 + 640 + 600 = 4440
    // Scope buffer (10%) = 444
    // Total quote = 4440 + 444 + 200 = 5084
    expect(res.baseProjectPrice).toBe(3200);
    expect(res.complexityAdjustment).toBe(640);
    expect(res.revisionCharges).toBe(600);
    expect(res.subtotalBeforeSurcharges).toBe(4440);
    expect(res.scopeCreepBuffer).toBe(444);
    expect(res.totalClientQuotation).toBe(5084);
    expect(res.platformFeeAmount).toBeCloseTo(508.4, 5);
    expect(res.paymentFeeAmount).toBeCloseTo(5084 * 0.029, 5);
    expect(res.estimatedFreelancerEarnings).toBeCloseTo(
      5084 - 508.4 - 5084 * 0.029 - 200,
      5
    );
  });

  it('11. Urgent delivery surcharge applies accurately to subtotal', () => {
    const res = calculateProjectPricing({
      ...baseProjectInput,
      estimatedHours: 20,
      hourlyRate: 100,
      complexity: 'low',
      complexityMultiplier: 1.0,
      numberOfRevisions: 0,
      urgentDeliveryPct: 25,
      scopeCreepBufferPct: 0,
      additionalExpenses: 0,
      platformCommissionPct: 0,
      paymentProcessingPct: 0,
    });
    expect(res.isValid).toBe(true);
    expect(res.baseProjectPrice).toBe(2000);
    expect(res.urgentDeliveryCharge).toBe(500);
    expect(res.totalClientQuotation).toBe(2500);
    expect(res.estimatedFreelancerEarnings).toBe(2500);
    expect(res.effectiveHourlyRate).toBe(125);
  });
});

describe('Currency, Decimal Precision & Income/Expenses', () => {
  it('12. Currency formatting supports all 9 currencies cleanly without NaN', () => {
    const codes = ['USD', 'EUR', 'GBP', 'PKR', 'AED', 'SAR', 'CAD', 'AUD', 'INR'] as const;
    for (const code of codes) {
      const formatted = formatCurrency(1234.56, code);
      expect(formatted).toBeTruthy();
      expect(formatted).not.toContain('NaN');
      expect(formatted).not.toContain('Infinity');
    }

    // Conversion requires real rate data and never invents rates
    expect(convertCurrency(100, 'USD', 'EUR', null)).toBeNull();
    const conv = convertCurrency(100, 'USD', 'EUR', {
      base: 'USD',
      rates: { USD: 1, EUR: 0.92 },
      lastUpdated: new Date().toISOString(),
      source: 'test',
    });
    expect(conv?.toNumber()).toBeCloseTo(92, 6);
  });

  it('13. Decimal precision avoids JavaScript floating-point errors', () => {
    // Classic JS float trap: 0.1 + 0.2 === 0.30000000000000004
    const exactSum = toDecimal(0.1).plus(toDecimal(0.2));
    expect(exactSum.toString()).toBe('0.3');

    // Classic currency rounding: 19.99 * 100
    const mul = toDecimal(19.99).mul(100);
    expect(mul.toString()).toBe('1999');

    // Safe divide prevents Infinity
    expect(safeDivide(toDecimal(100), toDecimal(0)).toNumber()).toBe(0);
  });

  it('Income & Expense calculator normalizes frequencies and computes tax/savings', () => {
    const summary = calculateIncomeExpenseSummary(
      [
        { id: '1', name: 'Software', category: 'Software subscriptions', amount: 100, frequency: 'monthly', date: '2026-12-01' },
        { id: '2', name: 'Domain & Hosting', category: 'Internet', amount: 240, frequency: 'annual', date: '2026-12-01' },
      ],
      [{ id: 'i1', source: 'Client A', amount: 5000, date: '2026-12-10' }],
      20, // tax %
      25  // savings %
    );
    expect(summary.monthlyRecurringExpenses).toBeCloseTo(120, 4); // 100 + 240/12
    expect(summary.annualExpenses).toBeCloseTo(1440, 4);
    expect(summary.annualIncomeEstimate).toBeCloseTo(60000, 4);
    expect(summary.netBeforeTaxAnnual).toBeCloseTo(58560, 4);
    expect(summary.taxReserveAnnual).toBeCloseTo(58560 * 0.2, 4);
    expect(summary.netIncomeAnnual).toBeCloseTo(58560 * 0.8, 4);
    expect(summary.savingsTargetAnnual).toBeCloseTo(58560 * 0.8 * 0.25, 4);
  });
});

describe('Storage, Analytics & Export Services', () => {
  beforeEach(() => {
    clearAllAppData();
  });

  it('14. Saving and retrieving calculations persists via LocalStorage', () => {
    const hResult = calculateHourlyRate(baseHourlyInput);
    const savedItem: SavedCalculation = {
      id: 'calc_test_1',
      name: '2027 Web Dev Target',
      type: 'hourly',
      currency: 'USD',
      createdAt: '2026-12-24T05:00:00.000Z',
      updatedAt: '2026-12-24T05:00:00.000Z',
      input: baseHourlyInput,
      result: hResult,
    };
    expect(saveCalculationsList([savedItem])).toBe(true);

    const loaded = loadSavedCalculations();
    expect(loaded).toHaveLength(1);
    expect(loaded[0].name).toBe('2027 Web Dev Target');
    expect(loaded[0].type).toBe('hourly');
    if (loaded[0].type === 'hourly') {
      expect(loaded[0].result.recommendedHourlyRate).toBeCloseTo(hResult.recommendedHourlyRate, 6);
    }
  });

  it('15. Exporting financial reports generates accurate CSV, Excel rows, and quotation text', () => {
    const hResult = calculateHourlyRate(baseHourlyInput);
    const pResult = calculateProjectPricing(baseProjectInput);

    const saved: SavedCalculation[] = [
      {
        id: 'h1',
        name: 'Base Hourly',
        type: 'hourly',
        currency: 'USD',
        createdAt: '2026-12-24T05:00:00.000Z',
        updatedAt: '2026-12-24T05:00:00.000Z',
        input: baseHourlyInput,
        result: hResult,
      },
      {
        id: 'p1',
        name: 'Corporate Website',
        type: 'project',
        currency: 'USD',
        createdAt: '2026-12-24T05:00:00.000Z',
        updatedAt: '2026-12-24T05:00:00.000Z',
        input: baseProjectInput,
        result: pResult,
      },
    ];

    const rows = buildCalculationsExportRows(saved);
    expect(rows).toHaveLength(2);
    expect(rows[0]['Type']).toBe('Hourly Rate');
    expect(rows[1]['Type']).toBe('Project Quote');
    expect(rows[1]['Primary Result']).toBeCloseTo(pResult.totalClientQuotation, 2);

    const csv = generateCsvContent(saved);
    expect(csv).toContain('"Base Hourly"');
    expect(csv).toContain('"Corporate Website"');
    expect(csv).toContain('"Primary Result"');

    const quoteText = formatQuotationPlainText(baseProjectInput, pResult, 'USD');
    expect(quoteText).toContain('Corporate Website');
    expect(quoteText).toContain('TOTAL CLIENT QUOTATION');

    const analytics = buildFinancialAnalytics({
      hourlyResult: hResult,
      incomeExpenseSummary: calculateIncomeExpenseSummary([], [], 25, 20),
      expenses: [],
      incomes: [],
      savedCalculations: saved,
    });
    expect(analytics.hasProjectData).toBe(true);
    expect(analytics.averageProjectQuote).toBeCloseTo(pResult.totalClientQuotation, 2);
    expect(analytics.totalProjectNetEarnings).toBeCloseTo(pResult.estimatedFreelancerEarnings, 2);
  });
});
