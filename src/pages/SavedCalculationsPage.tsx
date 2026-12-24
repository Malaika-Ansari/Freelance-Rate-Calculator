import React, { useMemo, useState } from 'react';
import {
  Search,
  Copy,
  Pencil,
  Trash2,
  FileSpreadsheet,
  FileDown,
  FileText,
  History,
  Eye,
  RotateCcw,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { CalculationType, SavedCalculation } from '../types';
import { formatCurrency } from '../utils/currency';
import { formatDateTimeDisplay, formatHours, formatPercentage } from '../utils/formatting';
import {
  exportCalculationsToCsv,
  exportCalculationsToExcel,
  exportFinancialSummaryPdf,
  exportHourlyRatePdf,
  exportProjectQuotationPdf,
} from '../services/exportService';
import {
  Badge,
  Button,
  Card,
  ConfirmModal,
  EmptyState,
  FormField,
  Modal,
} from '../components/ui/Primitives';

export const SavedCalculationsPage: React.FC = () => {
  const {
    settings,
    savedCalculations,
    expenses,
    incomes,
    hourlyResult,
    incomeExpenseSummary,
    loadCalculationForEdit,
    duplicateCalculation,
    deleteCalculation,
    renameCalculation,
    clearSavedCalculations,
    notify,
  } = useApp();

  const [query, setQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | CalculationType>('all');
  const [viewing, setViewing] = useState<SavedCalculation | null>(null);
  const [renaming, setRenaming] = useState<SavedCalculation | null>(null);
  const [renameVal, setRenameVal] = useState('');
  const [notesVal, setNotesVal] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [clearAllOpen, setClearAllOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return savedCalculations.filter((c) => {
      if (filterType !== 'all' && c.type !== filterType) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.type.toLowerCase().includes(q) ||
        c.currency.toLowerCase().includes(q) ||
        (c.notes?.toLowerCase().includes(q) ?? false) ||
        (c.type === 'project' && c.input.projectCategory.toLowerCase().includes(q))
      );
    });
  }, [savedCalculations, query, filterType]);

  const handleExportExcel = () => {
    try {
      exportCalculationsToExcel(filtered, expenses, incomes);
      notify('success', 'Excel workbook exported', `${filtered.length} calculation(s) included.`);
    } catch (err) {
      notify('error', 'Excel export failed', err instanceof Error ? err.message : undefined);
    }
  };

  const handleExportCsv = () => {
    try {
      exportCalculationsToCsv(filtered);
      notify('success', 'CSV exported', `${filtered.length} calculation(s) included.`);
    } catch (err) {
      notify('error', 'CSV export failed', err instanceof Error ? err.message : undefined);
    }
  };

  const handleExportPdf = () => {
    try {
      exportFinancialSummaryPdf({
        currency: settings.preferredCurrency,
        settings,
        hourlyResult,
        incomeExpenseSummary,
        expenses,
        incomes,
        savedCalculations: filtered,
      });
      notify('success', 'PDF report exported');
    } catch (err) {
      notify('error', 'PDF export failed', err instanceof Error ? err.message : undefined);
    }
  };

  const handleIndividualPdf = (calc: SavedCalculation) => {
    if (calc.type === 'hourly') {
      exportHourlyRatePdf(calc.input, calc.result, calc.currency, settings);
    } else if (calc.type === 'project') {
      exportProjectQuotationPdf(calc.input, calc.result, calc.currency, settings);
    } else {
      exportFinancialSummaryPdf({
        currency: calc.currency,
        settings,
        hourlyResult,
        incomeExpenseSummary: calc.result,
        expenses: calc.input.expenses,
        incomes: calc.input.incomes,
        savedCalculations: [calc],
      });
    }
    notify('success', 'PDF exported', calc.name);
  };

  const openRename = (calc: SavedCalculation) => {
    setRenaming(calc);
    setRenameVal(calc.name);
    setNotesVal(calc.notes ?? '');
  };

  return (
    <div className="space-y-6">
      {/* Header & Exports */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[var(--text-primary)]">
            Saved Calculations History
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            {savedCalculations.length} total calculation(s) stored in LocalStorage.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            icon={<FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />}
            onClick={handleExportExcel}
            disabled={savedCalculations.length === 0}
          >
            Export Excel
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={<FileText className="w-3.5 h-3.5 text-blue-400" />}
            onClick={handleExportCsv}
            disabled={savedCalculations.length === 0}
          >
            Export CSV
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={<FileDown className="w-3.5 h-3.5 text-amber-400" />}
            onClick={handleExportPdf}
          >
            Download PDF
          </Button>
          <Button
            variant="danger"
            size="sm"
            icon={<Trash2 className="w-3.5 h-3.5" />}
            onClick={() => setClearAllOpen(true)}
            disabled={savedCalculations.length === 0}
          >
            Clear History
          </Button>
        </div>
      </div>

      {/* Search & Filter */}
      <Card padding="p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              className="input-field !pl-9"
              placeholder="Search by name, category, currency, or notes..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search saved calculations"
            />
          </div>
          <div className="flex items-center gap-2">
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value as 'all' | CalculationType)}
              className="input-field !w-auto min-w-[160px] cursor-pointer"
              aria-label="Filter by calculation type"
            >
              <option value="all">All Types</option>
              <option value="hourly">Hourly Rate</option>
              <option value="project">Project Pricing</option>
              <option value="income-expense">Income & Expenses</option>
            </select>
            {(query || filterType !== 'all') && (
              <Button
                variant="ghost"
                size="sm"
                icon={<RotateCcw className="w-3.5 h-3.5" />}
                onClick={() => {
                  setQuery('');
                  setFilterType('all');
                }}
              >
                Clear
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Results List */}
      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={<History className="w-5 h-5" />}
            title={
              savedCalculations.length === 0
                ? 'No saved calculations yet'
                : 'No calculations match your search'
            }
            description={
              savedCalculations.length === 0
                ? 'Save scenarios from the Hourly Rate Calculator, Project Pricing Builder, or Income & Expenses ledger to review and export them anytime.'
                : 'Try adjusting your search keywords or changing the type filter.'
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {filtered.map((calc) => {
            const primaryLabel =
              calc.type === 'hourly'
                ? 'Recommended Rate'
                : calc.type === 'project'
                  ? 'Client Quotation'
                  : 'Annual Net Income';
            const primaryValue =
              calc.type === 'hourly'
                ? `${formatCurrency(calc.result.recommendedHourlyRate, calc.currency)}/hr`
                : calc.type === 'project'
                  ? formatCurrency(calc.result.totalClientQuotation, calc.currency)
                  : formatCurrency(calc.result.netIncomeAnnual, calc.currency);
            const secondary =
              calc.type === 'hourly'
                ? `Target: ${formatCurrency(calc.result.requiredGrossRevenue, calc.currency)}/yr · ${formatHours(calc.result.billableHoursPerYear, 0)}`
                : calc.type === 'project'
                  ? `${calc.input.projectCategory} · Net: ${formatCurrency(calc.result.estimatedFreelancerEarnings, calc.currency)}`
                  : `${calc.input.expenses.length} expenses · ${calc.input.incomes.length} income entries`;
            const badgeVariant =
              calc.type === 'hourly' ? 'blue' : calc.type === 'project' ? 'emerald' : 'amber';

            return (
              <Card key={calc.id} padding="p-4 sm:p-5" className="hover:border-[var(--border-strong)] transition-colors">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm font-bold text-[var(--text-primary)] truncate">
                        {calc.name}
                      </h3>
                      <Badge variant={badgeVariant}>
                        {calc.type === 'hourly'
                          ? 'Hourly Rate'
                          : calc.type === 'project'
                            ? 'Project Quote'
                            : 'Snapshot'}
                      </Badge>
                      <Badge variant="slate">{calc.currency}</Badge>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)]">{secondary}</p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      Updated {formatDateTimeDisplay(calc.updatedAt)}
                      {calc.notes ? ` · ${calc.notes}` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between md:justify-end gap-4">
                    <div className="md:text-right">
                      <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                        {primaryLabel}
                      </div>
                      <div className="text-lg font-extrabold font-mono-num text-[var(--accent)]">
                        {primaryValue}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setViewing(calc)}
                        title="View details"
                        aria-label={`View ${calc.name}`}
                        className="p-2 rounded-lg border border-[var(--border-subtle)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => loadCalculationForEdit(calc)}
                        title="Edit in calculator"
                        aria-label={`Edit ${calc.name} in calculator`}
                        className="p-2 rounded-lg border border-[var(--border-subtle)] hover:bg-[var(--bg-hover)] text-blue-400 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => duplicateCalculation(calc.id)}
                        title="Duplicate"
                        aria-label={`Duplicate ${calc.name}`}
                        className="p-2 rounded-lg border border-[var(--border-subtle)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleIndividualPdf(calc)}
                        title="Download PDF"
                        aria-label={`Download PDF for ${calc.name}`}
                        className="p-2 rounded-lg border border-[var(--border-subtle)] hover:bg-[var(--bg-hover)] text-amber-400 cursor-pointer"
                      >
                        <FileDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteId(calc.id)}
                        title="Delete"
                        aria-label={`Delete ${calc.name}`}
                        className="p-2 rounded-lg border border-[var(--border-subtle)] hover:bg-rose-500/10 text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Detail Viewer Modal */}
      <Modal
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={viewing?.name ?? 'Calculation Details'}
        subtitle={viewing ? `${viewing.type.toUpperCase()} · ${viewing.currency} · ${formatDateTimeDisplay(viewing.updatedAt)}` : undefined}
        maxWidth="max-w-lg"
      >
        {viewing && (
          <div className="space-y-4 text-sm">
            {viewing.type === 'hourly' && (
              <div className="space-y-2 text-xs">
                {[
                  ['Recommended Hourly Rate', `${formatCurrency(viewing.result.recommendedHourlyRate, viewing.currency)}/hr`],
                  ['Base Rate (excl. buffer)', `${formatCurrency(viewing.result.baseHourlyRate, viewing.currency)}/hr`],
                  ['Daily Rate', formatCurrency(viewing.result.dailyRate, viewing.currency)],
                  ['Weekly Rate', formatCurrency(viewing.result.weeklyRate, viewing.currency)],
                  ['Monthly Revenue Target', formatCurrency(viewing.result.monthlyRevenueTarget, viewing.currency)],
                  ['Annual Revenue Target', formatCurrency(viewing.result.requiredGrossRevenue, viewing.currency)],
                  ['Annual Expenses', formatCurrency(viewing.result.annualExpenses, viewing.currency)],
                  ['Estimated Annual Taxes', formatCurrency(viewing.result.estimatedAnnualTaxes, viewing.currency)],
                  ['Total Fees (Platform + Payment)', formatCurrency(viewing.result.totalFees, viewing.currency)],
                  ['Estimated Net Income', formatCurrency(viewing.result.estimatedNetIncome, viewing.currency)],
                  ['Billable Hours / Yr', formatHours(viewing.result.billableHoursPerYear)],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between py-1.5 border-b border-[var(--border-subtle)]">
                    <span className="text-[var(--text-muted)]">{k}</span>
                    <span className="font-mono-num font-semibold">{v}</span>
                  </div>
                ))}
              </div>
            )}
            {viewing.type === 'project' && (
              <div className="space-y-2 text-xs">
                {[
                  ['Project Category', viewing.input.projectCategory],
                  ['Estimated Hours', formatHours(viewing.input.estimatedHours)],
                  ['Complexity', `${viewing.input.complexity.toUpperCase()} (${viewing.input.complexityMultiplier}×)`],
                  ['Base Project Price', formatCurrency(viewing.result.baseProjectPrice, viewing.currency)],
                  ['Revision Charges', formatCurrency(viewing.result.revisionCharges, viewing.currency)],
                  ['Urgent Surcharge', formatCurrency(viewing.result.urgentDeliveryCharge, viewing.currency)],
                  ['Scope Buffer', formatCurrency(viewing.result.scopeCreepBuffer, viewing.currency)],
                  ['Additional Expenses', formatCurrency(viewing.result.additionalExpenses, viewing.currency)],
                  ['Total Client Quotation', formatCurrency(viewing.result.totalClientQuotation, viewing.currency)],
                  ['Platform & Payment Fees', formatCurrency(viewing.result.totalFees, viewing.currency)],
                  ['Net Freelancer Earnings', formatCurrency(viewing.result.estimatedFreelancerEarnings, viewing.currency)],
                  ['Effective Hourly Rate', `${formatCurrency(viewing.result.effectiveHourlyRate, viewing.currency)}/hr`],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between py-1.5 border-b border-[var(--border-subtle)]">
                    <span className="text-[var(--text-muted)]">{k}</span>
                    <span className="font-mono-num font-semibold">{v}</span>
                  </div>
                ))}
              </div>
            )}
            {viewing.type === 'income-expense' && (
              <div className="space-y-2 text-xs">
                {[
                  ['Total Recorded Income', formatCurrency(viewing.result.totalRecordedIncome, viewing.currency)],
                  ['Monthly Recurring Expenses', formatCurrency(viewing.result.monthlyRecurringExpenses, viewing.currency)],
                  ['Annual Expenses', formatCurrency(viewing.result.annualExpenses, viewing.currency)],
                  ['Tax Reserve %', formatPercentage(viewing.input.taxReservePct)],
                  ['Annual Tax Reserve', formatCurrency(viewing.result.taxReserveAnnual, viewing.currency)],
                  ['Estimated Annual Net Income', formatCurrency(viewing.result.netIncomeAnnual, viewing.currency)],
                  ['Annual Savings Target', formatCurrency(viewing.result.savingsTargetAnnual, viewing.currency)],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between py-1.5 border-b border-[var(--border-subtle)]">
                    <span className="text-[var(--text-muted)]">{k}</span>
                    <span className="font-mono-num font-semibold">{v}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <Button variant="secondary" size="sm" onClick={() => openRename(viewing)}>
                Rename / Notes
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  const target = viewing;
                  setViewing(null);
                  loadCalculationForEdit(target);
                }}
              >
                Open in Calculator
              </Button>
              <Button variant="primary" size="sm" onClick={() => handleIndividualPdf(viewing)}>
                Download PDF
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Rename Modal */}
      <Modal
        open={Boolean(renaming)}
        onClose={() => setRenaming(null)}
        title="Rename Calculation"
        maxWidth="max-w-md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (renaming) {
              renameCalculation(renaming.id, renameVal, notesVal);
              setRenaming(null);
            }
          }}
          className="space-y-4"
        >
          <FormField label="Name" htmlFor="rename-calc">
            <input
              id="rename-calc"
              className="input-field"
              value={renameVal}
              onChange={(e) => setRenameVal(e.target.value)}
              required
              autoFocus
            />
          </FormField>
          <FormField label="Notes" htmlFor="rename-notes">
            <textarea
              id="rename-notes"
              className="input-field min-h-[70px]"
              value={notesVal}
              onChange={(e) => setNotesVal(e.target.value)}
            />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setRenaming(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteId)}
        title="Delete Saved Calculation?"
        description="This calculation will be permanently removed from your browser history."
        confirmLabel="Delete"
        onConfirm={() => {
          if (deleteId) deleteCalculation(deleteId);
          setDeleteId(null);
        }}
        onCancel={() => setDeleteId(null)}
      />

      <ConfirmModal
        open={clearAllOpen}
        title="Clear All Calculation History?"
        description={`This will permanently delete all ${savedCalculations.length} saved calculation(s). Consider exporting to Excel or CSV first.`}
        confirmLabel="Clear All History"
        onConfirm={() => {
          clearSavedCalculations();
          setClearAllOpen(false);
        }}
        onCancel={() => setClearAllOpen(false)}
      />
    </div>
  );
};
