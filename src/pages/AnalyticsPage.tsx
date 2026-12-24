import React from 'react';
import {
  DollarSign,
  TrendingUp,
  Wallet,
  Clock,
  BarChart3,
  Briefcase,
  PieChart as PieChartIcon,
  Activity,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { buildFinancialAnalytics } from '../calculators/financialAnalytics';
import { formatCurrency } from '../utils/currency';
import { formatHours } from '../utils/formatting';
import { Button, Card, EmptyState, StatCard } from '../components/ui/Primitives';

const PALETTE = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#06b6d4', '#f43f5e', '#6366f1', '#14b8a6'];

const tooltipStyle = {
  backgroundColor: '#0b1426',
  border: '1px solid #1e2f50',
  borderRadius: '12px',
  color: '#f8fafc',
  fontSize: '12px',
};

export const AnalyticsPage: React.FC = () => {
  const {
    settings,
    hourlyInput,
    hourlyResult,
    expenses,
    incomes,
    incomeExpenseSummary,
    savedCalculations,
    setActivePage,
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

  return (
    <div className="space-y-6">
      {/* Top 8 Required Analytics Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Recommended Hourly Rate"
          value={
            hourlyResult.isValid
              ? formatCurrency(hourlyResult.recommendedHourlyRate, currency)
              : '—'
          }
          sublabel="From live rate model"
          accent="blue"
          icon={<DollarSign className="w-5 h-5" />}
        />
        <StatCard
          label="Target Monthly Income"
          value={formatCurrency(hourlyInput.desiredMonthlyIncome, currency)}
          sublabel="Desired take-home pay"
          accent="emerald"
          icon={<TrendingUp className="w-5 h-5" />}
        />
        <StatCard
          label="Annual Revenue Projection"
          value={
            hourlyResult.isValid
              ? formatCurrency(hourlyResult.requiredGrossRevenue, currency)
              : '—'
          }
          sublabel="Gross client billing needed"
          accent="blue"
          icon={<Activity className="w-5 h-5" />}
        />
        <StatCard
          label="Monthly Expenses"
          value={formatCurrency(
            expenses.length > 0
              ? incomeExpenseSummary.monthlyRecurringExpenses
              : hourlyInput.monthlyBusinessExpenses,
            currency
          )}
          sublabel={expenses.length > 0 ? 'From tracked ledger' : 'From hourly model'}
          accent="rose"
          icon={<Wallet className="w-5 h-5" />}
        />
        <StatCard
          label="Estimated Net Income"
          value={formatCurrency(
            analytics.hasIncomeOrExpenseData
              ? incomeExpenseSummary.netIncomeAnnual
              : hourlyResult.estimatedNetIncome,
            currency
          )}
          sublabel={
            analytics.hasIncomeOrExpenseData ? 'Annualized from ledger' : 'Projected annual target'
          }
          accent="emerald"
          icon={<TrendingUp className="w-5 h-5" />}
        />
        <StatCard
          label="Billable Hours / Year"
          value={
            hourlyResult.isValid ? formatHours(hourlyResult.billableHoursPerYear, 0) : '—'
          }
          sublabel={`${hourlyInput.billableUtilizationPct}% utilization`}
          accent="blue"
          icon={<Clock className="w-5 h-5" />}
        />
        <StatCard
          label="Non-Billable Hours / Year"
          value={
            hourlyResult.isValid ? formatHours(hourlyResult.nonBillableHoursPerYear, 0) : '—'
          }
          sublabel="Admin, proposals & sales"
          accent="amber"
          icon={<Clock className="w-5 h-5" />}
        />
        <StatCard
          label="Saved Project Earnings"
          value={formatCurrency(analytics.totalProjectNetEarnings, currency)}
          sublabel={
            analytics.hasProjectData
              ? `Avg quote: ${formatCurrency(analytics.averageProjectQuote, currency)}`
              : 'No saved project quotes yet'
          }
          accent="emerald"
          icon={<Briefcase className="w-5 h-5" />}
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. Income vs Expenses */}
        <Card>
          <h3 className="text-sm font-bold text-[var(--text-primary)]">
            Income vs Expenses
          </h3>
          <p className="text-xs text-[var(--text-muted)] mb-4">
            {analytics.hasIncomeOrExpenseData
              ? 'Actual recorded monthly average & annual estimate'
              : 'Derived from your Hourly Rate target model'}
          </p>
          {analytics.incomeVsExpenseChart.length > 0 ? (
            <div className="h-72 w-full">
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
                    contentStyle={tooltipStyle}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="income" name="Income / Revenue" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="expenses" name="Expenses" fill="#f43f5e" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="net" name="Net Income" fill="#10b981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              icon={<BarChart3 className="w-5 h-5" />}
              title="No cashflow data available"
              description="Enter your hourly rate goals or add income & expense entries to compare income against expenses."
              action={
                <Button size="sm" onClick={() => setActivePage('income-expenses')}>
                  Go to Income & Expenses
                </Button>
              }
            />
          )}
        </Card>

        {/* 2. Monthly Revenue Trends */}
        <Card>
          <h3 className="text-sm font-bold text-[var(--text-primary)]">
            Monthly Revenue Trends (6 Months)
          </h3>
          <p className="text-xs text-[var(--text-muted)] mb-4">
            Built strictly from dated entries in your Income & Expenses ledger
          </p>
          {analytics.monthlyRevenueTrend.length > 0 ? (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={analytics.monthlyRevenueTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                  <XAxis dataKey="month" tick={{ fill: 'var(--chart-axis)', fontSize: 12 }} />
                  <YAxis
                    tick={{ fill: 'var(--chart-axis)', fontSize: 11 }}
                    tickFormatter={(v) => formatCurrency(v, currency, { compact: true })}
                  />
                  <Tooltip
                    formatter={(val: number) => formatCurrency(val, currency)}
                    contentStyle={tooltipStyle}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Line
                    type="monotone"
                    dataKey="income"
                    name="Income"
                    stroke="#3b82f6"
                    strokeWidth={2.5}
                    dot={{ r: 4 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="expenses"
                    name="Expenses"
                    stroke="#f43f5e"
                    strokeWidth={2.5}
                    dot={{ r: 4 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="net"
                    name="Net Cashflow"
                    stroke="#10b981"
                    strokeWidth={2.5}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              icon={<Activity className="w-5 h-5" />}
              title="No monthly trend data yet"
              description="Record dated income payments or recurring expenses in Income & Expenses to plot your real 6-month revenue trend."
              action={
                <Button size="sm" onClick={() => setActivePage('income-expenses')}>
                  Add Ledger Entries
                </Button>
              }
            />
          )}
        </Card>

        {/* 3. Expense Distribution */}
        <Card>
          <h3 className="text-sm font-bold text-[var(--text-primary)]">
            Expense Distribution
          </h3>
          <p className="text-xs text-[var(--text-muted)] mb-4">
            Annualized share across tracked expense categories
          </p>
          {analytics.expenseDistribution.length > 0 ? (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={analytics.expenseDistribution}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={95}
                    paddingAngle={2}
                  >
                    {analytics.expenseDistribution.map((entry, idx) => (
                      <Cell key={entry.name} fill={PALETTE[idx % PALETTE.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val: number) => formatCurrency(val, currency)}
                    contentStyle={tooltipStyle}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              icon={<PieChartIcon className="w-5 h-5" />}
              title="No expenses categorized yet"
              description="Add business expenses (software, internet, office, marketing, etc.) to inspect how your annual overhead is distributed."
              action={
                <Button size="sm" onClick={() => setActivePage('income-expenses')}>
                  Add Expenses
                </Button>
              }
            />
          )}
        </Card>

        {/* 4. Project Earnings Comparison */}
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Project Earnings Comparison
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Total client quote vs net earnings across saved project quotes
              </p>
            </div>
            {analytics.hasProjectData && (
              <div className="text-right text-[11px] text-[var(--text-muted)] font-mono-num">
                Median: {formatCurrency(analytics.medianProjectQuote, currency)}
              </div>
            )}
          </div>
          {analytics.projectComparison.length > 0 ? (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.projectComparison} barGap={4}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: 'var(--chart-axis)', fontSize: 11 }} />
                  <YAxis
                    tick={{ fill: 'var(--chart-axis)', fontSize: 11 }}
                    tickFormatter={(v) => formatCurrency(v, currency, { compact: true })}
                  />
                  <Tooltip
                    formatter={(val: number) => formatCurrency(val, currency)}
                    contentStyle={tooltipStyle}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="quotation" name="Client Quote" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="earnings" name="Net Earnings" fill="#10b981" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="fees" name="Fees" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              icon={<Briefcase className="w-5 h-5" />}
              title="No saved project quotes yet"
              description="Save quotes in the Project Pricing Calculator to compare quotations, platform fees, and net earnings side by side."
              action={
                <Button size="sm" onClick={() => setActivePage('project')}>
                  Price a Project
                </Button>
              }
            />
          )}
        </Card>
      </div>
    </div>
  );
};
