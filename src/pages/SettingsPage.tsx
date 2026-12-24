import React, { useState } from 'react';
import {
  Sun,
  Moon,
  RefreshCw,
  RotateCcw,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Globe,
  Building2,
  Sliders,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { CurrencyCode } from '../types';
import { CURRENCY_LIST, convertCurrency, formatCurrency } from '../utils/currency';
import { formatDateTimeDisplay } from '../utils/formatting';
import { Button, Card, ConfirmModal, FormField } from '../components/ui/Primitives';

export const SettingsPage: React.FC = () => {
  const {
    settings,
    updateSettings,
    setCurrency,
    toggleTheme,
    resetSettingsOnly,
    resetAllData,
    exchangeRates,
    ratesLoading,
    ratesError,
    refreshExchangeRates,
    hourlyResult,
    notify,
  } = useApp();

  const [confirmResetSettings, setConfirmResetSettings] = useState(false);
  const [confirmResetAll, setConfirmResetAll] = useState(false);
  const [previewTargetCurrency, setPreviewTargetCurrency] = useState<CurrencyCode>(
    settings.preferredCurrency === 'USD' ? 'EUR' : 'USD'
  );

  const convertedHourly = React.useMemo(() => {
    if (!hourlyResult.isValid || !exchangeRates) return null;
    return convertCurrency(
      hourlyResult.recommendedHourlyRate,
      settings.preferredCurrency,
      previewTargetCurrency,
      exchangeRates
    );
  }, [exchangeRates, hourlyResult, previewTargetCurrency, settings.preferredCurrency]);

  const handleSaveNotify = () => {
    notify('success', 'Settings saved', 'Preferences are stored automatically in LocalStorage.');
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-lg font-bold text-[var(--text-primary)]">
          Application Settings
        </h2>
        <p className="text-xs text-[var(--text-muted)]">
          Configure currency, default calculation assumptions, appearance, and quotation branding.
        </p>
      </div>

      {/* Appearance & Currency */}
      <Card>
        <div className="flex items-center gap-2 mb-4">
          <Globe className="w-4 h-4 text-blue-400" />
          <h3 className="text-sm font-bold text-[var(--text-primary)]">
            Currency & Appearance
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <FormField
            label="Preferred Currency"
            htmlFor="settings-currency"
            tooltip="Changing the currency updates symbols & formatting everywhere. Internal math remains precise; no exchange rates are assumed."
          >
            <select
              id="settings-currency"
              className="input-field cursor-pointer"
              value={settings.preferredCurrency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
            >
              {CURRENCY_LIST.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} — {c.name} ({c.symbol})
                </option>
              ))}
            </select>
          </FormField>

          <FormField label="Theme Mode" htmlFor="theme-toggle-btn">
            <div className="flex items-center gap-2.5">
              <button
                id="theme-toggle-btn"
                type="button"
                onClick={toggleTheme}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-hover)] text-sm font-semibold text-[var(--text-primary)] cursor-pointer transition-colors"
              >
                {settings.theme === 'dark' ? (
                  <>
                    <Moon className="w-4 h-4 text-blue-400" /> Dark Navy Mode
                  </>
                ) : (
                  <>
                    <Sun className="w-4 h-4 text-amber-500" /> Light Mode
                  </>
                )}
              </button>
            </div>
          </FormField>
        </div>

        {/* Live Exchange Rate Converter (verified API only) */}
        <div className="mt-5 pt-5 border-t border-[var(--border-subtle)] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-xs font-bold text-[var(--text-primary)]">
                Live Exchange Rate Reference
              </h4>
              <p className="text-[11px] text-[var(--text-muted)]">
                Uses ExchangeRate-API (open.er-api.com). Rates are never invented if offline.
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              icon={<RefreshCw className={`w-3.5 h-3.5 ${ratesLoading ? 'animate-spin' : ''}`} />}
              onClick={() => refreshExchangeRates(settings.preferredCurrency)}
              disabled={ratesLoading}
            >
              {ratesLoading ? 'Fetching...' : 'Update Live Rates'}
            </Button>
          </div>

          {ratesError && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{ratesError}</span>
            </div>
          )}

          {exchangeRates ? (
            <div className="surface-elevated rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1 text-xs">
                <div className="flex items-center gap-1.5 text-emerald-400 font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Base: {exchangeRates.base} · Updated {formatDateTimeDisplay(exchangeRates.lastUpdated)}
                </div>
                <div className="text-[11px] text-[var(--text-muted)]">
                  Source: {exchangeRates.source}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={previewTargetCurrency}
                  onChange={(e) => setPreviewTargetCurrency(e.target.value as CurrencyCode)}
                  className="input-field !w-auto cursor-pointer text-xs"
                  aria-label="Preview conversion currency"
                >
                  {CURRENCY_LIST.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code}
                    </option>
                  ))}
                </select>
                <div className="text-sm font-bold font-mono-num text-[var(--text-primary)] whitespace-nowrap">
                  {convertedHourly
                    ? `${formatCurrency(convertedHourly.toNumber(), previewTargetCurrency)}/hr`
                    : 'Base mismatch'}
                </div>
              </div>
            </div>
          ) : (
            <p className="text-xs text-[var(--text-muted)] italic">
              No exchange rates fetched yet. Click &ldquo;Update Live Rates&rdquo; to preview converted rates.
            </p>
          )}
        </div>
      </Card>

      {/* Default Calculator Assumptions */}
      <Card>
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-blue-400" />
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              Default Calculator Parameters
            </h3>
          </div>
          <Button variant="ghost" size="sm" onClick={handleSaveNotify}>
            Verify Saved
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          <FormField label="Default Working Hours / Day" htmlFor="def-hours">
            <input
              id="def-hours"
              type="number"
              min="0.5"
              max="24"
              step="0.5"
              className="input-field font-mono-num"
              value={settings.defaultWorkingHours}
              onChange={(e) =>
                updateSettings({
                  defaultWorkingHours: Math.min(24, Math.max(0.5, Number(e.target.value) || 0.5)),
                })
              }
            />
          </FormField>

          <FormField label="Default Working Days / Week" htmlFor="def-days">
            <input
              id="def-days"
              type="number"
              min="0.5"
              max="7"
              step="0.5"
              className="input-field font-mono-num"
              value={settings.defaultWorkingDays}
              onChange={(e) =>
                updateSettings({
                  defaultWorkingDays: Math.min(7, Math.max(0.5, Number(e.target.value) || 0.5)),
                })
              }
            />
          </FormField>

          <FormField label="Default Working Weeks / Year" htmlFor="def-weeks">
            <input
              id="def-weeks"
              type="number"
              min="1"
              max="52"
              step="1"
              className="input-field font-mono-num"
              value={settings.defaultWorkingWeeks}
              onChange={(e) =>
                updateSettings({
                  defaultWorkingWeeks: Math.min(52, Math.max(1, Number(e.target.value) || 1)),
                })
              }
            />
          </FormField>

          <FormField label="Default Tax Reserve (%)" htmlFor="def-tax">
            <input
              id="def-tax"
              type="number"
              min="0"
              max="99.9"
              step="0.5"
              className="input-field font-mono-num"
              value={settings.defaultTaxReservePct}
              onChange={(e) =>
                updateSettings({
                  defaultTaxReservePct: Math.min(99.9, Math.max(0, Number(e.target.value) || 0)),
                })
              }
            />
          </FormField>

          <FormField label="Default Platform Fee (%)" htmlFor="def-platform">
            <input
              id="def-platform"
              type="number"
              min="0"
              max="99.9"
              step="0.1"
              className="input-field font-mono-num"
              value={settings.defaultPlatformFeePct}
              onChange={(e) => {
                const maxAllowed = Math.max(0, Number((99.9 - settings.defaultPaymentFeePct).toFixed(1)));
                updateSettings({
                  defaultPlatformFeePct: Math.min(maxAllowed, Math.max(0, Number(e.target.value) || 0)),
                });
              }}
            />
          </FormField>

          <FormField label="Default Payment Fee (%)" htmlFor="def-payment">
            <input
              id="def-payment"
              type="number"
              min="0"
              max="99.9"
              step="0.1"
              className="input-field font-mono-num"
              value={settings.defaultPaymentFeePct}
              onChange={(e) => {
                const maxAllowed = Math.max(0, Number((99.9 - settings.defaultPlatformFeePct).toFixed(1)));
                updateSettings({
                  defaultPaymentFeePct: Math.min(maxAllowed, Math.max(0, Number(e.target.value) || 0)),
                });
              }}
            />
          </FormField>

          <FormField label="Default Billable Utilization (%)" htmlFor="def-util">
            <input
              id="def-util"
              type="number"
              min="1"
              max="100"
              step="1"
              className="input-field font-mono-num"
              value={settings.defaultBillableUtilizationPct}
              onChange={(e) =>
                updateSettings({
                  defaultBillableUtilizationPct: Math.min(
                    100,
                    Math.max(1, Number(e.target.value) || 1)
                  ),
                })
              }
            />
          </FormField>
        </div>
      </Card>

      {/* Business & Quotation Profile */}
      <Card>
        <div className="flex items-center gap-2 mb-4">
          <Building2 className="w-4 h-4 text-blue-400" />
          <h3 className="text-sm font-bold text-[var(--text-primary)]">
            Quotation & Report Branding
          </h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Your Name" htmlFor="set-name">
            <input
              id="set-name"
              type="text"
              className="input-field"
              value={settings.freelancerName}
              onChange={(e) => updateSettings({ freelancerName: e.target.value })}
              placeholder="e.g., Alex Morgan"
            />
          </FormField>
          <FormField label="Business / Studio Name" htmlFor="set-biz">
            <input
              id="set-biz"
              type="text"
              className="input-field"
              value={settings.businessName}
              onChange={(e) => updateSettings({ businessName: e.target.value })}
              placeholder="e.g., Morgan Digital LLC"
            />
          </FormField>
          <FormField label="Contact Email" htmlFor="set-email">
            <input
              id="set-email"
              type="email"
              className="input-field"
              value={settings.freelancerEmail}
              onChange={(e) => updateSettings({ freelancerEmail: e.target.value })}
              placeholder="hello@example.com"
            />
          </FormField>
          <div className="sm:col-span-2">
            <FormField label="Default Quotation Terms & Footer" htmlFor="set-footer">
              <textarea
                id="set-footer"
                className="input-field min-h-[76px]"
                value={settings.quotationFooterNote}
                onChange={(e) => updateSettings({ quotationFooterNote: e.target.value })}
              />
            </FormField>
          </div>
        </div>
      </Card>

      {/* Danger Zone */}
      <Card className="border-rose-500/30">
        <h3 className="text-sm font-bold text-rose-400 mb-1">Reset Data & Preferences</h3>
        <p className="text-xs text-[var(--text-muted)] mb-4">
          Actions below cannot be undone. Confirmations are required before anything is deleted.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button
            variant="secondary"
            size="sm"
            icon={<RotateCcw className="w-3.5 h-3.5" />}
            onClick={() => setConfirmResetSettings(true)}
          >
            Reset Settings Only
          </Button>
          <Button
            variant="danger"
            size="sm"
            icon={<Trash2 className="w-3.5 h-3.5" />}
            onClick={() => setConfirmResetAll(true)}
          >
            Reset All User Data
          </Button>
        </div>
      </Card>

      <ConfirmModal
        open={confirmResetSettings}
        title="Reset Settings to Defaults?"
        description="Your default working hours, tax reserve, fees, theme, and currency will reset. Saved calculations, expenses, and income will remain intact."
        confirmLabel="Reset Settings"
        danger={false}
        onConfirm={() => {
          resetSettingsOnly();
          setConfirmResetSettings(false);
        }}
        onCancel={() => setConfirmResetSettings(false)}
      />

      <ConfirmModal
        open={confirmResetAll}
        title="Reset ALL User Data?"
        description="This will permanently delete all saved calculations, expenses, income records, drafts, cached rates, and settings from LocalStorage."
        confirmLabel="Delete Everything"
        danger
        onConfirm={() => {
          resetAllData();
          setConfirmResetAll(false);
        }}
        onCancel={() => setConfirmResetAll(false)}
      />
    </div>
  );
};
