import Decimal from 'decimal.js';

// Configure high precision globally for all financial calculations
Decimal.set({
  precision: 28,
  rounding: Decimal.ROUND_HALF_UP,
});

export const MAX_SAFE_FINANCIAL_VALUE = new Decimal('1e12'); // 1 trillion cap for safe arithmetic

/**
 * Safely convert any user input (number, string, null, undefined) into a Decimal.
 * Never throws and never returns NaN/Infinity.
 */
export function toDecimal(value: unknown, fallback: Decimal.Value = 0): Decimal {
  if (value === null || value === undefined || value === '') {
    return new Decimal(fallback);
  }
  if (value instanceof Decimal) {
    return value.isFinite() ? value : new Decimal(fallback);
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return new Decimal(fallback);
    return new Decimal(value);
  }
  if (typeof value === 'string') {
    const cleaned = value.trim().replace(/,/g, '');
    if (cleaned === '') return new Decimal(fallback);
    try {
      const dec = new Decimal(cleaned);
      return dec.isFinite() ? dec : new Decimal(fallback);
    } catch {
      return new Decimal(fallback);
    }
  }
  return new Decimal(fallback);
}

/**
 * Convert Decimal to a finite JS number safely for chart rendering and UI state.
 */
export function toSafeNumber(value: Decimal): number {
  if (!value.isFinite()) return 0;
  const num = value.toNumber();
  return Number.isFinite(num) ? num : 0;
}

/**
 * Round a Decimal value for display or document generation only (never mid-calculation).
 */
export function roundForDisplay(value: Decimal.Value, decimals = 2): Decimal {
  return toDecimal(value).toDecimalPlaces(decimals, Decimal.ROUND_HALF_UP);
}

/**
 * Safe division returning fallback if denominator is zero or non-finite.
 */
export function safeDivide(
  numerator: Decimal,
  denominator: Decimal,
  fallback: Decimal.Value = 0
): Decimal {
  if (!numerator.isFinite() || !denominator.isFinite() || denominator.isZero()) {
    return new Decimal(fallback);
  }
  const result = numerator.div(denominator);
  return result.isFinite() ? result : new Decimal(fallback);
}

/**
 * Clamp a Decimal strictly between min and max.
 */
export function clampDecimal(value: Decimal, min: Decimal.Value, max: Decimal.Value): Decimal {
  const minD = new Decimal(min);
  const maxD = new Decimal(max);
  if (value.lt(minD)) return minD;
  if (value.gt(maxD)) return maxD;
  return value;
}

/**
 * Check if a numeric input exceeds the safe financial bound.
 */
export function isWithinSafeRange(value: Decimal): boolean {
  return value.isFinite() && value.abs().lte(MAX_SAFE_FINANCIAL_VALUE);
}

/**
 * Generate a unique ID using crypto when available.
 */
export function generateId(prefix = 'calc'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}
