import { describe, it, expect, vi, beforeEach } from 'vitest';
import type * as XlsxType from 'xlsx';

const exportSpies = vi.hoisted(() => ({
  pdfFiles: [] as Array<{ name: string; bytes: number }>,
  excelFiles: [] as Array<{ name: string; sheets: string[]; bytes: number }>,
}));

vi.mock('jspdf', async () => {
  const actual = await vi.importActual<{ default: new () => { save: (name?: string) => unknown; output: (type: 'arraybuffer') => ArrayBuffer } }>('jspdf');
  const RealJsPDF = actual.default;
  class SpyJsPDF extends RealJsPDF {
    constructor(...args: unknown[]) {
      super(...(args as []));
      this.save = ((name?: string) => {
        const buf = this.output('arraybuffer');
        exportSpies.pdfFiles.push({ name: name ?? '', bytes: buf.byteLength });
        return this;
      }) as typeof this.save;
    }
  }
  return { ...actual, default: SpyJsPDF };
});

vi.mock('xlsx', async () => {
  const actual = await vi.importActual<typeof XlsxType>('xlsx');
  return {
    ...actual,
    writeFile: (wb: XlsxType.WorkBook, filename: string) => {
      const out = actual.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
      exportSpies.excelFiles.push({
        name: filename,
        sheets: wb.SheetNames,
        bytes: out.byteLength,
      });
    },
  };
});

import { calculateHourlyRate } from '../calculators/hourlyRateCalculator';
import { calculateProjectPricing } from '../calculators/projectPricingCalculator';
import { calculateIncomeExpenseSummary } from '../calculators/incomeExpenseCalculator';
import {
  exportHourlyRatePdf,
  exportProjectQuotationPdf,
  exportFinancialSummaryPdf,
  exportCalculationsToExcel,
  generateCsvContent,
} from '../services/exportService';
import {
  DEFAULT_SETTINGS,
  saveExpenses,
  loadExpenses,
  saveIncomes,
  loadIncomes,
  saveSettings,
  loadSettings,
  clearAllAppData,
} from '../services/storage';
import { toDecimal, isWithinSafeRange } from '../utils/calculations';
import { formatCurrency } from '../utils/currency';
import type { HourlyRateInput, ProjectPricingInput, SavedCalculation } from '../types';

const validHourly: HourlyRateInput = {
  desiredMonthlyIncome: 6000,
  desiredAnnualIncome: 72000,
  monthlyBusinessExpenses: 450,
  workingDaysPerWeek: 5,
  workingHoursPerDay: 8,
  workingWeeksPerYear: 48,
  billableUtilizationPct: 65,
  taxReservePct: 25,
  platformCommissionPct: 10,
  paymentProcessingPct: 2.9,
  additionalBufferPct: 10,
};

const validProject: ProjectPricingInput = {
  projectName: 'AI Automation, Phase "1"',
  clientName: 'Globex Corp',
  projectCategory: 'AI Automation',
  projectDescription: 'Workflow automation with API integrations and testing.',
  deliveryDays: 10,
  estimatedHours: 32,
  complexity: 'high',
  complexityMultiplier: 1.45,
  hourlyRate: 95,
  numberOfRevisions: 3,
  additionalRevisionCost: 150,
  urgentDeliveryPct: 20,
  scopeCreepBufferPct: 15,
  additionalExpenses: 300,
  platformCommissionPct: 10,
  paymentProcessingPct: 2.9,
};

describe('Edge Cases — NaN, Infinity, Division by Zero & Bounds', () => {
  it('handles NaN, Infinity, and empty string numeric coercion safely', () => {
    const res = calculateHourlyRate({
      ...validHourly,
      desiredMonthlyIncome: Number.NaN,
      desiredAnnualIncome: Number.POSITIVE_INFINITY,
      monthlyBusinessExpenses: Number.NEGATIVE_INFINITY,
    });
    expect(res.isValid).toBe(true); // safely coerced to 0
    expect(Number.isFinite(res.recommendedHourlyRate)).toBe(true);
    expect(Number.isNaN(res.recommendedHourlyRate)).toBe(false);
    expect(toDecimal('invalid').toNumber()).toBe(0);
    expect(toDecimal('').toNumber()).toBe(0);
    expect(toDecimal('1,234.56').toNumber()).toBe(1234.56);
  });

  it('rejects values exceeding safe financial limit (1e12)', () => {
    expect(isWithinSafeRange(toDecimal('1e13'))).toBe(false);
    const res = calculateHourlyRate({
      ...validHourly,
      desiredMonthlyIncome: 1e12,
      desiredAnnualIncome: 1.2e13,
    });
    expect(res.isValid).toBe(false);
    expect(res.errors.some((e) => e.toLowerCase().includes('safe'))).toBe(true);
  });

  it('handles extreme valid tax rate (99%) and combined fees (99%) without Infinity/NaN', () => {
    const res = calculateHourlyRate({
      ...validHourly,
      taxReservePct: 99,
      platformCommissionPct: 50,
      paymentProcessingPct: 49,
      additionalBufferPct: 0,
    });
    expect(res.isValid).toBe(true);
    expect(Number.isFinite(res.recommendedHourlyRate)).toBe(true);
    expect(res.estimatedNetIncome).toBeCloseTo(72000, 1);
  });

  it('rejects taxReservePct = 100 and combined fees = 100', () => {
    expect(calculateHourlyRate({ ...validHourly, taxReservePct: 100 }).isValid).toBe(false);
    expect(
      calculateHourlyRate({ ...validHourly, platformCommissionPct: 60, paymentProcessingPct: 40 }).isValid
    ).toBe(false);
    expect(
      calculateProjectPricing({ ...validProject, platformCommissionPct: 80, paymentProcessingPct: 20 }).isValid
    ).toBe(false);
  });

  it('rejects invalid project hours, negative expenses, and fractional revisions', () => {
    expect(calculateProjectPricing({ ...validProject, estimatedHours: 0 }).isValid).toBe(false);
    expect(calculateProjectPricing({ ...validProject, estimatedHours: -5 }).isValid).toBe(false);
    expect(calculateProjectPricing({ ...validProject, additionalExpenses: -10 }).isValid).toBe(false);
    expect(calculateProjectPricing({ ...validProject, numberOfRevisions: 1.5 }).isValid).toBe(false);
    expect(calculateProjectPricing({ ...validProject, complexityMultiplier: 0.5 }).isValid).toBe(false);
  });

  it('formats NaN, Infinity, and negative values safely as currency', () => {
    expect(formatCurrency(Number.NaN, 'USD')).not.toContain('NaN');
    expect(formatCurrency(Number.POSITIVE_INFINITY, 'EUR')).not.toContain('Infinity');
    expect(formatCurrency(-250.5, 'GBP')).toContain('250.50');
  });
});

describe('Storage CRUD Persistence (Settings, Expenses, Income)', () => {
  beforeEach(() => clearAllAppData());

  it('persists settings, expenses, and income entries cleanly', () => {
    saveSettings({ ...DEFAULT_SETTINGS, preferredCurrency: 'PKR', defaultTaxReservePct: 18 });
    expect(loadSettings().preferredCurrency).toBe('PKR');
    expect(loadSettings().defaultTaxReservePct).toBe(18);

    saveExpenses([
      { id: 'e1', name: 'Fiber Internet', category: 'Internet', amount: 65, frequency: 'monthly', date: '2026-12-01' },
    ]);
    expect(loadExpenses()).toHaveLength(1);
    expect(loadExpenses()[0].name).toBe('Fiber Internet');

    saveIncomes([
      { id: 'i1', source: 'Retainer', amount: 3000, date: '2026-12-15' },
    ]);
    expect(loadIncomes()).toHaveLength(1);
    expect(loadIncomes()[0].amount).toBe(3000);
  });
});

describe('Actual PDF, Excel & CSV Export Execution', () => {
  beforeEach(() => {
    exportSpies.pdfFiles.length = 0;
    exportSpies.excelFiles.length = 0;
  });

  it('generates valid PDF reports & quotations without runtime errors', () => {
    const hRes = calculateHourlyRate(validHourly);
    const pRes = calculateProjectPricing(validProject);
    const expenses = [
      { id: 'e1', name: 'IDE License', category: 'Software subscriptions' as const, amount: 20, frequency: 'monthly' as const, date: '2026-12-01' },
    ];
    const incomes = [{ id: 'i1', source: 'Client A', amount: 4500, date: '2026-12-10' }];
    const ieSummary = calculateIncomeExpenseSummary(expenses, incomes, 25, 20);
    const saved: SavedCalculation[] = [
      {
        id: 'p1',
        name: validProject.projectName,
        type: 'project',
        currency: 'USD',
        createdAt: '2026-12-24T05:00:00.000Z',
        updatedAt: '2026-12-24T05:00:00.000Z',
        input: validProject,
        result: pRes,
      },
    ];

    exportHourlyRatePdf(validHourly, hRes, 'USD', DEFAULT_SETTINGS);
    exportProjectQuotationPdf(validProject, pRes, 'EUR', DEFAULT_SETTINGS);
    exportFinancialSummaryPdf({
      currency: 'GBP',
      settings: DEFAULT_SETTINGS,
      hourlyResult: hRes,
      incomeExpenseSummary: ieSummary,
      expenses,
      incomes,
      savedCalculations: saved,
    });

    expect(exportSpies.pdfFiles).toHaveLength(3);
    expect(exportSpies.pdfFiles[0].name).toMatch(/^hourly-rate-report-.*\.pdf$/);
    expect(exportSpies.pdfFiles[1].name).toMatch(/^quotation-.*\.pdf$/);
    expect(exportSpies.pdfFiles[2].name).toMatch(/^freelance-financial-report-.*\.pdf$/);
    for (const file of exportSpies.pdfFiles) {
      expect(file.bytes).toBeGreaterThan(2000);
    }
  });

  it('generates valid multi-sheet Excel (.xlsx) workbook and properly escaped CSV', () => {
    const pRes = calculateProjectPricing(validProject);
    const saved: SavedCalculation[] = [
      {
        id: 'p1',
        name: validProject.projectName,
        type: 'project',
        currency: 'USD',
        createdAt: '2026-12-24T05:00:00.000Z',
        updatedAt: '2026-12-24T05:00:00.000Z',
        input: validProject,
        result: pRes,
      },
    ];
    const expenses = [
      { id: 'e1', name: 'Internet', category: 'Internet' as const, amount: 50, frequency: 'monthly' as const, date: '2026-12-01' },
    ];
    const incomes = [{ id: 'i1', source: 'Globex', amount: 5000, date: '2026-12-12' }];

    exportCalculationsToExcel(saved, expenses, incomes);
    expect(exportSpies.excelFiles).toHaveLength(1);
    expect(exportSpies.excelFiles[0].sheets).toEqual(['Saved Calculations', 'Expenses', 'Income']);
    expect(exportSpies.excelFiles[0].bytes).toBeGreaterThan(1000);

    const csv = generateCsvContent(saved);
    expect(csv).toContain('"AI Automation, Phase ""1"""');
  });
});
