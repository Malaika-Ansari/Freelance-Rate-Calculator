import React, { useState } from 'react';
import {
  FileText,
  RotateCcw,
  Save,
  Copy,
  Download,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  COMPLEXITY_PRESETS,
  PROJECT_CATEGORIES,
} from '../calculators/projectPricingCalculator';
import type { ProjectCategory, ProjectComplexity } from '../types';
import { formatCurrency, getCurrencyInfo } from '../utils/currency';
import { formatPercentage } from '../utils/formatting';
import {
  copyTextToClipboard,
  exportProjectQuotationPdf,
  formatQuotationPlainText,
} from '../services/exportService';
import {
  Badge,
  Button,
  Card,
  FormField,
  SaveDialog,
} from '../components/ui/Primitives';
import { QuotationModal } from '../components/ui/QuotationModal';

export const ProjectPricingPage: React.FC = () => {
  const {
    settings,
    hourlyResult,
    projectInput,
    setProjectInput,
    projectResult,
    resetProjectCalculator,
    useRecommendedRateInProject,
    saveProjectCalculation,
    editingCalcType,
    setEditingCalcId,
    notify,
  } = useApp();

  const [quoteOpen, setQuoteOpen] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);

  const currency = settings.preferredCurrency;
  const sym = getCurrencyInfo(currency).symbol;

  const updateField = <K extends keyof typeof projectInput>(
    field: K,
    value: (typeof projectInput)[K]
  ) => {
    setProjectInput((prev) => ({ ...prev, [field]: value }));
  };

  const handleComplexityChange = (complexity: ProjectComplexity) => {
    setProjectInput((prev) => ({
      ...prev,
      complexity,
      complexityMultiplier: COMPLEXITY_PRESETS[complexity].multiplier,
    }));
  };

  const handleCopyQuote = async () => {
    if (!projectResult.isValid) {
      notify('error', 'Invalid project pricing', 'Please resolve errors first.');
      return;
    }
    const text = formatQuotationPlainText(projectInput, projectResult, currency, settings);
    const ok = await copyTextToClipboard(text);
    if (ok) notify('success', 'Project quotation copied');
    else notify('error', 'Copy failed', 'Clipboard access denied.');
  };

  const handleDownloadPdf = () => {
    if (!projectResult.isValid) {
      notify('error', 'Invalid project pricing', 'Please resolve errors first.');
      return;
    }
    try {
      exportProjectQuotationPdf(projectInput, projectResult, currency, settings);
      notify('success', 'PDF quotation downloaded');
    } catch (err) {
      notify('error', 'Export failed', err instanceof Error ? err.message : undefined);
    }
  };

  const handleGenerateQuotation = () => {
    if (!projectResult.isValid) {
      notify('error', 'Cannot generate quotation', projectResult.errors[0]);
      return;
    }
    setQuoteOpen(true);
  };

  return (
    <div className="space-y-6">
      {editingCalcType === 'project' && (
        <div className="surface-card rounded-xl px-4 py-3 border border-amber-500/40 bg-amber-500/10 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs sm:text-sm text-amber-300 font-medium">
            Editing a saved project quotation. Save to update the existing record.
          </span>
          <Button variant="ghost" size="sm" onClick={() => setEditingCalcId(null)}>
            Exit Edit Mode
          </Button>
        </div>
      )}

      {/* Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[var(--text-primary)]">
            Project Quotation Builder
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Price fixed-scope projects accurately with complexity, revisions, urgency, and fee protection.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            icon={<RotateCcw className="w-3.5 h-3.5" />}
            onClick={resetProjectCalculator}
          >
            Reset
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={<Save className="w-3.5 h-3.5" />}
            onClick={() => setSaveOpen(true)}
            disabled={!projectResult.isValid}
          >
            Save Quote
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon={<FileText className="w-3.5 h-3.5" />}
            onClick={handleGenerateQuotation}
          >
            Generate Quotation
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Form */}
        <div className="xl:col-span-7 space-y-5">
          {/* Project Details */}
          <Card>
            <h3 className="text-sm font-bold text-[var(--text-primary)] mb-4">
              1. Project Overview
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Project Name" htmlFor="projectName">
                <input
                  id="projectName"
                  type="text"
                  className="input-field"
                  value={projectInput.projectName}
                  onChange={(e) => updateField('projectName', e.target.value)}
                  placeholder="e.g., E-Commerce Website Redesign"
                />
              </FormField>

              <FormField label="Client Name (for Quotation)" htmlFor="clientName">
                <input
                  id="clientName"
                  type="text"
                  className="input-field"
                  value={projectInput.clientName}
                  onChange={(e) => updateField('clientName', e.target.value)}
                  placeholder="e.g., Acme Studio LLC"
                />
              </FormField>

              <FormField label="Project Category" htmlFor="projectCategory">
                <select
                  id="projectCategory"
                  className="input-field cursor-pointer"
                  value={projectInput.projectCategory}
                  onChange={(e) =>
                    updateField('projectCategory', e.target.value as ProjectCategory)
                  }
                >
                  {PROJECT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label="Estimated Delivery (Days)" htmlFor="deliveryDays">
                <input
                  id="deliveryDays"
                  type="number"
                  min="1"
                  max="3650"
                  className="input-field font-mono-num"
                  value={projectInput.deliveryDays}
                  onChange={(e) => updateField('deliveryDays', Number(e.target.value) || 0)}
                />
              </FormField>

              <div className="sm:col-span-2">
                <FormField label="Scope & Deliverables Summary" htmlFor="projectDescription">
                  <textarea
                    id="projectDescription"
                    className="input-field min-h-[76px] resize-y"
                    value={projectInput.projectDescription}
                    onChange={(e) => updateField('projectDescription', e.target.value)}
                    placeholder="Briefly describe deliverables included in this quotation..."
                  />
                </FormField>
              </div>
            </div>
          </Card>

          {/* Effort, Rate & Complexity */}
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                2. Effort, Rate & Complexity
              </h3>
              {hourlyResult.isValid && (
                <button
                  type="button"
                  onClick={useRecommendedRateInProject}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-400 hover:text-blue-300 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Sync recommended ({formatCurrency(hourlyResult.recommendedHourlyRate, currency)}/hr)
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
              <FormField
                label="Estimated Working Hours"
                htmlFor="estimatedHours"
                tooltip="Total expected hours to deliver the project including communication and testing."
              >
                <input
                  id="estimatedHours"
                  type="number"
                  min="0.25"
                  step="0.5"
                  className="input-field font-mono-num"
                  value={projectInput.estimatedHours}
                  onChange={(e) => updateField('estimatedHours', Number(e.target.value) || 0)}
                />
              </FormField>

              <FormField
                label={`Hourly Rate (${sym})`}
                htmlFor="projectHourlyRate"
                tooltip="Your target hourly rate. Use the sync link above to pull your calculated rate."
              >
                <input
                  id="projectHourlyRate"
                  type="number"
                  min="0"
                  step="any"
                  className="input-field font-mono-num"
                  value={projectInput.hourlyRate}
                  onChange={(e) => updateField('hourlyRate', Number(e.target.value) || 0)}
                />
              </FormField>

              <FormField
                label="Complexity Multiplier"
                htmlFor="complexityMultiplier"
                tooltip="Editable multiplier applied to base project price (1.0× standard up to 5.0×)."
              >
                <input
                  id="complexityMultiplier"
                  type="number"
                  min="1"
                  max="5"
                  step="0.05"
                  className="input-field font-mono-num"
                  value={projectInput.complexityMultiplier}
                  onChange={(e) =>
                    updateField('complexityMultiplier', Number(e.target.value) || 1)
                  }
                />
              </FormField>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {(Object.keys(COMPLEXITY_PRESETS) as ProjectComplexity[]).map((key) => {
                const preset = COMPLEXITY_PRESETS[key];
                const active = projectInput.complexity === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleComplexityChange(key)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'border-blue-500 bg-blue-500/15 text-[var(--text-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold capitalize">{key}</span>
                      <span className="text-[11px] font-mono-num text-blue-400">
                        {preset.multiplier.toFixed(2)}×
                      </span>
                    </div>
                    <p className="text-[10px] text-[var(--text-muted)] mt-1 leading-snug">
                      {preset.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Revisions, Surcharges & Fees */}
          <Card>
            <h3 className="text-sm font-bold text-[var(--text-primary)] mb-4">
              3. Revisions, Surcharges, Expenses & Fees
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                label="Number of Revisions"
                htmlFor="numberOfRevisions"
                tooltip="Total revision rounds priced into this project quote."
              >
                <input
                  id="numberOfRevisions"
                  type="number"
                  min="0"
                  step="1"
                  className="input-field font-mono-num"
                  value={projectInput.numberOfRevisions}
                  onChange={(e) =>
                    updateField('numberOfRevisions', Math.max(0, Math.floor(Number(e.target.value) || 0)))
                  }
                />
              </FormField>

              <FormField
                label={`Cost per Revision (${sym})`}
                htmlFor="additionalRevisionCost"
                tooltip="Fee charged per revision round included in the quotation."
              >
                <input
                  id="additionalRevisionCost"
                  type="number"
                  min="0"
                  step="any"
                  className="input-field font-mono-num"
                  value={projectInput.additionalRevisionCost}
                  onChange={(e) =>
                    updateField('additionalRevisionCost', Number(e.target.value) || 0)
                  }
                />
              </FormField>

              <FormField
                label="Urgent Delivery Surcharge (%)"
                htmlFor="urgentDeliveryPct"
                tooltip="Rush fee percentage applied to subtotal for tight deadlines (e.g., 25%–50%)."
              >
                <input
                  id="urgentDeliveryPct"
                  type="number"
                  min="0"
                  max="300"
                  step="1"
                  className="input-field font-mono-num"
                  value={projectInput.urgentDeliveryPct}
                  onChange={(e) => updateField('urgentDeliveryPct', Number(e.target.value) || 0)}
                />
              </FormField>

              <FormField
                label="Scope Creep Buffer (%)"
                htmlFor="scopeCreepBufferPct"
                tooltip="Contingency added for minor unexpected requests and discovery gaps (10%–20% recommended)."
              >
                <input
                  id="scopeCreepBufferPct"
                  type="number"
                  min="0"
                  max="200"
                  step="1"
                  className="input-field font-mono-num"
                  value={projectInput.scopeCreepBufferPct}
                  onChange={(e) => updateField('scopeCreepBufferPct', Number(e.target.value) || 0)}
                />
              </FormField>

              <FormField
                label={`Additional Expenses (${sym})`}
                htmlFor="additionalExpenses"
                tooltip="Stock assets, fonts, paid plugins, hosting, or third-party APIs billed to the client."
              >
                <input
                  id="additionalExpenses"
                  type="number"
                  min="0"
                  step="any"
                  className="input-field font-mono-num"
                  value={projectInput.additionalExpenses}
                  onChange={(e) => updateField('additionalExpenses', Number(e.target.value) || 0)}
                />
              </FormField>

              <div className="grid grid-cols-2 gap-3">
                <FormField label="Platform Fee (%)" htmlFor="projPlatformFee">
                  <input
                    id="projPlatformFee"
                    type="number"
                    min="0"
                    max="99.9"
                    step="0.1"
                    className="input-field font-mono-num"
                    value={projectInput.platformCommissionPct}
                    onChange={(e) =>
                      updateField('platformCommissionPct', Number(e.target.value) || 0)
                    }
                  />
                </FormField>
                <FormField label="Payment Fee (%)" htmlFor="projPaymentFee">
                  <input
                    id="projPaymentFee"
                    type="number"
                    min="0"
                    max="99.9"
                    step="0.1"
                    className="input-field font-mono-num"
                    value={projectInput.paymentProcessingPct}
                    onChange={(e) =>
                      updateField('paymentProcessingPct', Number(e.target.value) || 0)
                    }
                  />
                </FormField>
              </div>
            </div>
          </Card>
        </div>

        {/* Right: Live Quote Breakdown */}
        <div className="xl:col-span-5 space-y-5 xl:sticky xl:top-22">
          {!projectResult.isValid ? (
            <Card className="border-rose-500/40 bg-rose-500/5">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-bold text-rose-300">
                    Invalid Project Pricing Inputs
                  </h3>
                  <ul className="mt-2 space-y-1 text-xs text-rose-200 list-disc list-inside">
                    {projectResult.errors.map((e, i) => (
                      <li key={i}>{e}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </Card>
          ) : (
            <>
              <div className="rounded-2xl p-6 bg-gradient-to-br from-[#0b1730] via-[#10254a] to-[#17366d] text-white border border-blue-500/30 shadow-xl">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold uppercase tracking-widest text-blue-200">
                    Total Client Quotation
                  </span>
                  <Badge variant="emerald">{projectInput.projectCategory}</Badge>
                </div>
                <div className="text-4xl font-extrabold font-mono-num tracking-tight">
                  {formatCurrency(projectResult.totalClientQuotation, currency)}
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-blue-100 border-t border-white/15 pt-3">
                  <span>
                    Net Earnings (after fees & expenses):{' '}
                    <strong className="font-mono-num text-emerald-300">
                      {formatCurrency(projectResult.estimatedFreelancerEarnings, currency)}
                    </strong>
                  </span>
                  <span className="font-mono-num text-blue-200">
                    {formatCurrency(projectResult.effectiveHourlyRate, currency)}/hr eff.
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <Button
                    variant="primary"
                    size="sm"
                    icon={<FileText className="w-3.5 h-3.5" />}
                    onClick={handleGenerateQuotation}
                  >
                    Generate Quotation
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="!bg-white/10 !text-white !border-white/20 hover:!bg-white/20"
                    icon={<Download className="w-3.5 h-3.5" />}
                    onClick={handleDownloadPdf}
                  >
                    Download PDF
                  </Button>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  className="w-full mt-2.5 !bg-white/10 !text-white !border-white/20 hover:!bg-white/20"
                  icon={<Copy className="w-3.5 h-3.5" />}
                  onClick={handleCopyQuote}
                >
                  Copy Project Quotation
                </Button>
              </div>

              <Card>
                <h3 className="text-sm font-bold text-[var(--text-primary)] mb-4">
                  Detailed Quotation Breakdown
                </h3>
                <div className="space-y-2.5 text-xs sm:text-sm">
                  {[
                    {
                      label: `Base Project Price (${projectInput.estimatedHours}h × ${formatCurrency(projectInput.hourlyRate, currency)})`,
                      value: formatCurrency(projectResult.baseProjectPrice, currency),
                    },
                    {
                      label: `Complexity Adjustment (${projectInput.complexityMultiplier}×)`,
                      value: `+${formatCurrency(projectResult.complexityAdjustment, currency)}`,
                    },
                    {
                      label: `Revision Charges (${projectInput.numberOfRevisions} × ${formatCurrency(projectInput.additionalRevisionCost, currency)})`,
                      value: `+${formatCurrency(projectResult.revisionCharges, currency)}`,
                    },
                    {
                      label: `Urgent Delivery Surcharge (${formatPercentage(projectInput.urgentDeliveryPct)})`,
                      value: `+${formatCurrency(projectResult.urgentDeliveryCharge, currency)}`,
                      accent: projectResult.urgentDeliveryCharge > 0 ? 'text-amber-400' : undefined,
                    },
                    {
                      label: `Scope Creep Buffer (${formatPercentage(projectInput.scopeCreepBufferPct)})`,
                      value: `+${formatCurrency(projectResult.scopeCreepBuffer, currency)}`,
                      accent: projectResult.scopeCreepBuffer > 0 ? 'text-blue-400' : undefined,
                    },
                    {
                      label: 'Additional Expenses (pass-through)',
                      value: `+${formatCurrency(projectResult.additionalExpenses, currency)}`,
                    },
                  ].map((row) => (
                    <div
                      key={row.label}
                      className="flex items-center justify-between gap-3 py-1.5 border-b border-[var(--border-subtle)]/70"
                    >
                      <span className="text-xs text-[var(--text-secondary)]">{row.label}</span>
                      <span className={`font-mono-num text-xs font-semibold ${row.accent ?? 'text-[var(--text-primary)]'}`}>
                        {row.value}
                      </span>
                    </div>
                  ))}

                  <div className="flex items-center justify-between gap-3 py-2.5 border-b border-[var(--border-strong)] font-bold">
                    <span className="text-xs text-[var(--text-primary)]">Total Client Quotation</span>
                    <span className="font-mono-num text-sm text-[var(--accent)]">
                      {formatCurrency(projectResult.totalClientQuotation, currency)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3 py-1 text-xs">
                    <span className="text-[var(--text-muted)]">
                      Platform Commission ({formatPercentage(projectInput.platformCommissionPct)})
                    </span>
                    <span className="font-mono-num text-rose-400">
                      -{formatCurrency(projectResult.platformFeeAmount, currency)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3 py-1 text-xs">
                    <span className="text-[var(--text-muted)]">
                      Payment Fee ({formatPercentage(projectInput.paymentProcessingPct)})
                    </span>
                    <span className="font-mono-num text-rose-400">
                      -{formatCurrency(projectResult.paymentFeeAmount, currency)}
                    </span>
                  </div>
                  {projectResult.additionalExpenses > 0 && (
                    <div className="flex items-center justify-between gap-3 py-1 text-xs">
                      <span className="text-[var(--text-muted)]">
                        Reimbursable / Direct Project Expenses
                      </span>
                      <span className="font-mono-num text-rose-400">
                        -{formatCurrency(projectResult.additionalExpenses, currency)}
                      </span>
                    </div>
                  )}

                  <div className="pt-2.5 flex items-center justify-between gap-3 border-t border-[var(--border-strong)]">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)]">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      Freelancer Net Earnings
                    </div>
                    <span className="font-mono-num text-lg font-extrabold text-emerald-400">
                      {formatCurrency(projectResult.estimatedFreelancerEarnings, currency)}
                    </span>
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)] flex justify-between">
                    <span>Net margin of quotation</span>
                    <span className="font-mono-num font-semibold">
                      {formatPercentage(projectResult.profitMarginPct)}
                    </span>
                  </div>
                </div>
              </Card>
            </>
          )}
        </div>
      </div>

      <QuotationModal
        open={quoteOpen}
        onClose={() => setQuoteOpen(false)}
        input={projectInput}
        result={projectResult}
        currency={currency}
        settings={settings}
        onNotify={notify}
      />

      <SaveDialog
        open={saveOpen}
        onClose={() => setSaveOpen(false)}
        title={editingCalcType === 'project' ? 'Update Project Quote' : 'Save Project Quotation'}
        defaultName={
          projectInput.projectName || `${projectInput.projectCategory} Quote`
        }
        onSave={(name, notes) => {
          saveProjectCalculation(name, notes);
        }}
      />
    </div>
  );
};
