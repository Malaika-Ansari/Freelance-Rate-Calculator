import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { format } from 'date-fns';
import type {
  AppSettings,
  CurrencyCode,
  ExpenseItem,
  HourlyRateInput,
  HourlyRateResult,
  IncomeEntry,
  IncomeExpenseSummary,
  ProjectPricingInput,
  ProjectPricingResult,
  SavedCalculation,
} from '../types';
import { formatCurrency } from '../utils/currency';
import {
  formatDateDisplay,
  formatDateTimeDisplay,
  formatHours,
  formatPercentage,
  sanitizeCsvCell,
} from '../utils/formatting';

const NAVY: [number, number, number] = [15, 23, 42];
const BLUE: [number, number, number] = [37, 99, 235];
const SLATE: [number, number, number] = [71, 85, 105];
const LIGHT_BG: [number, number, number] = [241, 245, 249];

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function addPdfHeader(
  doc: jsPDF,
  title: string,
  subtitle: string,
  settings?: Partial<AppSettings>
): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  doc.setFillColor(...NAVY);
  doc.rect(0, 0, pageWidth, 34, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(title, 14, 15);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(203, 213, 225);
  doc.text(subtitle, 14, 23);

  const rightText = settings?.businessName || settings?.freelancerName || 'Freelance Rate Calculator';
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(255, 255, 255);
  doc.text(rightText, pageWidth - 14, 15, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225);
  doc.text(`Generated: ${format(new Date(), 'MMM dd, yyyy HH:mm')}`, pageWidth - 14, 23, {
    align: 'right',
  });

  doc.setTextColor(...NAVY);
  return 44;
}

function addPdfFooter(doc: jsPDF, note?: string): void {
  const pageCount = doc.getNumberOfPages();
  const pageHeight = doc.internal.pageSize.getHeight();
  const pageWidth = doc.internal.pageSize.getWidth();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.line(14, pageHeight - 16, pageWidth - 14, pageHeight - 16);
    doc.setFontSize(8);
    doc.setTextColor(...SLATE);
    if (note) {
      doc.text(note.slice(0, 110), 14, pageHeight - 10);
    } else {
      doc.text('Generated with Freelance Rate Calculator — Decimal.js Verified Financial Engine', 14, pageHeight - 10);
    }
    doc.text(`Page ${i} of ${pageCount}`, pageWidth - 14, pageHeight - 10, { align: 'right' });
  }
}

export function exportHourlyRatePdf(
  input: HourlyRateInput,
  result: HourlyRateResult,
  currency: CurrencyCode,
  settings?: AppSettings
): void {
  const doc = new jsPDF();
  let y = addPdfHeader(
    doc,
    'Hourly Rate Financial Report',
    `Currency: ${currency} | Utilization: ${formatPercentage(input.billableUtilizationPct, 0)}`,
    settings
  );

  // Highlight Box
  doc.setFillColor(...LIGHT_BG);
  doc.roundedRect(14, y, 182, 24, 3, 3, 'F');
  doc.setTextColor(...SLATE);
  doc.setFontSize(9);
  doc.text('RECOMMENDED HOURLY RATE', 20, y + 8);
  doc.text('DAILY RATE', 85, y + 8);
  doc.text('WEEKLY RATE', 125, y + 8);
  doc.text('MONTHLY TARGET', 160, y + 8);

  doc.setTextColor(...BLUE);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(formatCurrency(result.recommendedHourlyRate, currency), 20, y + 18);
  doc.setTextColor(...NAVY);
  doc.setFontSize(11);
  doc.text(formatCurrency(result.dailyRate, currency), 85, y + 18);
  doc.text(formatCurrency(result.weeklyRate, currency), 125, y + 18);
  doc.text(formatCurrency(result.monthlyRevenueTarget, currency), 160, y + 18);

  y += 34;
  autoTable(doc, {
    startY: y,
    head: [['Input Parameter', 'Value']],
    body: [
      ['Desired Monthly Net Income', formatCurrency(input.desiredMonthlyIncome, currency)],
      ['Desired Annual Net Income', formatCurrency(result.desiredAnnualIncome, currency)],
      ['Monthly Business Expenses', formatCurrency(input.monthlyBusinessExpenses, currency)],
      ['Working Schedule', `${input.workingDaysPerWeek} days/wk × ${input.workingHoursPerDay} hrs/day × ${input.workingWeeksPerYear} wks/yr`],
      ['Billable Utilization', formatPercentage(input.billableUtilizationPct)],
      ['Tax Reserve Rate', formatPercentage(input.taxReservePct)],
      ['Platform Commission', formatPercentage(input.platformCommissionPct)],
      ['Payment Processing Fee', formatPercentage(input.paymentProcessingPct)],
      ['Additional Financial Buffer', formatPercentage(input.additionalBufferPct)],
    ],
    headStyles: { fillColor: NAVY },
    styles: { fontSize: 9 },
  });

  const afterInputsY = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 70;
  autoTable(doc, {
    startY: afterInputsY + 10,
    head: [['Calculated Metric', 'Amount / Hours']],
    body: [
      ['Annual Billable Hours', formatHours(result.billableHoursPerYear)],
      ['Annual Non-Billable Hours', formatHours(result.nonBillableHoursPerYear)],
      ['Total Annual Expenses', formatCurrency(result.annualExpenses, currency)],
      ['Base Gross Revenue (before buffer)', formatCurrency(result.baseRequiredGrossRevenue, currency)],
      ['Additional Buffer Impact (Gross)', `${formatCurrency(result.bufferAmount, currency)} (+${formatCurrency(result.bufferHourlyImpact, currency)}/hr)`],
      ['Total Annual Revenue Target', formatCurrency(result.requiredGrossRevenue, currency)],
      ['Estimated Platform Fees', formatCurrency(result.estimatedPlatformFees, currency)],
      ['Estimated Payment Processing Fees', formatCurrency(result.estimatedPaymentFees, currency)],
      ['Estimated Annual Taxes', formatCurrency(result.estimatedAnnualTaxes, currency)],
      ['Estimated Net Income (After Tax & Fees)', formatCurrency(result.estimatedNetIncome, currency)],
    ],
    headStyles: { fillColor: BLUE },
    styles: { fontSize: 9 },
  });

  addPdfFooter(doc, settings?.quotationFooterNote);
  doc.save(`hourly-rate-report-${format(new Date(), 'yyyy-MM-dd')}.pdf`);
}

export function exportProjectQuotationPdf(
  input: ProjectPricingInput,
  result: ProjectPricingResult,
  currency: CurrencyCode,
  settings?: AppSettings
): void {
  const doc = new jsPDF();
  const quoteId = `QT-${format(new Date(), 'yyyyMMdd')}-${Math.floor(1000 + Math.random() * 9000)}`;
  let y = addPdfHeader(
    doc,
    'PROJECT QUOTATION',
    `Quote #: ${quoteId} | Category: ${input.projectCategory}`,
    settings
  );

  // Client & Project metadata
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...NAVY);
  doc.text('Prepared For:', 14, y);
  doc.text('Project Details:', 110, y);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...SLATE);
  doc.text(input.clientName || 'Valued Client', 14, y + 6);
  doc.text(`Project: ${input.projectName || 'Untitled Project'}`, 110, y + 6);
  doc.text(`Estimated Delivery: ${input.deliveryDays} day(s)`, 110, y + 12);
  doc.text(`Revisions Included: ${input.numberOfRevisions}`, 110, y + 18);

  if (settings?.freelancerEmail) {
    doc.text(`Contact: ${settings.freelancerEmail}`, 14, y + 12);
  }

  y += 28;
  if (input.projectDescription) {
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...NAVY);
    doc.text('Scope Overview', 14, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...SLATE);
    const lines = doc.splitTextToSize(input.projectDescription, 182);
    doc.text(lines, 14, y + 6);
    y += 10 + lines.length * 4.5;
  }

  const rows: Array<[string, string, string]> = [
    [
      'Base Project Fee',
      `${input.estimatedHours} hrs × ${formatCurrency(input.hourlyRate, currency)}/hr`,
      formatCurrency(result.baseProjectPrice, currency),
    ],
  ];

  if (result.complexityAdjustment > 0) {
    rows.push([
      `Complexity Adjustment (${input.complexity.toUpperCase()})`,
      `${input.complexityMultiplier}× multiplier`,
      formatCurrency(result.complexityAdjustment, currency),
    ]);
  }
  if (result.revisionCharges > 0) {
    rows.push([
      'Revisions Allowance',
      `${input.numberOfRevisions} × ${formatCurrency(input.additionalRevisionCost, currency)}`,
      formatCurrency(result.revisionCharges, currency),
    ]);
  }
  if (result.urgentDeliveryCharge > 0) {
    rows.push([
      'Urgent Delivery Surcharge',
      formatPercentage(input.urgentDeliveryPct),
      formatCurrency(result.urgentDeliveryCharge, currency),
    ]);
  }
  if (result.scopeCreepBuffer > 0) {
    rows.push([
      'Scope Creep Buffer',
      formatPercentage(input.scopeCreepBufferPct),
      formatCurrency(result.scopeCreepBuffer, currency),
    ]);
  }
  if (result.additionalExpenses > 0) {
    rows.push([
      'Additional Project Expenses',
      'Pass-through / direct costs',
      formatCurrency(result.additionalExpenses, currency),
    ]);
  }

  autoTable(doc, {
    startY: y,
    head: [['Line Item', 'Basis', 'Amount']],
    body: rows,
    foot: [['TOTAL CLIENT QUOTATION', currency, formatCurrency(result.totalClientQuotation, currency)]],
    headStyles: { fillColor: NAVY },
    footStyles: { fillColor: BLUE, textColor: [255, 255, 255], fontStyle: 'bold' },
    styles: { fontSize: 9.5 },
    columnStyles: { 2: { halign: 'right' } },
  });

  const endY = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 60;

  if (settings?.quotationFooterNote) {
    doc.setFontSize(8.5);
    doc.setTextColor(...SLATE);
    const noteLines = doc.splitTextToSize(`Terms & Notes: ${settings.quotationFooterNote}`, 182);
    doc.text(noteLines, 14, endY + 12);
  }

  addPdfFooter(doc, `Quotation ${quoteId} — ${input.projectName || 'Freelance Project'}`);
  const slug = (input.projectName || 'project').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  doc.save(`quotation-${slug}-${format(new Date(), 'yyyy-MM-dd')}.pdf`);
}

export function exportFinancialSummaryPdf(params: {
  currency: CurrencyCode;
  settings: AppSettings;
  hourlyResult: HourlyRateResult;
  incomeExpenseSummary: IncomeExpenseSummary;
  expenses: ExpenseItem[];
  incomes: IncomeEntry[];
  savedCalculations: SavedCalculation[];
}): void {
  const { currency, settings, hourlyResult, incomeExpenseSummary, expenses, savedCalculations } = params;
  const doc = new jsPDF();
  let y = addPdfHeader(
    doc,
    'Freelance Financial Summary',
    `Complete Financial Report (${currency})`,
    settings
  );

  autoTable(doc, {
    startY: y,
    head: [['Key Financial Metric', 'Value']],
    body: [
      ['Recommended Hourly Rate', formatCurrency(hourlyResult.recommendedHourlyRate, currency)],
      ['Target Monthly Revenue', formatCurrency(hourlyResult.monthlyRevenueTarget, currency)],
      ['Target Annual Revenue', formatCurrency(hourlyResult.requiredGrossRevenue, currency)],
      ['Recorded Income (Total)', formatCurrency(incomeExpenseSummary.totalRecordedIncome, currency)],
      ['Monthly Recurring Expenses', formatCurrency(incomeExpenseSummary.monthlyRecurringExpenses, currency)],
      ['Annual Total Expenses', formatCurrency(incomeExpenseSummary.annualExpenses, currency)],
      ['Estimated Annual Tax Reserve', formatCurrency(incomeExpenseSummary.taxReserveAnnual, currency)],
      ['Estimated Annual Net Income', formatCurrency(incomeExpenseSummary.netIncomeAnnual, currency)],
      ['Annual Savings Target', formatCurrency(incomeExpenseSummary.savingsTargetAnnual, currency)],
    ],
    headStyles: { fillColor: NAVY },
    styles: { fontSize: 9 },
  });

  y = ((doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 60) + 10;

  if (expenses.length > 0) {
    autoTable(doc, {
      startY: y,
      head: [['Expense', 'Category', 'Frequency', 'Amount']],
      body: expenses.map((e) => [
        e.name,
        e.category,
        e.frequency,
        formatCurrency(e.amount, currency),
      ]),
      headStyles: { fillColor: BLUE },
      styles: { fontSize: 8.5 },
    });
    y = ((doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 40) + 10;
  }

  if (savedCalculations.length > 0) {
    autoTable(doc, {
      startY: y,
      head: [['Saved Calculation', 'Type', 'Currency', 'Primary Result', 'Date']],
      body: savedCalculations.slice(0, 25).map((c) => {
        const primary =
          c.type === 'hourly'
            ? `${formatCurrency(c.result.recommendedHourlyRate, c.currency)}/hr`
            : c.type === 'project'
              ? formatCurrency(c.result.totalClientQuotation, c.currency)
              : formatCurrency(c.result.netIncomeAnnual, c.currency);
        return [c.name, c.type.toUpperCase(), c.currency, primary, formatDateDisplay(c.updatedAt)];
      }),
      headStyles: { fillColor: NAVY },
      styles: { fontSize: 8.5 },
    });
  }

  addPdfFooter(doc, settings.quotationFooterNote);
  doc.save(`freelance-financial-report-${format(new Date(), 'yyyy-MM-dd')}.pdf`);
}

export function buildCalculationsExportRows(calculations: SavedCalculation[]): Array<Record<string, string | number>> {
  return calculations.map((calc) => {
    if (calc.type === 'hourly') {
      return {
        Name: calc.name,
        Type: 'Hourly Rate',
        Currency: calc.currency,
        'Primary Result': Number(calc.result.recommendedHourlyRate.toFixed(2)),
        'Secondary Metric': `Annual Target: ${calc.result.requiredGrossRevenue.toFixed(2)}`,
        'Monthly Expenses': Number(calc.input.monthlyBusinessExpenses.toFixed(2)),
        'Tax Reserve %': calc.input.taxReservePct,
        'Billable Hours/Yr': Number(calc.result.billableHoursPerYear.toFixed(1)),
        'Updated At': formatDateTimeDisplay(calc.updatedAt),
      };
    }
    if (calc.type === 'project') {
      return {
        Name: calc.name,
        Type: 'Project Quote',
        Currency: calc.currency,
        'Primary Result': Number(calc.result.totalClientQuotation.toFixed(2)),
        'Secondary Metric': `Net Earnings: ${calc.result.estimatedFreelancerEarnings.toFixed(2)}`,
        'Monthly Expenses': Number(calc.input.additionalExpenses.toFixed(2)),
        'Tax Reserve %': calc.input.platformCommissionPct + calc.input.paymentProcessingPct,
        'Billable Hours/Yr': calc.input.estimatedHours,
        'Updated At': formatDateTimeDisplay(calc.updatedAt),
      };
    }
    return {
      Name: calc.name,
      Type: 'Income & Expense',
      Currency: calc.currency,
      'Primary Result': Number(calc.result.netIncomeAnnual.toFixed(2)),
      'Secondary Metric': `Annual Expenses: ${calc.result.annualExpenses.toFixed(2)}`,
      'Monthly Expenses': Number(calc.result.monthlyRecurringExpenses.toFixed(2)),
      'Tax Reserve %': calc.input.taxReservePct,
      'Billable Hours/Yr': 0,
      'Updated At': formatDateTimeDisplay(calc.updatedAt),
    };
  });
}

export function exportCalculationsToExcel(
  calculations: SavedCalculation[],
  expenses: ExpenseItem[] = [],
  incomes: IncomeEntry[] = []
): void {
  const wb = XLSX.utils.book_new();

  const calcRows = buildCalculationsExportRows(calculations);
  const calcSheet = XLSX.utils.json_to_sheet(
    calcRows.length > 0 ? calcRows : [{ Notice: 'No saved calculations yet.' }]
  );
  XLSX.utils.book_append_sheet(wb, calcSheet, 'Saved Calculations');

  if (expenses.length > 0) {
    const expenseSheet = XLSX.utils.json_to_sheet(
      expenses.map((e) => ({
        Name: e.name,
        Category: e.category,
        Frequency: e.frequency,
        Amount: e.amount,
        Date: e.date,
        Notes: e.notes ?? '',
      }))
    );
    XLSX.utils.book_append_sheet(wb, expenseSheet, 'Expenses');
  }

  if (incomes.length > 0) {
    const incomeSheet = XLSX.utils.json_to_sheet(
      incomes.map((i) => ({
        Source: i.source,
        Category: i.category ?? '',
        Amount: i.amount,
        Date: i.date,
        Notes: i.notes ?? '',
      }))
    );
    XLSX.utils.book_append_sheet(wb, incomeSheet, 'Income');
  }

  XLSX.writeFile(wb, `freelance-calculations-${format(new Date(), 'yyyy-MM-dd')}.xlsx`);
}

export function generateCsvContent(calculations: SavedCalculation[]): string {
  const rows = buildCalculationsExportRows(calculations);
  if (rows.length === 0) {
    return '"Notice"\n"No saved calculations available"';
  }
  const headers = Object.keys(rows[0]);
  const headerLine = headers.map((h) => sanitizeCsvCell(h)).join(',');
  const dataLines = rows.map((row) =>
    headers.map((h) => sanitizeCsvCell(row[h])).join(',')
  );
  return [headerLine, ...dataLines].join('\n');
}

export function exportCalculationsToCsv(calculations: SavedCalculation[]): void {
  const csv = generateCsvContent(calculations);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, `freelance-calculations-${format(new Date(), 'yyyy-MM-dd')}.csv`);
}

export function formatQuotationPlainText(
  input: ProjectPricingInput,
  result: ProjectPricingResult,
  currency: CurrencyCode,
  settings?: AppSettings
): string {
  const lines = [
    `PROJECT QUOTATION`,
    `=================`,
    `Project: ${input.projectName || 'Untitled Project'}`,
    `Category: ${input.projectCategory}`,
    input.clientName ? `Client: ${input.clientName}` : null,
    `Estimated Delivery: ${input.deliveryDays} day(s)`,
    `Estimated Hours: ${input.estimatedHours} hrs`,
    `Complexity: ${input.complexity.toUpperCase()} (${input.complexityMultiplier}x)`,
    `Revisions Included: ${input.numberOfRevisions}`,
    ``,
    `PRICING BREAKDOWN (${currency})`,
    `-----------------`,
    `Base Project Price: ${formatCurrency(result.baseProjectPrice, currency)}`,
    result.complexityAdjustment > 0
      ? `Complexity Adjustment: ${formatCurrency(result.complexityAdjustment, currency)}`
      : null,
    result.revisionCharges > 0
      ? `Revision Charges: ${formatCurrency(result.revisionCharges, currency)}`
      : null,
    result.urgentDeliveryCharge > 0
      ? `Urgent Delivery Surcharge (${input.urgentDeliveryPct}%): ${formatCurrency(result.urgentDeliveryCharge, currency)}`
      : null,
    result.scopeCreepBuffer > 0
      ? `Scope Creep Buffer (${input.scopeCreepBufferPct}%): ${formatCurrency(result.scopeCreepBuffer, currency)}`
      : null,
    result.additionalExpenses > 0
      ? `Additional Expenses: ${formatCurrency(result.additionalExpenses, currency)}`
      : null,
    ``,
    `TOTAL CLIENT QUOTATION: ${formatCurrency(result.totalClientQuotation, currency)}`,
    settings?.quotationFooterNote ? `\nNotes: ${settings.quotationFooterNote}` : null,
  ].filter(Boolean);

  return lines.join('\n');
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
