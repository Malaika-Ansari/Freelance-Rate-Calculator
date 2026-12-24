import Decimal from 'decimal.js';
import type { CurrencyCode, CurrencyInfo, ExchangeRatesData } from '../types';
import { roundForDisplay, toDecimal } from './calculations';

export const CURRENCIES: Record<CurrencyCode, CurrencyInfo> = {
  USD: { code: 'USD', name: 'US Dollar', symbol: '$', locale: 'en-US', decimals: 2 },
  EUR: { code: 'EUR', name: 'Euro', symbol: '€', locale: 'en-IE', decimals: 2 },
  GBP: { code: 'GBP', name: 'British Pound', symbol: '£', locale: 'en-GB', decimals: 2 },
  PKR: { code: 'PKR', name: 'Pakistani Rupee', symbol: 'Rs', locale: 'en-PK', decimals: 2 },
  AED: { code: 'AED', name: 'UAE Dirham', symbol: 'AED', locale: 'en-AE', decimals: 2 },
  SAR: { code: 'SAR', name: 'Saudi Riyal', symbol: 'SAR', locale: 'en-SA', decimals: 2 },
  CAD: { code: 'CAD', name: 'Canadian Dollar', symbol: 'CA$', locale: 'en-CA', decimals: 2 },
  AUD: { code: 'AUD', name: 'Australian Dollar', symbol: 'A$', locale: 'en-AU', decimals: 2 },
  INR: { code: 'INR', name: 'Indian Rupee', symbol: '₹', locale: 'en-IN', decimals: 2 },
};

export const CURRENCY_LIST: CurrencyInfo[] = Object.values(CURRENCIES);

export function getCurrencyInfo(code: CurrencyCode): CurrencyInfo {
  return CURRENCIES[code] ?? CURRENCIES.USD;
}

/**
 * Format a numeric or Decimal value as a currency string.
 * Rounds only at display time. Never returns NaN or Infinity.
 */
export function formatCurrency(
  value: Decimal.Value | null | undefined,
  currency: CurrencyCode = 'USD',
  options?: { compact?: boolean; decimals?: number; showCode?: boolean }
): string {
  const info = getCurrencyInfo(currency);
  const dec = toDecimal(value, 0);
  const decimals = options?.decimals ?? info.decimals;
  const rounded = roundForDisplay(dec, decimals);
  const num = rounded.toNumber();

  if (!Number.isFinite(num)) {
    return `${info.symbol} 0.00`;
  }

  try {
    const formatter = new Intl.NumberFormat(info.locale, {
      style: 'currency',
      currency: info.code,
      currencyDisplay: 'narrowSymbol',
      minimumFractionDigits: options?.compact ? 0 : decimals,
      maximumFractionDigits: options?.compact ? 1 : decimals,
      notation: options?.compact ? 'compact' : 'standard',
    });
    const formatted = formatter.format(num);
    return options?.showCode && !formatted.includes(info.code)
      ? `${formatted} ${info.code}`
      : formatted;
  } catch {
    const fixed = Math.abs(num).toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
    return num < 0 ? `-${info.symbol}${fixed}` : `${info.symbol}${fixed}`;
  }
}

/**
 * Convert an amount strictly using verified live exchange rates.
 * Returns null if no verified rate is available (never invents rates).
 */
export function convertCurrency(
  amount: Decimal.Value,
  from: CurrencyCode,
  to: CurrencyCode,
  ratesData: ExchangeRatesData | null
): Decimal | null {
  if (from === to) return toDecimal(amount);
  if (!ratesData || !ratesData.rates) return null;

  const base = ratesData.base;
  const fromRate = from === base ? new Decimal(1) : ratesData.rates[from] ? new Decimal(ratesData.rates[from]!) : null;
  const toRate = to === base ? new Decimal(1) : ratesData.rates[to] ? new Decimal(ratesData.rates[to]!) : null;

  if (!fromRate || !toRate || fromRate.lte(0) || toRate.lte(0)) {
    return null;
  }

  return toDecimal(amount).div(fromRate).mul(toRate);
}
