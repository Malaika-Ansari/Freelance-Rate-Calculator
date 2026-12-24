import React, { useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Wallet,
  TrendingUp,
  ArrowUpRight,
  PiggyBank,
  Receipt,
  Save,
  RefreshCw,
} from 'lucide-react';
import { format } from 'date-fns';
import { useApp } from '../context/AppContext';
import { EXPENSE_CATEGORIES } from '../calculators/incomeExpenseCalculator';
import type { ExpenseCategory, ExpenseFrequency, ExpenseItem, IncomeEntry } from '../types';
import { expenseItemSchema, incomeEntrySchema } from '../utils/validation';
import { formatCurrency, getCurrencyInfo } from '../utils/currency';
import { formatDateDisplay, formatPercentage } from '../utils/formatting';
import {
  Badge,
  Button,
  Card,
  ConfirmModal,
  EmptyState,
  FormField,
  Modal,
  SaveDialog,
  StatCard,
} from '../components/ui/Primitives';

export const IncomeExpensesPage: React.FC = () => {
  const {
    settings,
    updateSettings,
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
    saveIncomeExpenseSnapshot,
    notify,
  } = useApp();

  const currency = settings.preferredCurrency;
  const sym = getCurrencyInfo(currency).symbol;

  const [tab, setTab] = useState<'expenses' | 'income'>('expenses');
  const [saveOpen, setSaveOpen] = useState(false);

  // Expense form modal state
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<ExpenseItem | null>(null);
  const [expName, setExpName] = useState('');
  const [expCategory, setExpCategory] = useState<ExpenseCategory>('Software subscriptions');
  const [expAmount, setExpAmount] = useState('');
  const [expFrequency, setExpFrequency] = useState<ExpenseFrequency>('monthly');
  const [expDate, setExpDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [expNotes, setExpNotes] = useState('');
  const [expError, setExpError] = useState('');

  // Income form modal state
  const [incomeModalOpen, setIncomeModalOpen] = useState(false);
  const [editingIncome, setEditingIncome] = useState<IncomeEntry | null>(null);
  const [incSource, setIncSource] = useState('');
  const [incAmount, setIncAmount] = useState('');
  const [incDate, setIncDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [incCategory, setIncCategory] = useState('Client Project');
  const [incNotes, setIncNotes] = useState('');
  const [incError, setIncError] = useState('');

  // Delete confirm
  const [deleteTarget, setDeleteTarget] = useState<{
    kind: 'expense' | 'income';
    id: string;
    label: string;
  } | null>(null);

  const openAddExpense = () => {
    setEditingExpense(null);
    setExpName('');
    setExpCategory('Software subscriptions');
    setExpAmount('');
    setExpFrequency('monthly');
    setExpDate(format(new Date(), 'yyyy-MM-dd'));
    setExpNotes('');
    setExpError('');
    setExpenseModalOpen(true);
  };

  const openEditExpense = (item: ExpenseItem) => {
    setEditingExpense(item);
    setExpName(item.name);
    setExpCategory(item.category);
    setExpAmount(String(item.amount));
    setExpFrequency(item.frequency);
    setExpDate(item.date);
    setExpNotes(item.notes ?? '');
    setExpError('');
    setExpenseModalOpen(true);
  };

  const handleSaveExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = expenseItemSchema.safeParse({
      name: expName,
      category: expCategory,
      amount: expAmount,
      frequency: expFrequency,
      date: expDate,
      notes: expNotes,
    });
    if (!parsed.success) {
      setExpError(parsed.error.issues[0]?.message ?? 'Invalid expense details');
      return;
    }
    if (editingExpense) {
      updateExpense(editingExpense.id, parsed.data);
    } else {
      addExpense(parsed.data);
    }
    setExpenseModalOpen(false);
  };

  const openAddIncome = () => {
    setEditingIncome(null);
    setIncSource('');
    setIncAmount('');
    setIncDate(format(new Date(), 'yyyy-MM-dd'));
    setIncCategory('Client Project');
    setIncNotes('');
    setIncError('');
    setIncomeModalOpen(true);
  };

  const openEditIncome = (entry: IncomeEntry) => {
    setEditingIncome(entry);
    setIncSource(entry.source);
    setIncAmount(String(entry.amount));
    setIncDate(entry.date);
    setIncCategory(entry.category ?? 'Client Project');
    setIncNotes(entry.notes ?? '');
    setIncError('');
    setIncomeModalOpen(true);
  };

  const handleSaveIncome = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = incomeEntrySchema.safeParse({
      source: incSource,
      amount: incAmount,
      date: incDate,
      category: incCategory,
      notes: incNotes,
    });
    if (!parsed.success) {
      setIncError(parsed.error.issues[0]?.message ?? 'Invalid income details');
      return;
    }
    if (editingIncome) {
      updateIncome(editingIncome.id, parsed.data);
    } else {
      addIncome(parsed.data);
    }
    setIncomeModalOpen(false);
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    if (deleteTarget.kind === 'expense') deleteExpense(deleteTarget.id);
    else deleteIncome(deleteTarget.id);
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[var(--text-primary)]">
            Income & Expense Ledger
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Track real monthly expenses, client income, tax reserves, and savings targets.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            icon={<RefreshCw className="w-3.5 h-3.5" />}
            onClick={syncExpensesToHourly}
            disabled={expenses.length === 0}
          >
            Sync Expenses to Rate
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={<Save className="w-3.5 h-3.5" />}
            onClick={() => setSaveOpen(true)}
            disabled={expenses.length === 0 && incomes.length === 0}
          >
            Save Snapshot
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon={<Plus className="w-3.5 h-3.5" />}
            onClick={tab === 'expenses' ? openAddExpense : openAddIncome}
          >
            {tab === 'expenses' ? 'Add Expense' : 'Add Income'}
          </Button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Recorded Income"
          value={formatCurrency(incomeExpenseSummary.totalRecordedIncome, currency)}
          sublabel={`Annualized: ${formatCurrency(incomeExpenseSummary.annualIncomeEstimate, currency)}`}
          accent="emerald"
          icon={<TrendingUp className="w-5 h-5" />}
        />
        <StatCard
          label="Monthly Recurring Expenses"
          value={formatCurrency(incomeExpenseSummary.monthlyRecurringExpenses, currency)}
          sublabel={`Annual total: ${formatCurrency(incomeExpenseSummary.annualExpenses, currency)}`}
          accent="rose"
          icon={<Receipt className="w-5 h-5" />}
        />
        <StatCard
          label="Estimated Net Income / Yr"
          value={formatCurrency(incomeExpenseSummary.netIncomeAnnual, currency)}
          sublabel={`Monthly: ${formatCurrency(incomeExpenseSummary.netIncomeMonthly, currency)}`}
          accent="blue"
          icon={<Wallet className="w-5 h-5" />}
        />
        <StatCard
          label="Savings Target / Mo"
          value={formatCurrency(incomeExpenseSummary.savingsTargetMonthly, currency)}
          sublabel={`Tax reserve: ${formatCurrency(incomeExpenseSummary.taxReserveMonthly, currency)}/mo`}
          badge={`${settings.defaultSavingsTargetPct}% goal`}
          accent="amber"
          icon={<PiggyBank className="w-5 h-5" />}
        />
      </div>

      {/* Tax Reserve & Savings Goal Controls */}
      <Card padding="p-4 sm:p-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <FormField
            label="Tax Reserve (%)"
            htmlFor="ledger-tax-pct"
            tooltip="Reserved from positive net profit before calculating take-home income and savings."
          >
            <input
              id="ledger-tax-pct"
              type="number"
              min="0"
              max="99.9"
              step="0.5"
              className="input-field font-mono-num"
              value={settings.defaultTaxReservePct}
              onChange={(e) => {
                const v = Math.min(99.9, Math.max(0, Number(e.target.value) || 0));
                updateSettings({ defaultTaxReservePct: v });
              }}
            />
          </FormField>

          <FormField
            label="Savings Target (% of Net)"
            htmlFor="ledger-savings-pct"
            tooltip="Percentage of after-tax net income directed to savings or emergency reserves."
          >
            <input
              id="ledger-savings-pct"
              type="number"
              min="0"
              max="100"
              step="1"
              className="input-field font-mono-num"
              value={settings.defaultSavingsTargetPct}
              onChange={(e) => {
                const v = Math.min(100, Math.max(0, Number(e.target.value) || 0));
                updateSettings({ defaultSavingsTargetPct: v });
              }}
            />
          </FormField>

          <div className="surface-elevated rounded-xl px-4 py-2.5 flex items-center justify-between text-xs">
            <span className="text-[var(--text-muted)]">Disposable / mo after savings</span>
            <span className="font-mono-num font-bold text-sm text-[var(--text-primary)]">
              {formatCurrency(incomeExpenseSummary.disposableMonthly, currency)}
            </span>
          </div>
        </div>
      </Card>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Ledger Table with Tabs */}
        <Card className="xl:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5 border-b border-[var(--border-subtle)] pb-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTab('expenses')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  tab === 'expenses'
                    ? 'bg-blue-600 text-white'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                Expenses ({expenses.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('income')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  tab === 'income'
                    ? 'bg-emerald-600 text-white'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                Income ({incomes.length})
              </button>
            </div>
            <Button
              variant="ghost"
              size="sm"
              icon={<Plus className="w-3.5 h-3.5" />}
              onClick={tab === 'expenses' ? openAddExpense : openAddIncome}
            >
              Add {tab === 'expenses' ? 'Expense' : 'Income'}
            </Button>
          </div>

          {tab === 'expenses' ? (
            expenses.length === 0 ? (
              <EmptyState
                icon={<Receipt className="w-5 h-5" />}
                title="No expenses recorded yet"
                description="Add your software subscriptions, internet, electricity, equipment, marketing, and office costs to calculate accurate overhead."
                action={
                  <Button size="sm" icon={<Plus className="w-3.5 h-3.5" />} onClick={openAddExpense}>
                    Add First Expense
                  </Button>
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-[11px] uppercase tracking-wider text-[var(--text-muted)] border-b border-[var(--border-subtle)]">
                      <th className="pb-2.5 pr-4">Expense</th>
                      <th className="pb-2.5 pr-4">Category</th>
                      <th className="pb-2.5 pr-4">Frequency</th>
                      <th className="pb-2.5 pr-4 text-right">Amount</th>
                      <th className="pb-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]/70">
                    {expenses.map((item) => (
                      <tr key={item.id} className="hover:bg-[var(--bg-hover)] transition-colors">
                        <td className="py-3 pr-4">
                          <div className="font-semibold text-[var(--text-primary)] text-xs sm:text-sm">
                            {item.name}
                          </div>
                          <div className="text-[11px] text-[var(--text-muted)]">
                            {formatDateDisplay(item.date)}
                          </div>
                        </td>
                        <td className="py-3 pr-4">
                          <Badge variant="slate">{item.category}</Badge>
                        </td>
                        <td className="py-3 pr-4">
                          <Badge
                            variant={
                              item.frequency === 'monthly'
                                ? 'blue'
                                : item.frequency === 'annual'
                                  ? 'amber'
                                  : 'slate'
                            }
                          >
                            {item.frequency}
                          </Badge>
                        </td>
                        <td className="py-3 pr-4 text-right font-mono-num font-bold text-rose-400">
                          {formatCurrency(item.amount, currency)}
                        </td>
                        <td className="py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditExpense(item)}
                              aria-label={`Edit ${item.name}`}
                              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-blue-400 hover:bg-[var(--bg-hover)] cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setDeleteTarget({ kind: 'expense', id: item.id, label: item.name })
                              }
                              aria-label={`Delete ${item.name}`}
                              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          ) : incomes.length === 0 ? (
            <EmptyState
              icon={<ArrowUpRight className="w-5 h-5" />}
              title="No income recorded yet"
              description="Log client payments, retainers, or freelance platform payouts to track monthly trends and automatic tax reserves."
              action={
                <Button size="sm" variant="success" icon={<Plus className="w-3.5 h-3.5" />} onClick={openAddIncome}>
                  Add First Income Entry
                </Button>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-[11px] uppercase tracking-wider text-[var(--text-muted)] border-b border-[var(--border-subtle)]">
                    <th className="pb-2.5 pr-4">Source</th>
                    <th className="pb-2.5 pr-4">Category</th>
                    <th className="pb-2.5 pr-4">Date</th>
                    <th className="pb-2.5 pr-4 text-right">Amount</th>
                    <th className="pb-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]/70">
                  {incomes.map((entry) => (
                    <tr key={entry.id} className="hover:bg-[var(--bg-hover)] transition-colors">
                      <td className="py-3 pr-4 font-semibold text-[var(--text-primary)] text-xs sm:text-sm">
                        {entry.source}
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant="emerald">{entry.category || 'Client'}</Badge>
                      </td>
                      <td className="py-3 pr-4 text-xs text-[var(--text-muted)]">
                        {formatDateDisplay(entry.date)}
                      </td>
                      <td className="py-3 pr-4 text-right font-mono-num font-bold text-emerald-400">
                        {formatCurrency(entry.amount, currency)}
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditIncome(entry)}
                            aria-label={`Edit ${entry.source}`}
                            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-blue-400 hover:bg-[var(--bg-hover)] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteTarget({ kind: 'income', id: entry.id, label: entry.source })
                            }
                            aria-label={`Delete ${entry.source}`}
                            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        {/* Right: Category Breakdown */}
        <Card className="xl:col-span-4">
          <h3 className="text-sm font-bold text-[var(--text-primary)] mb-1">
            Annual Expense Breakdown
          </h3>
          <p className="text-xs text-[var(--text-muted)] mb-4">
            By category (normalized annually)
          </p>
          {incomeExpenseSummary.annualExpenses > 0 ? (
            <div className="space-y-3">
              {incomeExpenseSummary.categoryBreakdown
                .filter((c) => c.annual > 0)
                .map((cat) => (
                  <div key={cat.category} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[var(--text-secondary)]">
                        {cat.category}
                      </span>
                      <span className="font-mono-num text-[var(--text-primary)] font-semibold">
                        {formatCurrency(cat.annual, currency)} ({formatPercentage(cat.sharePct, 0)})
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[var(--bg-surface-elevated)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-500"
                        style={{ width: `${Math.min(100, cat.sharePct)}%` }}
                      />
                    </div>
                  </div>
                ))}
              <div className="pt-3 mt-3 border-t border-[var(--border-subtle)] flex justify-between text-xs font-bold">
                <span>Total Annual Expenditure</span>
                <span className="font-mono-num text-rose-400">
                  {formatCurrency(incomeExpenseSummary.annualExpenses, currency)}
                </span>
              </div>
            </div>
          ) : (
            <p className="text-xs text-[var(--text-muted)] py-6 text-center">
              Category shares will appear automatically once you add expenses.
            </p>
          )}
        </Card>
      </div>

      {/* Add/Edit Expense Modal */}
      <Modal
        open={expenseModalOpen}
        onClose={() => setExpenseModalOpen(false)}
        title={editingExpense ? 'Edit Expense' : 'Add Business Expense'}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSaveExpense} className="space-y-4">
          {expError && (
            <div className="p-2.5 rounded-lg bg-rose-500/15 border border-rose-500/40 text-xs text-rose-300">
              {expError}
            </div>
          )}
          <FormField label="Expense Name" htmlFor="exp-name">
            <input
              id="exp-name"
              type="text"
              className="input-field"
              value={expName}
              onChange={(e) => setExpName(e.target.value)}
              placeholder="e.g., Adobe Creative Cloud"
              required
              autoFocus
            />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Category" htmlFor="exp-category">
              <select
                id="exp-category"
                className="input-field cursor-pointer"
                value={expCategory}
                onChange={(e) => setExpCategory(e.target.value as ExpenseCategory)}
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Frequency" htmlFor="exp-freq">
              <select
                id="exp-freq"
                className="input-field cursor-pointer"
                value={expFrequency}
                onChange={(e) => setExpFrequency(e.target.value as ExpenseFrequency)}
              >
                <option value="monthly">Monthly</option>
                <option value="annual">Annual</option>
                <option value="one-time">One-time</option>
              </select>
            </FormField>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormField label={`Amount (${sym})`} htmlFor="exp-amount">
              <input
                id="exp-amount"
                type="number"
                min="0.01"
                step="any"
                className="input-field font-mono-num"
                value={expAmount}
                onChange={(e) => setExpAmount(e.target.value)}
                required
              />
            </FormField>
            <FormField label="Date" htmlFor="exp-date">
              <input
                id="exp-date"
                type="date"
                className="input-field"
                value={expDate}
                onChange={(e) => setExpDate(e.target.value)}
                required
              />
            </FormField>
          </div>
          <FormField label="Notes (optional)" htmlFor="exp-notes">
            <input
              id="exp-notes"
              type="text"
              className="input-field"
              value={expNotes}
              onChange={(e) => setExpNotes(e.target.value)}
              placeholder="Subscription renewal note, invoice ref..."
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setExpenseModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {editingExpense ? 'Update Expense' : 'Add Expense'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Add/Edit Income Modal */}
      <Modal
        open={incomeModalOpen}
        onClose={() => setIncomeModalOpen(false)}
        title={editingIncome ? 'Edit Income Entry' : 'Record Income'}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSaveIncome} className="space-y-4">
          {incError && (
            <div className="p-2.5 rounded-lg bg-rose-500/15 border border-rose-500/40 text-xs text-rose-300">
              {incError}
            </div>
          )}
          <FormField label="Income Source / Client" htmlFor="inc-source">
            <input
              id="inc-source"
              type="text"
              className="input-field"
              value={incSource}
              onChange={(e) => setIncSource(e.target.value)}
              placeholder="e.g., Website Redesign — Acme Corp"
              required
              autoFocus
            />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label={`Amount (${sym})`} htmlFor="inc-amount">
              <input
                id="inc-amount"
                type="number"
                min="0.01"
                step="any"
                className="input-field font-mono-num"
                value={incAmount}
                onChange={(e) => setIncAmount(e.target.value)}
                required
              />
            </FormField>
            <FormField label="Date Received" htmlFor="inc-date">
              <input
                id="inc-date"
                type="date"
                className="input-field"
                value={incDate}
                onChange={(e) => setIncDate(e.target.value)}
                required
              />
            </FormField>
          </div>
          <FormField label="Category" htmlFor="inc-cat">
            <input
              id="inc-cat"
              type="text"
              className="input-field"
              value={incCategory}
              onChange={(e) => setIncCategory(e.target.value)}
              placeholder="Client Project, Retainer, Consulting..."
            />
          </FormField>
          <FormField label="Notes (optional)" htmlFor="inc-notes">
            <input
              id="inc-notes"
              type="text"
              className="input-field"
              value={incNotes}
              onChange={(e) => setIncNotes(e.target.value)}
              placeholder="Invoice # or payment platform"
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setIncomeModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="success">
              {editingIncome ? 'Update Income' : 'Save Income'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.kind === 'expense' ? 'Expense' : 'Income'}?`}
        description={`Are you sure you want to delete "${deleteTarget?.label}"? All totals and charts will update automatically.`}
        confirmLabel="Delete"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <SaveDialog
        open={saveOpen}
        onClose={() => setSaveOpen(false)}
        title="Save Financial Snapshot"
        defaultName={`Income & Expenses Snapshot (${format(new Date(), 'MMM yyyy')})`}
        onSave={(name, notes) => {
          saveIncomeExpenseSnapshot(name, notes);
          notify('success', 'Snapshot archived to Saved Calculations');
        }}
      />
    </div>
  );
};
