import Decimal from 'decimal.js';
import { format, parseISO, isValid } from 'date-fns';
import { roundForDisplay, toDecimal } from './calculations';

export function formatPercentage(
  value: Decimal.Value | null | undefined,
  decimals = 1
): string {
  const dec = toDecimal(value, 0);
  return `${roundForDisplay(dec, decimals).toFixed(decimals)}%`;
}

export function formatHours(
  value: Decimal.Value | null | undefined,
  decimals = 1
): string {
  const dec = toDecimal(value, 0);
  const rounded = roundForDisplay(dec, decimals);
  const num = rounded.toNumber();
  if (!Number.isFinite(num)) return '0 hrs';
  return `${num.toLocaleString('en-US', {
    minimumFractionDigits: num % 1 === 0 ? 0 : decimals,
    maximumFractionDigits: decimals,
  })} hrs`;
}

export function formatNumber(
  value: Decimal.Value | null | undefined,
  decimals = 2
): string {
  const dec = toDecimal(value, 0);
  const num = roundForDisplay(dec, decimals).toNumber();
  if (!Number.isFinite(num)) return '0';
  return num.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  });
}

export function formatDateDisplay(isoDate: string | Date | null | undefined, pattern = 'MMM dd, yyyy'): string {
  if (!isoDate) return '—';
  const date = typeof isoDate === 'string' ? parseISO(isoDate) : isoDate;
  if (!isValid(date)) return '—';
  return format(date, pattern);
}

export function formatDateTimeDisplay(isoDate: string | null | undefined): string {
  return formatDateDisplay(isoDate, 'MMM dd, yyyy · HH:mm');
}

export function sanitizeCsvCell(value: string | number | null | undefined): string {
  const str = String(value ?? '');
  const escaped = str.replace(/"/g, '""');
  return `"${escaped}"`;
}
