import React from 'react';
import {
  Clock,
  DollarSign,
  TrendingUp,
  Wallet,
  Briefcase,
  ArrowRight,
  BarChart3,
  FileDown,
  History,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { buildFinancialAnalytics } from '../calculators/financialAnalytics';
import { formatCurrency } from '../utils/currency';
import { formatDateDisplay, formatHours, formatPercentage } from '../utils/formatting';
import { exportFinancialSummaryPdf } from '../services/exportService';
import { Badge, Button, Card, EmptyState, StatCard } from '../components/ui/Primitives';

const PIE_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#06b6d4', '#f43f5e'];

export const DashboardPage: React.FC = () => {
  const {
    settings,
    hourlyInput,
    hourlyResult,
    expenses,
    incomes,
    incomeExpenseSummary,
    savedCalculations,
    setActivePage,
    notify,
  } = useApp();

  const currency = settings.preferredCurrency;
  const analytics = React.useMemo(
    () =>
      buildFinancialAnalytics({
        hourlyResult,
        incomeExpenseSummary,
        expenses,
        incomes,
        savedCalculations,
      }),
    [hourlyResult, incomeExpenseSummary, expenses, incomes, savedCalculations]
  );

  const handleSaveReport = () => {
    try {
      exportFinancialSummaryPdf({
        currency,
        settings,
        hourlyResult,
        incomeExpenseSummary,
        expenses,
        incomes,
        savedCalculations,
      });
      notify('success', 'Financial report saved', 'PDF summary downloaded successfully.');
    } catch (err) {
      notify('error', 'Export failed', err instanceof Error ? err.message : undefined);
    }
  };

  const recentCalcs = savedCalculations.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Executive Banner */}
      <div className="surface-card rounded-2xl p-6 sm:p-7 bg-gradient-to-br from-[#0d1c38] via-[#0f1f3d] to-[#132952] border border-blue-900/50 text-white relative overflow-hidden">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-200 text-[11px] font-semibold uppercase tracking-wider">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              Live Financial Model · {currency}
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Your target rate is{' '}
              <span className="text-blue-300 font-mono-num">
                {hourlyResult.isValid
                  ? `${formatCurrency(hourlyResult.recommendedHourlyRate, currency)}/hr`
                  : 'Incomplete'}
              </span>
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              {hourlyResult.isValid
                ? `To earn ${formatCurrency(hourlyResult.desiredAnnualIncome, currency)}/year net after ${formatPercentage(hourlyInput.taxReservePct)} taxes, ${formatPercentage(hourlyInput.platformCommissionPct + hourlyInput.paymentProcessingPct)} fees, and ${formatCurrency(hourlyResult.annualExpenses, currency)} expenses across ${formatHours(hourlyResult.billableHoursPerYear, 0)} billable hours.`
                : 'Open the Hourly Rate Calculator to resolve input errors and compute your recommended rate.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Button
              variant="primary"
              size="md"
              icon={<Clock className="w-4 h-4" />}
              onClick={() => setActivePage('hourly')}
            >
              Adjust Rate Model
            </Button>
            <Button
              variant="secondary"
              size="md"
              className="!bg-white/10 !text-white !border-white/20 hover:!bg-white/20"
              icon={<Briefcase className="w-4 h-4" />}
              onClick={() => setActivePage('project')}
            >
              New Project Quote
            </Button>
            <Button
              variant="secondary"
              size="md"
              className="!bg-white/10 !text-white !border-white/20 hover:!bg-white/20"
              icon={<FileDown className="w-4 h-4" />}
              onClick={handleSaveReport}
            >
              Save PDF Report
            </Button>
          </div>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Recommended Hourly Rate"
          value={
            hourlyResult.isValid
              ? formatCurrency(hourlyResult.recommendedHourlyRate, currency)
              : '—'
          }
          sublabel={
            hourlyResult.isValid
              ? `Daily: ${formatCurrency(hourlyResult.dailyRate, currency)}`
              : 'Invalid inputs'
          }
          badge={hourlyInput.additionalBufferPct > 0 ? `+${hourlyInput.additionalBufferPct}% buffer` : undefined}
          accent="blue"
          icon={<DollarSign className="w-5 h-5" />}
        />
        <StatCard
          label="Monthly Revenue Target"
          value={
            hourlyResult.isValid
              ? formatCurrency(hourlyResult.monthlyRevenueTarget, currency)
              : '—'
          }
          sublabel={
            hourlyResult.isValid
              ? `Annual: ${formatCurrency(hourlyResult.requiredGrossRevenue, currency)}`
              : 'Configure hourly model'
          }
          accent="emerald"
          icon={<TrendingUp className="w-5 h-5" />}
        />
        <StatCard
          label="Monthly Expenses"
          value={formatCurrency(
            expenses.length > 0
              ? incomeExpenseSummary.monthlyRecurringExpenses
              : hourlyInput.monthlyBusinessExpenses,
            currency
          )}
          sublabel={
            expenses.length > 0
              ? `${expenses.length} tracked ledger item(s)`
              : 'From hourly calculator input'
          }
          accent="rose"
          icon={<Wallet className="w-5 h-5" />}
        />
        <StatCard
          label="Billable Hours / Year"
          value={
            hourlyResult.isValid ? formatHours(hourlyResult.billableHoursPerYear, 0) : '—'
          }
          sublabel={
            hourlyResult.isValid
              ? `${formatHours(hourlyResult.nonBillableHoursPerYear, 0)} non-billable`
              : undefined
          }
          badge={`${hourlyInput.billableUtilizationPct}% util`}
          accent="amber"
          icon={<Clock className="w-5 h-5" />}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Income vs Expenses */}
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                {analytics.hasIncomeOrExpenseData
                  ? 'Recorded Income vs Expenses'
                  : 'Target Revenue vs Expenses (Model)'}
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                {analytics.hasIncomeOrExpenseData
                  ? 'Calculated from your Income & Expenses ledger.'
                  : 'Add ledger entries to track actual cashflow alongside your rate target.'}
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setActivePage('analytics')}
              icon={<BarChart3 className="w-3.5 h-3.5" />}
            >
              Analytics
            </Button>
          </div>

          {analytics.incomeVsExpenseChart.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.incomeVsExpenseChart} barGap={6}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: 'var(--chart-axis)', fontSize: 12 }} />
                  <YAxis
                    tick={{ fill: 'var(--chart-axis)', fontSize: 11 }}
                    tickFormatter={(v) => formatCurrency(v, currency, { compact: true })}
                  />
                  <Tooltip
                    formatter={(val: number) => formatCurrency(val, currency)}
                    contentStyle={{
                      backgroundColor: '#0b1426',
                      border: '1px solid #1e2f50',
                      borderRadius: '12px',
                      color: '#f8fafc',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="income" name="Gross Income / Target" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="expenses" name="Expenses" fill="#f43f5e" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="net" name="Estimated Net" fill="#10b981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              icon={<AlertCircle className="w-5 h-5" />}
              title="No Financial Model Data"
              description="Complete the Hourly Rate Calculator or record your income and expenses to visualize cashflow."
              action={
                <Button size="sm" onClick={() => setActivePage('income-expenses')}>
                  Add Expenses & Income
                </Button>
              }
            />
          )}
        </Card>

        {/* Annual Revenue Allocation Pie */}
        <Card>
          <h3 className="text-sm font-bold text-[var(--text-primary)] mb-1">
            Annual Revenue Allocation
          </h3>
          <p className="text-xs text-[var(--text-muted)] mb-4">
            Where every billed {currency} goes
          </p>
          {hourlyResult.isValid ? (
            <>
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={[
                        { name: 'Net Take-Home', value: Math.max(0, hourlyResult.estimatedNetIncome) },
                        { name: 'Tax Reserve', value: Math.max(0, hourlyResult.estimatedAnnualTaxes) },
                        { name: 'Expenses', value: Math.max(0, hourlyResult.annualExpenses) },
                        { name: 'Platform & Pay Fees', value: Math.max(0, hourlyResult.totalFees) },
                      ].filter((d) => d.value > 0)}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={76}
                      paddingAngle={2}
                    >
                      {[0, 1, 2, 3].map((i) => (
                        <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val: number) => formatCurrency(val, currency)}
                      contentStyle={{
                        backgroundColor: '#0b1426',
                        border: '1px solid #1e2f50',
                        borderRadius: '12px',
                        color: '#f8fafc',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2 mt-2 text-xs">
                {[
                  { label: 'Net Take-Home', value: hourlyResult.estimatedNetIncome, color: '#3b82f6' },
                  { label: 'Tax Reserve', value: hourlyResult.estimatedAnnualTaxes, color: '#10b981' },
                  { label: 'Business Expenses', value: hourlyResult.annualExpenses, color: '#f59e0b' },
                  { label: 'Platform & Payment Fees', value: hourlyResult.totalFees, color: '#8b5cf6' },
                ].map((row) => (
                  <div key={row.label} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-[var(--text-secondary)]">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: row.color }}
                      />
                      {row.label}
                    </span>
                    <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                      {formatCurrency(row.value, currency)}
                    </span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <EmptyState
              icon={<Clock className="w-5 h-5" />}
              title="Allocation unavailable"
              description="Fix invalid inputs in Hourly Rate Calculator to display breakdown."
            />
          )}
        </Card>
      </div>

      {/* Bottom Row: Recent History & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Recent Saved Calculations
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Stored locally in your browser
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setActivePage('saved')}
              icon={<ArrowRight className="w-3.5 h-3.5" />}
            >
              View All
            </Button>
          </div>
          {recentCalcs.length > 0 ? (
            <div className="divide-y divide-[var(--border-subtle)]">
              {recentCalcs.map((calc) => {
                const value =
                  calc.type === 'hourly'
                    ? `${formatCurrency(calc.result.recommendedHourlyRate, calc.currency)}/hr`
                    : calc.type === 'project'
                      ? formatCurrency(calc.result.totalClientQuotation, calc.currency)
                      : formatCurrency(calc.result.netIncomeAnnual, calc.currency);
                const badgeVariant =
                  calc.type === 'hourly' ? 'blue' : calc.type === 'project' ? 'emerald' : 'amber';
                return (
                  <div
                    key={calc.id}
                    className="py-3 flex items-center justify-between gap-4 hover:bg-[var(--bg-hover)] px-2 -mx-2 rounded-xl transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-[var(--text-primary)] truncate">
                          {calc.name}
                        </span>
                        <Badge variant={badgeVariant}>
                          {calc.type === 'hourly'
                            ? 'Hourly'
                            : calc.type === 'project'
                              ? 'Project Quote'
                              : 'Snapshot'}
                        </Badge>
                      </div>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">
                        Updated {formatDateDisplay(calc.updatedAt)} · {calc.currency}
                      </p>
                    </div>
                    <div className="text-sm font-bold font-mono-num text-[var(--text-primary)] shrink-0">
                      {value}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState
              icon={<History className="w-5 h-5" />}
              title="No saved calculations yet"
              description="Save an hourly rate scenario or client project quotation to compare options and build your financial history."
              action={
                <Button size="sm" onClick={() => setActivePage('hourly')}>
                  Create First Calculation
                </Button>
              }
            />
          )}
        </Card>

        <Card>
          <h3 className="text-sm font-bold text-[var(--text-primary)] mb-1">
            Quick Actions
          </h3>
          <p className="text-xs text-[var(--text-muted)] mb-4">
            Jump directly into core workflows
          </p>
          <div className="space-y-2.5">
            {[
              {
                title: 'Hourly Rate Calculator',
                desc: 'Model desired income, taxes & fees',
                icon: <Clock className="w-4 h-4 text-blue-400" />,
                page: 'hourly' as const,
              },
              {
                title: 'Project Quotation Builder',
                desc: 'Complexity, revisions & urgency',
                icon: <Briefcase className="w-4 h-4 text-emerald-400" />,
                page: 'project' as const,
              },
              {
                title: 'Income & Expense Tracker',
                desc: 'Track monthly costs & tax reserve',
                icon: <Wallet className="w-4 h-4 text-amber-400" />,
                page: 'income-expenses' as const,
              },
              {
                title: 'Financial Analytics',
                desc: 'Charts built from your real data',
                icon: <BarChart3 className="w-4 h-4 text-purple-400" />,
                page: 'analytics' as const,
              },
            ].map((item) => (
              <button
                key={item.page}
                type="button"
                onClick={() => setActivePage(item.page)}
                className="w-full flex items-center gap-3 p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] hover:border-[var(--accent)] hover:bg-[var(--bg-hover)] transition-all text-left cursor-pointer"
              >
                <div className="w-9 h-9 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0">
                  {item.icon}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-[var(--text-primary)]">
                    {item.title}
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)] truncate">
                    {item.desc}
                  </div>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
              </button>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};
