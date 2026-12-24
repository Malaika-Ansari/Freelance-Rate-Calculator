import type {
  AppSettings,
  ExchangeRatesData,
  ExpenseItem,
  HourlyRateInput,
  IncomeEntry,
  ProjectPricingInput,
  SavedCalculation,
} from '../types';

const KEYS = {
  SETTINGS: 'frc_settings_v1',
  SAVED_CALCULATIONS: 'frc_saved_calculations_v1',
  EXPENSES: 'frc_expenses_v1',
  INCOMES: 'frc_incomes_v1',
  HOURLY_DRAFT: 'frc_hourly_draft_v1',
  PROJECT_DRAFT: 'frc_project_draft_v1',
  EXCHANGE_RATES: 'frc_exchange_rates_v1',
} as const;

export const DEFAULT_SETTINGS: AppSettings = {
  preferredCurrency: 'USD',
  defaultWorkingHours: 8,
  defaultWorkingDays: 5,
  defaultWorkingWeeks: 48,
  defaultTaxReservePct: 25,
  defaultPlatformFeePct: 10,
  defaultPaymentFeePct: 2.9,
  defaultBillableUtilizationPct: 70,
  defaultSavingsTargetPct: 20,
  theme: 'dark',
  freelancerName: '',
  freelancerEmail: '',
  businessName: '',
  quotationFooterNote:
    'This quotation is valid for 14 days from the date of issue. 50% deposit is required to begin work unless otherwise agreed in writing.',
};

export function createDefaultHourlyInput(settings: AppSettings = DEFAULT_SETTINGS): HourlyRateInput {
  return {
    desiredMonthlyIncome: 5000,
    desiredAnnualIncome: 60000,
    monthlyBusinessExpenses: 400,
    workingDaysPerWeek: settings.defaultWorkingDays,
    workingHoursPerDay: settings.defaultWorkingHours,
    workingWeeksPerYear: settings.defaultWorkingWeeks,
    billableUtilizationPct: settings.defaultBillableUtilizationPct,
    taxReservePct: settings.defaultTaxReservePct,
    platformCommissionPct: settings.defaultPlatformFeePct,
    paymentProcessingPct: settings.defaultPaymentFeePct,
    additionalBufferPct: 10,
  };
}

export function createDefaultProjectInput(
  settings: AppSettings = DEFAULT_SETTINGS,
  hourlyRate = 75
): ProjectPricingInput {
  return {
    projectName: '',
    clientName: '',
    projectCategory: 'Website Development',
    projectDescription: '',
    deliveryDays: 14,
    estimatedHours: 40,
    complexity: 'medium',
    complexityMultiplier: 1.2,
    hourlyRate,
    numberOfRevisions: 2,
    additionalRevisionCost: 120,
    urgentDeliveryPct: 0,
    scopeCreepBufferPct: 15,
    additionalExpenses: 0,
    platformCommissionPct: settings.defaultPlatformFeePct,
    paymentProcessingPct: settings.defaultPaymentFeePct,
  };
}

function safeRead<T>(key: string, fallback: T): T {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return fallback;
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function loadSettings(): AppSettings {
  const saved = safeRead<Partial<AppSettings>>(KEYS.SETTINGS, {});
  return { ...DEFAULT_SETTINGS, ...saved };
}

export function saveSettings(settings: AppSettings): boolean {
  return safeWrite(KEYS.SETTINGS, settings);
}

export function loadSavedCalculations(): SavedCalculation[] {
  const list = safeRead<SavedCalculation[]>(KEYS.SAVED_CALCULATIONS, []);
  return Array.isArray(list) ? list : [];
}

export function saveCalculationsList(list: SavedCalculation[]): boolean {
  return safeWrite(KEYS.SAVED_CALCULATIONS, list);
}

export function loadExpenses(): ExpenseItem[] {
  const list = safeRead<ExpenseItem[]>(KEYS.EXPENSES, []);
  return Array.isArray(list) ? list : [];
}

export function saveExpenses(list: ExpenseItem[]): boolean {
  return safeWrite(KEYS.EXPENSES, list);
}

export function loadIncomes(): IncomeEntry[] {
  const list = safeRead<IncomeEntry[]>(KEYS.INCOMES, []);
  return Array.isArray(list) ? list : [];
}

export function saveIncomes(list: IncomeEntry[]): boolean {
  return safeWrite(KEYS.INCOMES, list);
}

export function loadHourlyDraft(settings: AppSettings): HourlyRateInput {
  const saved = safeRead<Partial<HourlyRateInput>>(KEYS.HOURLY_DRAFT, {});
  return { ...createDefaultHourlyInput(settings), ...saved };
}

export function saveHourlyDraft(input: HourlyRateInput): boolean {
  return safeWrite(KEYS.HOURLY_DRAFT, input);
}

export function loadProjectDraft(settings: AppSettings, hourlyRate = 75): ProjectPricingInput {
  const saved = safeRead<Partial<ProjectPricingInput>>(KEYS.PROJECT_DRAFT, {});
  return { ...createDefaultProjectInput(settings, hourlyRate), ...saved };
}

export function saveProjectDraft(input: ProjectPricingInput): boolean {
  return safeWrite(KEYS.PROJECT_DRAFT, input);
}

export function loadExchangeRates(): ExchangeRatesData | null {
  return safeRead<ExchangeRatesData | null>(KEYS.EXCHANGE_RATES, null);
}

export function saveExchangeRates(data: ExchangeRatesData): boolean {
  return safeWrite(KEYS.EXCHANGE_RATES, data);
}

export function clearAllAppData(): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    Object.values(KEYS).forEach((key) => window.localStorage.removeItem(key));
  } catch {
    // Ignore storage errors
  }
}
