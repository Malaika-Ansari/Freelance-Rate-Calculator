export type CurrencyCode =
  | 'USD'
  | 'EUR'
  | 'GBP'
  | 'PKR'
  | 'AED'
  | 'SAR'
  | 'CAD'
  | 'AUD'
  | 'INR';

export type PageId =
  | 'dashboard'
  | 'hourly'
  | 'project'
  | 'income-expenses'
  | 'analytics'
  | 'saved'
  | 'settings';

export type ThemeMode = 'dark' | 'light';

export type ProjectCategory =
  | 'Website Development'
  | 'Graphic Design'
  | 'Social Media Marketing'
  | 'SEO Services'
  | 'Content Writing'
  | 'AI Automation'
  | 'Data Analysis'
  | 'Consulting'
  | 'Other';

export type ProjectComplexity = 'low' | 'medium' | 'high' | 'expert';

export type ExpenseCategory =
  | 'Software subscriptions'
  | 'Internet'
  | 'Electricity'
  | 'Equipment'
  | 'Marketing'
  | 'Education'
  | 'Office expenses'
  | 'Other';

export type ExpenseFrequency = 'monthly' | 'annual' | 'one-time';

export interface CurrencyInfo {
  code: CurrencyCode;
  name: string;
  symbol: string;
  locale: string;
  decimals: number;
}

export interface ExchangeRatesData {
  base: CurrencyCode;
  rates: Partial<Record<CurrencyCode, number>>;
  lastUpdated: string;
  source: string;
}

export interface HourlyRateInput {
  desiredMonthlyIncome: number;
  desiredAnnualIncome: number;
  monthlyBusinessExpenses: number;
  workingDaysPerWeek: number;
  workingHoursPerDay: number;
  workingWeeksPerYear: number;
  billableUtilizationPct: number;
  taxReservePct: number;
  platformCommissionPct: number;
  paymentProcessingPct: number;
  additionalBufferPct: number;
}

export interface HourlyRateResult {
  isValid: boolean;
  errors: string[];
  // Exact decimal strings are stored alongside numeric values for display/charts
  totalAnnualHours: number;
  billableHoursPerYear: number;
  nonBillableHoursPerYear: number;
  effectiveBillableHoursPerDay: number;
  effectiveBillableHoursPerWeek: number;
  annualExpenses: number;
  desiredAnnualIncome: number;
  preTaxIncomeNeeded: number;
  baseRequiredGrossRevenue: number;
  bufferAmount: number;
  requiredGrossRevenue: number;
  monthlyRevenueTarget: number;
  recommendedHourlyRate: number;
  baseHourlyRate: number;
  bufferHourlyImpact: number;
  dailyRate: number;
  fullDayHourlyRate: number;
  weeklyRate: number;
  estimatedPlatformFees: number;
  estimatedPaymentFees: number;
  totalFees: number;
  revenueAfterFees: number;
  profitBeforeTax: number;
  estimatedAnnualTaxes: number;
  estimatedNetIncome: number;
  bufferNetCushion: number;
  effectiveTaxRateOfGross: number;
  effectiveFeeRateOfGross: number;
  exact: {
    recommendedHourlyRate: string;
    baseHourlyRate: string;
    bufferHourlyImpact: string;
    dailyRate: string;
    weeklyRate: string;
    monthlyRevenueTarget: string;
    requiredGrossRevenue: string;
    baseRequiredGrossRevenue: string;
    bufferAmount: string;
    annualExpenses: string;
    estimatedAnnualTaxes: string;
    estimatedPlatformFees: string;
    estimatedPaymentFees: string;
    totalFees: string;
    estimatedNetIncome: string;
    billableHoursPerYear: string;
    nonBillableHoursPerYear: string;
  };
}

export interface ProjectPricingInput {
  projectName: string;
  clientName: string;
  projectCategory: ProjectCategory;
  projectDescription: string;
  deliveryDays: number;
  estimatedHours: number;
  complexity: ProjectComplexity;
  complexityMultiplier: number;
  hourlyRate: number;
  numberOfRevisions: number;
  additionalRevisionCost: number;
  urgentDeliveryPct: number;
  scopeCreepBufferPct: number;
  additionalExpenses: number;
  platformCommissionPct: number;
  paymentProcessingPct: number;
}

export interface ProjectPricingResult {
  isValid: boolean;
  errors: string[];
  baseProjectPrice: number;
  complexityAdjustment: number;
  complexityAdjustedPrice: number;
  revisionCharges: number;
  subtotalBeforeSurcharges: number;
  urgentDeliveryCharge: number;
  scopeCreepBuffer: number;
  additionalExpenses: number;
  totalClientQuotation: number;
  platformFeeAmount: number;
  paymentFeeAmount: number;
  totalFees: number;
  earningsAfterFeesOnly: number;
  estimatedFreelancerEarnings: number;
  effectiveHourlyRate: number;
  profitMarginPct: number;
  exact: {
    baseProjectPrice: string;
    complexityAdjustment: string;
    revisionCharges: string;
    urgentDeliveryCharge: string;
    scopeCreepBuffer: string;
    additionalExpenses: string;
    totalClientQuotation: string;
    platformFeeAmount: string;
    paymentFeeAmount: string;
    totalFees: string;
    estimatedFreelancerEarnings: string;
    effectiveHourlyRate: string;
  };
}

export interface ExpenseItem {
  id: string;
  name: string;
  category: ExpenseCategory;
  amount: number;
  frequency: ExpenseFrequency;
  date: string; // ISO yyyy-MM-dd
  notes?: string;
}

export interface IncomeEntry {
  id: string;
  source: string;
  amount: number;
  date: string; // ISO yyyy-MM-dd
  category?: string;
  notes?: string;
}

export interface IncomeExpenseSummary {
  monthlyRecurringExpenses: number;
  annualExpenses: number;
  totalRecordedIncome: number;
  monthlyIncomeEstimate: number;
  annualIncomeEstimate: number;
  totalExpenditure: number;
  netBeforeTaxAnnual: number;
  netBeforeTaxMonthly: number;
  taxReserveAnnual: number;
  taxReserveMonthly: number;
  netIncomeAnnual: number;
  netIncomeMonthly: number;
  savingsTargetAnnual: number;
  savingsTargetMonthly: number;
  disposableMonthly: number;
  expenseRatioPct: number;
  categoryBreakdown: Array<{
    category: ExpenseCategory;
    monthly: number;
    annual: number;
    sharePct: number;
  }>;
  monthlyTrend: Array<{
    month: string;
    monthKey: string;
    income: number;
    expenses: number;
    net: number;
  }>;
}

export type CalculationType = 'hourly' | 'project' | 'income-expense';

export interface SavedCalculationBase {
  id: string;
  name: string;
  type: CalculationType;
  currency: CurrencyCode;
  createdAt: string;
  updatedAt: string;
  notes?: string;
}

export interface SavedHourlyCalculation extends SavedCalculationBase {
  type: 'hourly';
  input: HourlyRateInput;
  result: HourlyRateResult;
}

export interface SavedProjectCalculation extends SavedCalculationBase {
  type: 'project';
  input: ProjectPricingInput;
  result: ProjectPricingResult;
}

export interface SavedIncomeExpenseCalculation extends SavedCalculationBase {
  type: 'income-expense';
  input: {
    expenses: ExpenseItem[];
    incomes: IncomeEntry[];
    taxReservePct: number;
    savingsTargetPct: number;
  };
  result: IncomeExpenseSummary;
}

export type SavedCalculation =
  | SavedHourlyCalculation
  | SavedProjectCalculation
  | SavedIncomeExpenseCalculation;

export interface AppSettings {
  preferredCurrency: CurrencyCode;
  defaultWorkingHours: number;
  defaultWorkingDays: number;
  defaultWorkingWeeks: number;
  defaultTaxReservePct: number;
  defaultPlatformFeePct: number;
  defaultPaymentFeePct: number;
  defaultBillableUtilizationPct: number;
  defaultSavingsTargetPct: number;
  theme: ThemeMode;
  freelancerName: string;
  freelancerEmail: string;
  businessName: string;
  quotationFooterNote: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  description?: string;
}
