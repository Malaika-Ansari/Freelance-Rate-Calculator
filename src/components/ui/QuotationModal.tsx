import React from 'react';
import { Printer, Download, Copy, FileCheck2 } from 'lucide-react';
import { format } from 'date-fns';
import type {
  AppSettings,
  CurrencyCode,
  ProjectPricingInput,
  ProjectPricingResult,
} from '../../types';
import { formatCurrency } from '../../utils/currency';
import { formatPercentage } from '../../utils/formatting';
import {
  copyTextToClipboard,
  exportProjectQuotationPdf,
  formatQuotationPlainText,
} from '../../services/exportService';
import { Button, Modal } from '../ui/Primitives';

interface QuotationModalProps {
  open: boolean;
  onClose: () => void;
  input: ProjectPricingInput;
  result: ProjectPricingResult;
  currency: CurrencyCode;
  settings: AppSettings;
  onNotify: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
}

export const QuotationModal: React.FC<QuotationModalProps> = ({
  open,
  onClose,
  input,
  result,
  currency,
  settings,
  onNotify,
}) => {
  const quoteNumber = React.useMemo(
    () => `QT-${format(new Date(), 'yyyyMMdd')}-${Math.floor(100 + Math.random() * 899)}`,
    // Regenerate when opened
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [open]
  );

  const handleCopy = async () => {
    const text = formatQuotationPlainText(input, result, currency, settings);
    const ok = await copyTextToClipboard(text);
    if (ok) onNotify('success', 'Quotation copied', 'Ready to paste into email or message.');
    else onNotify('error', 'Copy failed', 'Clipboard access was denied.');
  };

  const handleDownloadPdf = () => {
    try {
      exportProjectQuotationPdf(input, result, currency, settings);
      onNotify('success', 'PDF Quotation downloaded');
    } catch (err) {
      onNotify('error', 'PDF export failed', err instanceof Error ? err.message : undefined);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Client Project Quotation"
      subtitle={`Preview, print, copy, or export PDF (${currency})`}
      maxWidth="max-w-3xl"
      printClassName="print-only-area"
    >
      {/* Printable Quotation Document */}
      <div className="rounded-xl border border-[var(--border-subtle)] overflow-hidden bg-white text-slate-900">
        {/* Header Band */}
        <div className="bg-[#0b1426] text-white px-6 py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-2 text-blue-300 text-xs font-semibold uppercase tracking-widest mb-1">
              <FileCheck2 className="w-4 h-4" />
              Official Quotation
            </div>
            <h2 className="text-xl font-bold tracking-tight">
              {input.projectName || 'Untitled Freelance Project'}
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">{input.projectCategory}</p>
          </div>
          <div className="sm:text-right text-xs text-slate-300 space-y-0.5">
            <div className="text-sm font-bold text-white">
              {settings.businessName || settings.freelancerName || 'Freelance Services'}
            </div>
            {settings.freelancerEmail && <div>{settings.freelancerEmail}</div>}
            <div className="font-mono-num text-blue-300 font-semibold">{quoteNumber}</div>
            <div>Issued: {format(new Date(), 'MMM dd, yyyy')}</div>
          </div>
        </div>

        {/* Metadata Grid */}
        <div className="px-6 py-5 grid grid-cols-1 sm:grid-cols-3 gap-4 border-b border-slate-200 bg-slate-50">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Prepared For
            </p>
            <p className="text-sm font-semibold text-slate-900 mt-1">
              {input.clientName || 'Valued Client'}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Estimated Delivery
            </p>
            <p className="text-sm font-semibold text-slate-900 mt-1">
              {input.deliveryDays} day(s) ({input.estimatedHours} hrs est.)
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Revisions Included
            </p>
            <p className="text-sm font-semibold text-slate-900 mt-1">
              {input.numberOfRevisions} round(s)
            </p>
          </div>
        </div>

        {/* Scope Description */}
        {input.projectDescription && (
          <div className="px-6 py-4 border-b border-slate-200">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Project Scope & Deliverables
            </p>
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {input.projectDescription}
            </p>
          </div>
        )}

        {/* Pricing Breakdown Table */}
        <div className="px-6 py-5 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b-2 border-slate-900 text-left text-[11px] uppercase tracking-wider text-slate-600">
                <th className="py-2 pr-4">Line Item</th>
                <th className="py-2 pr-4">Basis</th>
                <th className="py-2 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              <tr>
                <td className="py-2.5 pr-4 font-medium text-slate-900">Base Project Fee</td>
                <td className="py-2.5 pr-4 text-slate-600 font-mono-num text-xs">
                  {input.estimatedHours} hrs × {formatCurrency(input.hourlyRate, currency)}/hr
                </td>
                <td className="py-2.5 text-right font-mono-num font-semibold">
                  {formatCurrency(result.baseProjectPrice, currency)}
                </td>
              </tr>
              {result.complexityAdjustment > 0 && (
                <tr>
                  <td className="py-2.5 pr-4 font-medium text-slate-900">
                    Complexity Adjustment ({input.complexity.toUpperCase()})
                  </td>
                  <td className="py-2.5 pr-4 text-slate-600 text-xs">
                    {input.complexityMultiplier}× multiplier
                  </td>
                  <td className="py-2.5 text-right font-mono-num font-semibold">
                    {formatCurrency(result.complexityAdjustment, currency)}
                  </td>
                </tr>
              )}
              {result.revisionCharges > 0 && (
                <tr>
                  <td className="py-2.5 pr-4 font-medium text-slate-900">Revision Allowance</td>
                  <td className="py-2.5 pr-4 text-slate-600 font-mono-num text-xs">
                    {input.numberOfRevisions} × {formatCurrency(input.additionalRevisionCost, currency)}
                  </td>
                  <td className="py-2.5 text-right font-mono-num font-semibold">
                    {formatCurrency(result.revisionCharges, currency)}
                  </td>
                </tr>
              )}
              {result.urgentDeliveryCharge > 0 && (
                <tr>
                  <td className="py-2.5 pr-4 font-medium text-slate-900">Urgent Delivery Surcharge</td>
                  <td className="py-2.5 pr-4 text-slate-600 text-xs">
                    {formatPercentage(input.urgentDeliveryPct)} priority fee
                  </td>
                  <td className="py-2.5 text-right font-mono-num font-semibold">
                    {formatCurrency(result.urgentDeliveryCharge, currency)}
                  </td>
                </tr>
              )}
              {result.scopeCreepBuffer > 0 && (
                <tr>
                  <td className="py-2.5 pr-4 font-medium text-slate-900">Scope Creep Contingency</td>
                  <td className="py-2.5 pr-4 text-slate-600 text-xs">
                    {formatPercentage(input.scopeCreepBufferPct)} buffer
                  </td>
                  <td className="py-2.5 text-right font-mono-num font-semibold">
                    {formatCurrency(result.scopeCreepBuffer, currency)}
                  </td>
                </tr>
              )}
              {result.additionalExpenses > 0 && (
                <tr>
                  <td className="py-2.5 pr-4 font-medium text-slate-900">Additional Expenses</td>
                  <td className="py-2.5 pr-4 text-slate-600 text-xs">Direct / pass-through costs</td>
                  <td className="py-2.5 text-right font-mono-num font-semibold">
                    {formatCurrency(result.additionalExpenses, currency)}
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          {/* Final Total */}
          <div className="mt-5 p-4 rounded-xl bg-[#0b1426] text-white flex items-center justify-between gap-4">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-blue-300">
                Total Client Quotation ({currency})
              </div>
              <div className="text-xs text-slate-300 mt-0.5">
                Effective billing for {input.estimatedHours} estimated hours
              </div>
            </div>
            <div className="text-2xl sm:text-3xl font-bold font-mono-num">
              {formatCurrency(result.totalClientQuotation, currency)}
            </div>
          </div>

          {/* Terms / Footer */}
          {settings.quotationFooterNote && (
            <p className="mt-4 text-xs text-slate-600 leading-relaxed border-t border-slate-200 pt-3">
              <strong className="text-slate-800">Terms & Notes: </strong>
              {settings.quotationFooterNote}
            </p>
          )}
        </div>
      </div>

      {/* Action Buttons (hidden when printing) */}
      <div className="no-print mt-5 flex flex-wrap items-center justify-end gap-2.5">
        <Button variant="secondary" icon={<Copy className="w-4 h-4" />} onClick={handleCopy}>
          Copy Quotation
        </Button>
        <Button variant="secondary" icon={<Printer className="w-4 h-4" />} onClick={handlePrint}>
          Print Quotation
        </Button>
        <Button variant="primary" icon={<Download className="w-4 h-4" />} onClick={handleDownloadPdf}>
          Download PDF
        </Button>
      </div>
    </Modal>
  );
};
