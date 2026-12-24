import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type {
  AppSettings,
  CurrencyCode,
  ExchangeRatesData,
  ExpenseItem,
  HourlyRateInput,
  HourlyRateResult,
  IncomeEntry,
  IncomeExpenseSummary,
  PageId,
  ProjectPricingInput,
  ProjectPricingResult,
  SavedCalculation,
  SavedHourlyCalculation,
  SavedProjectCalculation,
  ToastMessage,
} from '../types';
import { calculateHourlyRate } from '../calculators/hourlyRateCalculator';
import { calculateProjectPricing } from '../calculators/projectPricingCalculator';
import { calculateIncomeExpenseSummary } from '../calculators/incomeExpenseCalculator';
import {
  clearAllAppData,
  createDefaultHourlyInput,
  createDefaultProjectInput,
  DEFAULT_SETTINGS,
  loadExchangeRates,
  loadExpenses,
  loadHourlyDraft,
  loadIncomes,
  loadProjectDraft,
  loadSavedCalculations,
  loadSettings,
  saveCalculationsList,
  saveExpenses,
  saveHourlyDraft,
  saveIncomes,
  saveProjectDraft,
  saveSettings,
} from '../services/storage';
import { fetchLiveExchangeRates } from '../services/exchangeRateService';
import { generateId } from '../utils/calculations';

interface AppContextValue {
  // Navigation
  activePage: PageId;
  setActivePage: (page: PageId) => void;

  // Settings & Theme
  settings: AppSettings;
  updateSettings: (partial: Partial<AppSettings>) => void;
  setCurrency: (currency: CurrencyCode) => void;
  toggleTheme: () => void;
  resetSettingsOnly: () => void;
  resetAllData: () => void;

  // Exchange rates
  exchangeRates: ExchangeRatesData | null;
  ratesLoading: boolean;
  ratesError: string | null;
  refreshExchangeRates: (base?: CurrencyCode) => Promise<void>;

  // Live Hourly Rate Calculator state
  hourlyInput: HourlyRateInput;
  setHourlyInput: React.Dispatch<React.SetStateAction<HourlyRateInput>>;
  hourlyResult: HourlyRateResult;
  resetHourlyCalculator: () => void;
  editingCalcId: string | null;
  editingCalcType: 'hourly' | 'project' | null;
  setEditingCalcId: (id: string | null) => void;

  // Live Project Pricing Calculator state
  projectInput: ProjectPricingInput;
  setProjectInput: React.Dispatch<React.SetStateAction<ProjectPricingInput>>;
  projectResult: ProjectPricingResult;
  resetProjectCalculator: () => void;
  useRecommendedRateInProject: () => void;

  // Income & Expenses state
  expenses: ExpenseItem[];
  incomes: IncomeEntry[];
  incomeExpenseSummary: IncomeExpenseSummary;
  addExpense: (item: Omit<ExpenseItem, 'id'>) => void;
  updateExpense: (id: string, item: Omit<ExpenseItem, 'id'>) => void;
  deleteExpense: (id: string) => void;
  addIncome: (entry: Omit<IncomeEntry, 'id'>) => void;
  updateIncome: (id: string, entry: Omit<IncomeEntry, 'id'>) => void;
  deleteIncome: (id: string) => void;
  syncExpensesToHourly: () => void;

  // Saved Calculations CRUD
  savedCalculations: SavedCalculation[];
  saveHourlyCalculation: (name: string, notes?: string) => SavedCalculation | null;
  saveProjectCalculation: (name: string, notes?: string) => SavedCalculation | null;
  saveIncomeExpenseSnapshot: (name: string, notes?: string) => SavedCalculation;
  loadCalculationForEdit: (calc: SavedCalculation) => void;
  duplicateCalculation: (id: string) => void;
  deleteCalculation: (id: string) => void;
  renameCalculation: (id: string, name: string, notes?: string) => void;
  clearSavedCalculations: () => void;

  // Toasts
  toasts: ToastMessage[];
  notify: (type: ToastMessage['type'], title: string, description?: string) => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activePage, setActivePage] = useState<PageId>('dashboard');
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [expenses, setExpenses] = useState<ExpenseItem[]>(() => loadExpenses());
  const [incomes, setIncomes] = useState<IncomeEntry[]>(() => loadIncomes());
  const [savedCalculations, setSavedCalculations] = useState<SavedCalculation[]>(() =>
    loadSavedCalculations()
  );
  const [hourlyInput, setHourlyInput] = useState<HourlyRateInput>(() =>
    loadHourlyDraft(loadSettings())
  );
  const [projectInput, setProjectInput] = useState<ProjectPricingInput>(() => {
    const s = loadSettings();
    const h = calculateHourlyRate(loadHourlyDraft(s));
    return loadProjectDraft(s, h.isValid ? Number(h.recommendedHourlyRate.toFixed(2)) : 75);
  });
  const [editingCalcId, setEditingCalcId] = useState<string | null>(null);

  const [exchangeRates, setExchangeRates] = useState<ExchangeRatesData | null>(() =>
    loadExchangeRates()
  );
  const [ratesLoading, setRatesLoading] = useState(false);
  const [ratesError, setRatesError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (type: ToastMessage['type'], title: string, description?: string) => {
      const id = generateId('toast');
      setToasts((prev) => [...prev.slice(-4), { id, type, title, description }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  // Persist theme attribute on document root
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme);
  }, [settings.theme]);

  // Persist state slices to localStorage
  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveHourlyDraft(hourlyInput);
  }, [hourlyInput]);

  useEffect(() => {
    saveProjectDraft(projectInput);
  }, [projectInput]);

  useEffect(() => {
    saveExpenses(expenses);
  }, [expenses]);

  useEffect(() => {
    saveIncomes(incomes);
  }, [incomes]);

  useEffect(() => {
    saveCalculationsList(savedCalculations);
  }, [savedCalculations]);

  // Derived calculations (always via centralized Decimal.js engine)
  const hourlyResult = useMemo(() => calculateHourlyRate(hourlyInput), [hourlyInput]);
  const projectResult = useMemo(() => calculateProjectPricing(projectInput), [projectInput]);
  const incomeExpenseSummary = useMemo(
    () =>
      calculateIncomeExpenseSummary(
        expenses,
        incomes,
        settings.defaultTaxReservePct,
        settings.defaultSavingsTargetPct,
        0
      ),
    [expenses, incomes, settings.defaultTaxReservePct, settings.defaultSavingsTargetPct]
  );

  // Settings helpers
  const updateSettings = useCallback((partial: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  }, []);

  const setCurrency = useCallback(
    (currency: CurrencyCode) => {
      setSettings((prev) => ({ ...prev, preferredCurrency: currency }));
      notify('info', `Currency updated to ${currency}`, 'Display symbols updated across all calculators.');
    },
    [notify]
  );

  const toggleTheme = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  }, []);

  const resetSettingsOnly = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
    notify('success', 'Settings reset', 'Default preferences have been restored.');
  }, [notify]);

  const resetAllData = useCallback(() => {
    clearAllAppData();
    setSettings(DEFAULT_SETTINGS);
    setExpenses([]);
    setIncomes([]);
    setSavedCalculations([]);
    setHourlyInput(createDefaultHourlyInput(DEFAULT_SETTINGS));
    setProjectInput(createDefaultProjectInput(DEFAULT_SETTINGS, 75));
    setEditingCalcId(null);
    setExchangeRates(null);
    setRatesError(null);
    notify('success', 'All data cleared', 'Saved history, expenses, income, and settings were reset.');
  }, [notify]);

  // Live Exchange Rates
  const refreshExchangeRates = useCallback(
    async (base?: CurrencyCode) => {
      const targetBase = base ?? settings.preferredCurrency;
      setRatesLoading(true);
      setRatesError(null);
      try {
        const data = await fetchLiveExchangeRates(targetBase);
        setExchangeRates(data);
        notify('success', 'Exchange rates updated', `Loaded live rates relative to ${data.base}.`);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Could not fetch exchange rates.';
        setRatesError(msg);
        notify('error', 'Exchange rate update failed', msg);
      } finally {
        setRatesLoading(false);
      }
    },
    [notify, settings.preferredCurrency]
  );

  // Calculator resets
  const resetHourlyCalculator = useCallback(() => {
    setHourlyInput(createDefaultHourlyInput(settings));
    setEditingCalcId(null);
    notify('info', 'Hourly calculator reset', 'Inputs restored to your default settings.');
  }, [notify, settings]);

  const resetProjectCalculator = useCallback(() => {
    const rate = hourlyResult.isValid ? Number(hourlyResult.recommendedHourlyRate.toFixed(2)) : 75;
    setProjectInput(createDefaultProjectInput(settings, rate));
    setEditingCalcId(null);
    notify('info', 'Project calculator reset', 'Inputs restored to defaults.');
  }, [hourlyResult, notify, settings]);

  const useRecommendedRateInProject = useCallback(() => {
    if (!hourlyResult.isValid) {
      notify('error', 'Invalid hourly rate', 'Fix hourly rate calculator errors first.');
      return;
    }
    const rate = Number(hourlyResult.recommendedHourlyRate.toFixed(2));
    setProjectInput((prev) => ({
      ...prev,
      hourlyRate: rate,
      platformCommissionPct: hourlyInput.platformCommissionPct,
      paymentProcessingPct: hourlyInput.paymentProcessingPct,
    }));
    notify('success', 'Hourly rate applied', `Project pricing updated to ${rate}/hr.`);
  }, [hourlyInput.paymentProcessingPct, hourlyInput.platformCommissionPct, hourlyResult, notify]);

  // Expenses & Incomes CRUD
  const addExpense = useCallback(
    (item: Omit<ExpenseItem, 'id'>) => {
      setExpenses((prev) => [{ ...item, id: generateId('exp') }, ...prev]);
      notify('success', 'Expense added', item.name);
    },
    [notify]
  );

  const updateExpense = useCallback(
    (id: string, item: Omit<ExpenseItem, 'id'>) => {
      setExpenses((prev) => prev.map((e) => (e.id === id ? { ...item, id } : e)));
      notify('success', 'Expense updated', item.name);
    },
    [notify]
  );

  const deleteExpense = useCallback(
    (id: string) => {
      setExpenses((prev) => prev.filter((e) => e.id !== id));
      notify('info', 'Expense deleted');
    },
    [notify]
  );

  const addIncome = useCallback(
    (entry: Omit<IncomeEntry, 'id'>) => {
      setIncomes((prev) => [{ ...entry, id: generateId('inc') }, ...prev]);
      notify('success', 'Income recorded', entry.source);
    },
    [notify]
  );

  const updateIncome = useCallback(
    (id: string, entry: Omit<IncomeEntry, 'id'>) => {
      setIncomes((prev) => prev.map((i) => (i.id === id ? { ...entry, id } : i)));
      notify('success', 'Income updated', entry.source);
    },
    [notify]
  );

  const deleteIncome = useCallback(
    (id: string) => {
      setIncomes((prev) => prev.filter((i) => i.id !== id));
      notify('info', 'Income entry deleted');
    },
    [notify]
  );

  const syncExpensesToHourly = useCallback(() => {
    const monthlyTotal = Number(incomeExpenseSummary.monthlyRecurringExpenses.toFixed(2));
    setHourlyInput((prev) => ({ ...prev, monthlyBusinessExpenses: monthlyTotal }));
    notify(
      'success',
      'Expenses synced to Hourly Rate Calculator',
      `Monthly business expenses set to ${monthlyTotal.toFixed(2)}.`
    );
  }, [incomeExpenseSummary.monthlyRecurringExpenses, notify]);

  const editingCalcType = useMemo<'hourly' | 'project' | null>(() => {
    if (!editingCalcId) return null;
    const match = savedCalculations.find((c) => c.id === editingCalcId);
    if (!match || match.type === 'income-expense') return null;
    return match.type;
  }, [editingCalcId, savedCalculations]);

  // Saved Calculations CRUD
  const saveHourlyCalculation = useCallback(
    (name: string, notes?: string): SavedCalculation | null => {
      if (!hourlyResult.isValid) {
        notify('error', 'Cannot save calculation', 'Please fix validation errors first.');
        return null;
      }
      const now = new Date().toISOString();
      const target = editingCalcId
        ? savedCalculations.find(
            (c): c is SavedHourlyCalculation => c.id === editingCalcId && c.type === 'hourly'
          )
        : undefined;
      if (target) {
        const updated: SavedHourlyCalculation = {
          ...target,
          name: name.trim() || target.name,
          notes,
          currency: settings.preferredCurrency,
          updatedAt: now,
          input: { ...hourlyInput },
          result: { ...hourlyResult },
        };
        setSavedCalculations((prev) =>
          prev.map((c) => (c.id === target.id ? updated : c))
        );
        setEditingCalcId(null);
        notify('success', 'Saved calculation updated', updated.name);
        return updated;
      }

      const record: SavedCalculation = {
        id: generateId('calc'),
        name: name.trim() || `Hourly Rate (${settings.preferredCurrency})`,
        type: 'hourly',
        currency: settings.preferredCurrency,
        createdAt: now,
        updatedAt: now,
        notes,
        input: { ...hourlyInput },
        result: { ...hourlyResult },
      };
      setSavedCalculations((prev) => [record, ...prev]);
      notify('success', 'Calculation saved', record.name);
      return record;
    },
    [editingCalcId, hourlyInput, hourlyResult, notify, savedCalculations, settings.preferredCurrency]
  );

  const saveProjectCalculation = useCallback(
    (name: string, notes?: string): SavedCalculation | null => {
      if (!projectResult.isValid) {
        notify('error', 'Cannot save project quote', 'Please fix validation errors first.');
        return null;
      }
      const now = new Date().toISOString();
      const target = editingCalcId
        ? savedCalculations.find(
            (c): c is SavedProjectCalculation => c.id === editingCalcId && c.type === 'project'
          )
        : undefined;
      if (target) {
        const updated: SavedProjectCalculation = {
          ...target,
          name: name.trim() || target.name,
          notes,
          currency: settings.preferredCurrency,
          updatedAt: now,
          input: { ...projectInput },
          result: { ...projectResult },
        };
        setSavedCalculations((prev) =>
          prev.map((c) => (c.id === target.id ? updated : c))
        );
        setEditingCalcId(null);
        notify('success', 'Project quote updated', updated.name);
        return updated;
      }

      const record: SavedCalculation = {
        id: generateId('proj'),
        name: name.trim() || projectInput.projectName || `Project Quote (${projectInput.projectCategory})`,
        type: 'project',
        currency: settings.preferredCurrency,
        createdAt: now,
        updatedAt: now,
        notes,
        input: { ...projectInput },
        result: { ...projectResult },
      };
      setSavedCalculations((prev) => [record, ...prev]);
      notify('success', 'Project quote saved', record.name);
      return record;
    },
    [editingCalcId, notify, projectInput, projectResult, savedCalculations, settings.preferredCurrency]
  );

  const saveIncomeExpenseSnapshot = useCallback(
    (name: string, notes?: string): SavedCalculation => {
      const now = new Date().toISOString();
      const record: SavedCalculation = {
        id: generateId('snap'),
        name: name.trim() || 'Income & Expense Snapshot',
        type: 'income-expense',
        currency: settings.preferredCurrency,
        createdAt: now,
        updatedAt: now,
        notes,
        input: {
          expenses: [...expenses],
          incomes: [...incomes],
          taxReservePct: settings.defaultTaxReservePct,
          savingsTargetPct: settings.defaultSavingsTargetPct,
        },
        result: { ...incomeExpenseSummary },
      };
      setSavedCalculations((prev) => [record, ...prev]);
      notify('success', 'Financial snapshot saved', record.name);
      return record;
    },
    [
      expenses,
      incomeExpenseSummary,
      incomes,
      notify,
      settings.defaultSavingsTargetPct,
      settings.defaultTaxReservePct,
      settings.preferredCurrency,
    ]
  );

  const loadCalculationForEdit = useCallback(
    (calc: SavedCalculation) => {
      if (calc.type === 'hourly') {
        setHourlyInput({ ...calc.input });
        setEditingCalcId(calc.id);
        setActivePage('hourly');
        notify('info', 'Loaded for editing', calc.name);
      } else if (calc.type === 'project') {
        setProjectInput({ ...calc.input });
        setEditingCalcId(calc.id);
        setActivePage('project');
        notify('info', 'Loaded project quote for editing', calc.name);
      } else {
        setExpenses(calc.input.expenses);
        setIncomes(calc.input.incomes);
        setActivePage('income-expenses');
        notify('info', 'Snapshot loaded into Income & Expenses', calc.name);
      }
    },
    [notify]
  );

  const duplicateCalculation = useCallback(
    (id: string) => {
      const target = savedCalculations.find((c) => c.id === id);
      if (!target) return;
      const now = new Date().toISOString();
      const copy: SavedCalculation = {
        ...target,
        id: generateId(target.type === 'project' ? 'proj' : 'calc'),
        name: `${target.name} (Copy)`,
        createdAt: now,
        updatedAt: now,
      };
      setSavedCalculations((prev) => [copy, ...prev]);
      notify('success', 'Calculation duplicated', copy.name);
    },
    [notify, savedCalculations]
  );

  const deleteCalculation = useCallback(
    (id: string) => {
      setSavedCalculations((prev) => prev.filter((c) => c.id !== id));
      if (editingCalcId === id) setEditingCalcId(null);
      notify('info', 'Calculation deleted');
    },
    [editingCalcId, notify]
  );

  const renameCalculation = useCallback(
    (id: string, name: string, notes?: string) => {
      setSavedCalculations((prev) =>
        prev.map((c) =>
          c.id === id
            ? { ...c, name: name.trim() || c.name, notes: notes ?? c.notes, updatedAt: new Date().toISOString() }
            : c
        )
      );
      notify('success', 'Calculation updated', name);
    },
    [notify]
  );

  const clearSavedCalculations = useCallback(() => {
    setSavedCalculations([]);
    setEditingCalcId(null);
    notify('success', 'History cleared', 'All saved calculations have been removed.');
  }, [notify]);

  const value = useMemo<AppContextValue>(
    () => ({
      activePage,
      setActivePage,
      settings,
      updateSettings,
      setCurrency,
      toggleTheme,
      resetSettingsOnly,
      resetAllData,
      exchangeRates,
      ratesLoading,
      ratesError,
      refreshExchangeRates,
      hourlyInput,
      setHourlyInput,
      hourlyResult,
      resetHourlyCalculator,
      editingCalcId,
      editingCalcType,
      setEditingCalcId,
      projectInput,
      setProjectInput,
      projectResult,
      resetProjectCalculator,
      useRecommendedRateInProject,
      expenses,
      incomes,
      incomeExpenseSummary,
      addExpense,
      updateExpense,
      deleteExpense,
      addIncome,
      updateIncome,
      deleteIncome,
      syncExpensesToHourly,
      savedCalculations,
      saveHourlyCalculation,
      saveProjectCalculation,
      saveIncomeExpenseSnapshot,
      loadCalculationForEdit,
      duplicateCalculation,
      deleteCalculation,
      renameCalculation,
      clearSavedCalculations,
      toasts,
      notify,
      dismissToast,
    }),
    [
      activePage,
      settings,
      updateSettings,
      setCurrency,
      toggleTheme,
      resetSettingsOnly,
      resetAllData,
      exchangeRates,
      ratesLoading,
      ratesError,
      refreshExchangeRates,
      hourlyInput,
      hourlyResult,
      resetHourlyCalculator,
      editingCalcId,
      editingCalcType,
      projectInput,
      projectResult,
      resetProjectCalculator,
      useRecommendedRateInProject,
      expenses,
      incomes,
      incomeExpenseSummary,
      addExpense,
      updateExpense,
      deleteExpense,
      addIncome,
      updateIncome,
      deleteIncome,
      syncExpensesToHourly,
      savedCalculations,
      saveHourlyCalculation,
      saveProjectCalculation,
      saveIncomeExpenseSnapshot,
      loadCalculationForEdit,
      duplicateCalculation,
      deleteCalculation,
      renameCalculation,
      clearSavedCalculations,
      toasts,
      notify,
      dismissToast,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
