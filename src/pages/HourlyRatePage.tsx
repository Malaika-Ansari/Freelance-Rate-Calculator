import React, { useState } from 'react';
import {
  Calculator,
  RotateCcw,
  Save,
  Copy,
  Download,
  Briefcase,
  AlertTriangle,
  Info,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  annualToMonthly,
  monthlyToAnnual,
} from '../calculators/hourlyRateCalculator';
import { hourlyRateSchema } from '../utils/validation';
import { formatCurrency, getCurrencyInfo } from '../utils/currency';
import { formatHours, formatPercentage } from '../utils/formatting';
import {
  copyTextToClipboard,
  exportHourlyRatePdf,
} from '../services/exportService';
import {
  Badge,
  Button,
  Card,
  FormField,
  SaveDialog,
} from '../components/ui/Primitives';

export const HourlyRatePage: React.FC = () => {
  const {
    settings,
    hourlyInput,
    setHourlyInput,
    hourlyResult,
    resetHourlyCalculator,
    saveHourlyCalculation,
    useRecommendedRateInProject,
    setActivePage,
    editingCalcType,
    setEditingCalcId,
    notify,
  } = useApp();

  const [saveOpen, setSaveOpen] = useState(false);
  const [pulseResult, setPulseResult] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const currency = settings.preferredCurrency;
  const currencySymbol = getCurrencyInfo(currency).symbol;

  const updateNumberField = (field: keyof typeof hourlyInput, raw: string) => {
    const val = raw === '' ? 0 : Number(raw);
    setHourlyInput((prev) => {
      const next = { ...prev, [field]: Number.isFinite(val) ? val : 0 };
      if (field === 'desiredMonthlyIncome') {
        next.desiredAnnualIncome = monthlyToAnnual(next.desiredMonthlyIncome);
      } else if (field === 'desiredAnnualIncome') {
        next.desiredMonthlyIncome = annualToMonthly(next.desiredAnnualIncome);
      }
      return next;
    });
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const copy = { ...prev };
        delete copy[field];
        return copy;
      });
    }
  };

  const handleCalculateClick = () => {
    const parsed = hourlyRateSchema.safeParse(hourlyInput);
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'general');
        if (!errs[key]) errs[key] = issue.message;
      }
      setFieldErrors(errs);
      notify('error', 'Validation failed', parsed.error.issues[0]?.message);
      return;
    }
    setFieldErrors({});
    setPulseResult(true);
    setTimeout(() => setPulseResult(false), 650);
    notify(
      'success',
      'Hourly rate calculated',
      `Recommended: ${formatCurrency(hourlyResult.recommendedHourlyRate, currency)}/hr`
    );
  };

  const handleCopyRate = async () => {
    if (!hourlyResult.isValid) {
      notify('error', 'Cannot copy rate', 'Fix invalid inputs first.');
      return;
    }
    const text = `Recommended Hourly Rate: ${formatCurrency(hourlyResult.recommendedHourlyRate, currency)}/hr (Daily: ${formatCurrency(hourlyResult.dailyRate, currency)}, Weekly: ${formatCurrency(hourlyResult.weeklyRate, currency)}, Monthly Target: ${formatCurrency(hourlyResult.monthlyRevenueTarget, currency)})`;
    const ok = await copyTextToClipboard(text);
    if (ok) notify('success', 'Rate copied to clipboard', formatCurrency(hourlyResult.recommendedHourlyRate, currency) + '/hr');
    else notify('error', 'Copy failed', 'Clipboard permission unavailable.');
  };

  const handleExportPdf = () => {
    if (!hourlyResult.isValid) {
      notify('error', 'Cannot export PDF', 'Please resolve calculation errors first.');
      return;
    }
    try {
      exportHourlyRatePdf(hourlyInput, hourlyResult, currency, settings);
      notify('success', 'PDF report downloaded');
    } catch (err) {
      notify('error', 'PDF export failed', err instanceof Error ? err.message : undefined);
    }
  };

  const handleApplyToProject = () => {
    if (!hourlyResult.isValid) {
      notify('error', 'Invalid hourly rate', 'Fix hourly rate calculator errors first.');
      return;
    }
    useRecommendedRateInProject();
    setActivePage('project');
  };

  return (
    <div className="space-y-6">
      {/* Editing Banner */}
      {editingCalcType === 'hourly' && (
        <div className="surface-card rounded-xl px-4 py-3 border border-amber-500/40 bg-amber-500/10 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs sm:text-sm text-amber-300 font-medium">
            Editing a saved calculation. Clicking &ldquo;Save Calculation&rdquo; will update it.
          </div>
          <Button variant="ghost" size="sm" onClick={() => setEditingCalcId(null)}>
            Exit Edit Mode
          </Button>
        </div>
      )}

      {/* Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[var(--text-primary)]">
            Income-Based Rate Model
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            All inputs calculate in real time using 28-digit Decimal.js precision.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            icon={<RotateCcw className="w-3.5 h-3.5" />}
            onClick={() => {
              setFieldErrors({});
              resetHourlyCalculator();
            }}
          >
            Reset Calculator
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={<Save className="w-3.5 h-3.5" />}
            onClick={() => setSaveOpen(true)}
            disabled={!hourlyResult.isValid}
          >
            Save Calculation
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon={<Calculator className="w-3.5 h-3.5" />}
            onClick={handleCalculateClick}
          >
            Calculate Rate
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Input Controls */}
        <div className="xl:col-span-7 space-y-5">
          {/* Income & Expenses */}
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                1. Income Goals & Expenses ({currency})
              </h3>
              <Badge variant="blue">Monthly ↔ Annual Synced</Badge>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                label={`Desired Monthly Net Income (${currencySymbol})`}
                htmlFor="desiredMonthlyIncome"
                tooltip="Your target personal take-home pay every month AFTER business expenses, taxes, and platform fees."
                error={fieldErrors.desiredMonthlyIncome}
              >
                <input
                  id="desiredMonthlyIncome"
                  type="number"
                  min="0"
                  step="any"
                  className="input-field font-mono-num"
                  value={hourlyInput.desiredMonthlyIncome}
                  onChange={(e) => updateNumberField('desiredMonthlyIncome', e.target.value)}
                />
              </FormField>

              <FormField
                label={`Desired Annual Net Income (${currencySymbol})`}
                htmlFor="desiredAnnualIncome"
                tooltip="Automatically equals Desired Monthly Net Income × 12. Editing either updates the other."
                error={fieldErrors.desiredAnnualIncome}
              >
                <input
                  id="desiredAnnualIncome"
                  type="number"
                  min="0"
                  step="any"
                  className="input-field font-mono-num"
                  value={hourlyInput.desiredAnnualIncome}
                  onChange={(e) => updateNumberField('desiredAnnualIncome', e.target.value)}
                />
              </FormField>

              <FormField
                label={`Monthly Business Expenses (${currencySymbol})`}
                htmlFor="monthlyBusinessExpenses"
                tooltip="Recurring overhead like software subscriptions, internet, electricity, equipment amortization, and marketing."
                error={fieldErrors.monthlyBusinessExpenses}
                hint={`Annual overhead: ${formatCurrency(hourlyInput.monthlyBusinessExpenses * 12, currency)}`}
              >
                <input
                  id="monthlyBusinessExpenses"
                  type="number"
                  min="0"
                  step="any"
                  className="input-field font-mono-num"
                  value={hourlyInput.monthlyBusinessExpenses}
                  onChange={(e) => updateNumberField('monthlyBusinessExpenses', e.target.value)}
                />
              </FormField>
            </div>
          </Card>

          {/* Working Schedule & Utilization */}
          <Card>
            <h3 className="text-sm font-bold text-[var(--text-primary)] mb-4">
              2. Working Capacity & Billable Utilization
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                label="Working Days per Week"
                htmlFor="workingDaysPerWeek"
                tooltip="Typical days worked each week (usually 5). Range: 0.5–7."
                error={fieldErrors.workingDaysPerWeek}
              >
                <input
                  id="workingDaysPerWeek"
                  type="number"
                  min="0.5"
                  max="7"
                  step="0.5"
                  className="input-field font-mono-num"
                  value={hourlyInput.workingDaysPerWeek}
                  onChange={(e) => updateNumberField('workingDaysPerWeek', e.target.value)}
                />
              </FormField>

              <FormField
                label="Working Hours per Day"
                htmlFor="workingHoursPerDay"
                tooltip="Total hours worked per day including client delivery and internal admin."
                error={fieldErrors.workingHoursPerDay}
              >
                <input
                  id="workingHoursPerDay"
                  type="number"
                  min="0.5"
                  max="24"
                  step="0.5"
                  className="input-field font-mono-num"
                  value={hourlyInput.workingHoursPerDay}
                  onChange={(e) => updateNumberField('workingHoursPerDay', e.target.value)}
                />
              </FormField>

              <FormField
                label="Working Weeks per Year"
                htmlFor="workingWeeksPerYear"
                tooltip="52 weeks minus vacation, sick days, and public holidays (46–48 weeks is realistic)."
                error={fieldErrors.workingWeeksPerYear}
              >
                <input
                  id="workingWeeksPerYear"
                  type="number"
                  min="1"
                  max="52"
                  step="1"
                  className="input-field font-mono-num"
                  value={hourlyInput.workingWeeksPerYear}
                  onChange={(e) => updateNumberField('workingWeeksPerYear', e.target.value)}
                />
              </FormField>

              <FormField
                label="Billable Utilization (%)"
                htmlFor="billableUtilizationPct"
                tooltip="Share of your working hours directly billed to clients. The rest covers sales, proposals, invoicing, and learning. Most freelancers average 60%–75%."
                error={fieldErrors.billableUtilizationPct}
              >
                <div className="space-y-1.5">
                  <input
                    id="billableUtilizationPct"
                    type="number"
                    min="1"
                    max="100"
                    step="1"
                    className="input-field font-mono-num"
                    value={hourlyInput.billableUtilizationPct}
                    onChange={(e) => updateNumberField('billableUtilizationPct', e.target.value)}
                  />
                  <input
                    type="range"
                    min="10"
                    max="100"
                    step="1"
                    value={Math.min(100, Math.max(10, hourlyInput.billableUtilizationPct || 10))}
                    onChange={(e) => updateNumberField('billableUtilizationPct', e.target.value)}
                    className="w-full accent-blue-500 cursor-pointer"
                    aria-label="Billable utilization slider"
                  />
                </div>
              </FormField>
            </div>
          </Card>

          {/* Taxes, Fees & Buffer */}
          <Card>
            <h3 className="text-sm font-bold text-[var(--text-primary)] mb-4">
              3. Taxes, Platform Fees & Profit Buffer
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                label="Tax Reserve (%)"
                htmlFor="taxReservePct"
                tooltip="Percentage of taxable profit reserved for income tax, self-employment tax, or social contributions. Must be less than 100%."
                error={fieldErrors.taxReservePct}
              >
                <input
                  id="taxReservePct"
                  type="number"
                  min="0"
                  max="99.9"
                  step="0.5"
                  className="input-field font-mono-num"
                  value={hourlyInput.taxReservePct}
                  onChange={(e) => updateNumberField('taxReservePct', e.target.value)}
                />
              </FormField>

              <FormField
                label="Platform Commission (%)"
                htmlFor="platformCommissionPct"
                tooltip="Marketplace fees such as Upwork (10%), Fiverr (20%), or agency cuts. Set to 0% for direct clients."
                error={fieldErrors.platformCommissionPct}
              >
                <input
                  id="platformCommissionPct"
                  type="number"
                  min="0"
                  max="99.9"
                  step="0.1"
                  className="input-field font-mono-num"
                  value={hourlyInput.platformCommissionPct}
                  onChange={(e) => updateNumberField('platformCommissionPct', e.target.value)}
                />
              </FormField>

              <FormField
                label="Payment Processing Fee (%)"
                htmlFor="paymentProcessingPct"
                tooltip="Stripe, PayPal, Payoneer, or bank wire FX charges (typically 1.5%–4%)."
                error={fieldErrors.paymentProcessingPct}
              >
                <input
                  id="paymentProcessingPct"
                  type="number"
                  min="0"
                  max="99.9"
                  step="0.1"
                  className="input-field font-mono-num"
                  value={hourlyInput.paymentProcessingPct}
                  onChange={(e) => updateNumberField('paymentProcessingPct', e.target.value)}
                />
              </FormField>

              <FormField
                label="Additional Financial Buffer (%)"
                htmlFor="additionalBufferPct"
                tooltip="Safety cushion applied on top of base required revenue for slow months, bad debt, inflation, or profit margin. Displayed separately so you see its exact effect."
                error={fieldErrors.additionalBufferPct}
              >
                <input
                  id="additionalBufferPct"
                  type="number"
                  min="0"
                  max="200"
                  step="1"
                  className="input-field font-mono-num"
                  value={hourlyInput.additionalBufferPct}
                  onChange={(e) => updateNumberField('additionalBufferPct', e.target.value)}
                />
              </FormField>
            </div>
          </Card>

          {/* Assumptions & Formula Explanation */}
          <Card className="border-blue-500/20">
            <div className="flex items-start gap-2.5">
              <Info className="w-4.5 h-4.5 text-blue-400 shrink-0 mt-0.5" />
              <div className="space-y-2 text-xs text-[var(--text-secondary)] leading-relaxed">
                <h4 className="font-bold text-[var(--text-primary)]">
                  Formula & Assumptions Explained
                </h4>
                <p>
                  <code className="font-mono-num text-[11px] bg-[var(--bg-surface-elevated)] px-1.5 py-0.5 rounded">
                    Billable Hours = Weeks × Days × Hours × Utilization
                  </code>
                </p>
                <p>
                  <code className="font-mono-num text-[11px] bg-[var(--bg-surface-elevated)] px-1.5 py-0.5 rounded">
                    Base Gross Revenue = (Annual Expenses + Desired Net / (1 - Tax)) / (1 - Platform Fee - Payment Fee)
                  </code>
                </p>
                <p>
                  The <strong>Additional Financial Buffer</strong> is applied separately on top of Base Gross Revenue so you can see both your break-even target rate and your buffered rate. Taxes are assumed on net business profit (after expenses and fees), matching standard sole-proprietor accounting.
                </p>
              </div>
            </div>
          </Card>
        </div>

        {/* Right: Sticky Live Output Summary */}
        <div className="xl:col-span-5 space-y-5 xl:sticky xl:top-22">
          {!hourlyResult.isValid ? (
            <Card className="border-rose-500/40 bg-rose-500/5">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-bold text-rose-300">
                    Cannot Calculate Rate
                  </h3>
                  <ul className="mt-2 space-y-1 text-xs text-rose-200/90 list-disc list-inside">
                    {hourlyResult.errors.map((err, i) => (
                      <li key={i}>{err}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </Card>
          ) : (
            <>
              {/* Hero Rate Card */}
              <div
                className={`rounded-2xl p-6 bg-gradient-to-br from-[#0b1730] via-[#10254a] to-[#17366d] text-white border transition-all duration-300 shadow-xl ${
                  pulseResult ? 'border-emerald-400 scale-[1.01]' : 'border-blue-500/30'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-semibold uppercase tracking-widest text-blue-200">
                    Recommended Hourly Rate
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Exact
                  </span>
                </div>
                <div className="text-4xl sm:text-5xl font-extrabold font-mono-num tracking-tight">
                  {formatCurrency(hourlyResult.recommendedHourlyRate, currency)}
                  <span className="text-lg font-medium text-blue-200">/hr</span>
                </div>

                {/* Buffer Impact Explicit Callout */}
                <div className="mt-4 p-3 rounded-xl bg-white/8 border border-white/10 text-xs flex flex-wrap items-center justify-between gap-2">
                  <span className="text-blue-100">
                    Base rate (0% buffer):{' '}
                    <strong className="font-mono-num text-white">
                      {formatCurrency(hourlyResult.baseHourlyRate, currency)}/hr
                    </strong>
                  </span>
                  <span className="text-amber-300 font-semibold font-mono-num">
                    Buffer impact: +{formatCurrency(hourlyResult.bufferHourlyImpact, currency)}/hr
                  </span>
                </div>

                {/* Rate Multiples */}
                <div className="mt-5 grid grid-cols-3 gap-2.5">
                  {[
                    { label: 'Daily Rate', value: formatCurrency(hourlyResult.dailyRate, currency) },
                    { label: 'Weekly Rate', value: formatCurrency(hourlyResult.weeklyRate, currency) },
                    { label: 'Monthly Target', value: formatCurrency(hourlyResult.monthlyRevenueTarget, currency) },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-xl bg-slate-950/35 border border-white/10 p-3"
                    >
                      <div className="text-[10px] uppercase tracking-wider text-slate-300">
                        {item.label}
                      </div>
                      <div className="mt-1 text-sm font-bold font-mono-num truncate">
                        {item.value}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Quick Result Buttons */}
                <div className="mt-5 grid grid-cols-2 gap-2.5">
                  <Button
                    variant="secondary"
                    size="sm"
                    className="!bg-white/10 !text-white !border-white/20 hover:!bg-white/20"
                    icon={<Copy className="w-3.5 h-3.5" />}
                    onClick={handleCopyRate}
                  >
                    Copy Result
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="!bg-white/10 !text-white !border-white/20 hover:!bg-white/20"
                    icon={<Download className="w-3.5 h-3.5" />}
                    onClick={handleExportPdf}
                  >
                    Download PDF
                  </Button>
                </div>
                <Button
                  variant="success"
                  size="sm"
                  className="w-full mt-2.5"
                  icon={<Briefcase className="w-3.5 h-3.5" />}
                  onClick={handleApplyToProject}
                >
                  Use This Rate in Project Pricing
                </Button>
              </div>

              {/* Financial Breakdown Waterfall */}
              <Card>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-bold text-[var(--text-primary)]">
                    Annual Financial Breakdown
                  </h3>
                  <TrendingUp className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="space-y-2.5 text-sm">
                  {[
                    {
                      label: 'Base Gross Revenue (excl. buffer)',
                      value: formatCurrency(hourlyResult.baseRequiredGrossRevenue, currency),
                      muted: true,
                    },
                    {
                      label: `Additional Buffer (+${hourlyInput.additionalBufferPct}%)`,
                      value: `+${formatCurrency(hourlyResult.bufferAmount, currency)}`,
                      accent: 'text-amber-400',
                    },
                    {
                      label: 'Annual Revenue Target (Total Gross)',
                      value: formatCurrency(hourlyResult.requiredGrossRevenue, currency),
                      bold: true,
                    },
                    {
                      label: `Platform Fees (${formatPercentage(hourlyInput.platformCommissionPct)})`,
                      value: `-${formatCurrency(hourlyResult.estimatedPlatformFees, currency)}`,
                      accent: 'text-rose-400',
                    },
                    {
                      label: `Payment Fees (${formatPercentage(hourlyInput.paymentProcessingPct)})`,
                      value: `-${formatCurrency(hourlyResult.estimatedPaymentFees, currency)}`,
                      accent: 'text-rose-400',
                    },
                    {
                      label: 'Total Annual Expenses',
                      value: `-${formatCurrency(hourlyResult.annualExpenses, currency)}`,
                      accent: 'text-rose-400',
                    },
                    {
                      label: `Estimated Annual Taxes (${formatPercentage(hourlyInput.taxReservePct)})`,
                      value: `-${formatCurrency(hourlyResult.estimatedAnnualTaxes, currency)}`,
                      accent: 'text-amber-400',
                    },
                  ].map((row) => (
                    <div
                      key={row.label}
                      className={`flex items-center justify-between gap-3 py-1.5 ${
                        row.bold
                          ? 'border-y border-[var(--border-strong)] font-bold py-2.5 text-[var(--text-primary)]'
                          : 'border-b border-[var(--border-subtle)]/60'
                      }`}
                    >
                      <span
                        className={`text-xs ${
                          row.bold
                            ? 'text-[var(--text-primary)] font-semibold'
                            : row.muted
                              ? 'text-[var(--text-muted)]'
                              : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        {row.label}
                      </span>
                      <span
                        className={`font-mono-num text-xs sm:text-sm ${
                          row.accent ?? (row.bold ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]')
                        }`}
                      >
                        {row.value}
                      </span>
                    </div>
                  ))}

                  <div className="pt-2 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold text-[var(--text-primary)]">
                        Estimated Net Income
                      </div>
                      {hourlyResult.bufferNetCushion > 0.01 && (
                        <div className="text-[11px] text-emerald-400">
                          Includes +{formatCurrency(hourlyResult.bufferNetCushion, currency)} buffer cushion
                        </div>
                      )}
                    </div>
                    <div className="text-lg font-extrabold font-mono-num text-emerald-400">
                      {formatCurrency(hourlyResult.estimatedNetIncome, currency)}
                    </div>
                  </div>
                </div>
              </Card>

              {/* Hours Breakdown */}
              <Card padding="p-4 sm:p-5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-3">
                  Capacity & Hours Summary
                </h3>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="surface-elevated rounded-xl p-3">
                    <div className="text-[var(--text-muted)]">Required Billable Hours</div>
                    <div className="mt-1 text-base font-bold font-mono-num text-blue-400">
                      {formatHours(hourlyResult.billableHoursPerYear)}
                    </div>
                    <div className="text-[10px] text-[var(--text-muted)] mt-0.5">
                      {formatHours(hourlyResult.effectiveBillableHoursPerWeek)} / week
                    </div>
                  </div>
                  <div className="surface-elevated rounded-xl p-3">
                    <div className="text-[var(--text-muted)]">Non-Billable Hours</div>
                    <div className="mt-1 text-base font-bold font-mono-num text-[var(--text-primary)]">
                      {formatHours(hourlyResult.nonBillableHoursPerYear)}
                    </div>
                    <div className="text-[10px] text-[var(--text-muted)] mt-0.5">
                      Admin, sales & learning
                    </div>
                  </div>
                </div>
                <p className="mt-3 text-[11px] text-[var(--text-muted)]">
                  Full {hourlyInput.workingHoursPerDay}h day billed directly at hourly rate:{' '}
                  <strong className="font-mono-num text-[var(--text-secondary)]">
                    {formatCurrency(hourlyResult.fullDayHourlyRate, currency)}
                  </strong>
                  . Daily rate above ({formatCurrency(hourlyResult.dailyRate, currency)}) averages annual target over {hourlyInput.workingDaysPerWeek * hourlyInput.workingWeeksPerYear} working days.
                </p>
              </Card>
            </>
          )}
        </div>
      </div>

      <SaveDialog
        open={saveOpen}
        onClose={() => setSaveOpen(false)}
        title={editingCalcType === 'hourly' ? 'Update Saved Calculation' : 'Save Hourly Rate Calculation'}
        defaultName={`Hourly Rate (${formatCurrency(hourlyResult.recommendedHourlyRate, currency)}/hr)`}
        onSave={(name, notes) => {
          saveHourlyCalculation(name, notes);
        }}
      />
    </div>
  );
};
