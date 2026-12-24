import type { CurrencyCode, ExchangeRatesData } from '../types';
import { CURRENCY_LIST } from '../utils/currency';
import { loadExchangeRates, saveExchangeRates } from './storage';

const API_URL = 'https://open.er-api.com/v6/latest';

/**
 * Fetch verified live exchange rates from ExchangeRate-API (no API key required).
 * Never invents fallback rates — returns cached data or throws a clear error on failure.
 */
export async function fetchLiveExchangeRates(
  base: CurrencyCode = 'USD'
): Promise<ExchangeRatesData> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(`${API_URL}/${base}`, {
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Exchange rate server responded with status ${response.status}.`);
    }

    const json = (await response.json()) as {
      result?: string;
      base_code?: CurrencyCode;
      time_last_update_utc?: string;
      rates?: Record<string, number>;
    };

    if (json.result !== 'success' || !json.rates) {
      throw new Error('Exchange rate API returned an invalid response format.');
    }

    const supportedRates: Partial<Record<CurrencyCode, number>> = {};
    for (const currency of CURRENCY_LIST) {
      const rate = json.rates[currency.code];
      if (typeof rate === 'number' && Number.isFinite(rate) && rate > 0) {
        supportedRates[currency.code] = rate;
      }
    }

    const data: ExchangeRatesData = {
      base: json.base_code ?? base,
      rates: supportedRates,
      lastUpdated: json.time_last_update_utc
        ? new Date(json.time_last_update_utc).toISOString()
        : new Date().toISOString(),
      source: 'ExchangeRate-API (open.er-api.com)',
    };

    saveExchangeRates(data);
    return data;
  } catch (err) {
    const cached = loadExchangeRates();
    const message =
      err instanceof Error && err.name === 'AbortError'
        ? 'Request timed out while fetching exchange rates.'
        : err instanceof Error
          ? err.message
          : 'Unable to reach exchange rate service.';

    if (cached && cached.base === base) {
      throw new Error(`${message} Showing previously cached rates.`);
    }
    throw new Error(message);
  } finally {
    clearTimeout(timeout);
  }
}
