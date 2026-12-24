# Freelance Rate Calculator

A precision-engineered, responsive financial planning web application for freelancers. Built with **React**, **TypeScript**, **Vite**, **Tailwind CSS**, **Decimal.js**, **Math.js**, **Zod**, **Recharts**, **jsPDF**, **SheetJS (xlsx)**, and **LocalStorage**.

## Key Features

- **Dashboard**: Executive KPIs (recommended rate, monthly revenue target, expenses, billable hours), live allocation & cashflow charts, recent saved calculations, and quick actions.
- **Hourly Rate Calculator**: Income-to-rate model with monthly ↔ annual synchronization, utilization slider, taxes, platform/payment fees, separately displayed buffer impact, assumptions guide, copy/save/PDF export, and one-click sync to project pricing.
- **Project Pricing & Quotation Builder**: Project category selection, editable complexity multipliers, revisions allowance, urgent delivery surcharge, scope creep contingency, direct expenses, platform/payment fees, effective hourly rate, and printable/PDF/plain-text professional quotations.
- **Income & Expense Tracker**: Full CRUD ledger across 8 expense categories (`monthly`, `annual`, `one-time` frequencies) plus income logging, automatic tax reserve & savings target calculations, and one-click expense sync to the hourly rate calculator.
- **Financial Analytics**: Live Recharts visualizations built strictly from real application data (Income vs Expenses, 6-Month Revenue Trends, Expense Distribution, Project Earnings Comparison) with clean empty states.
- **Saved Calculations History**: Search, filter by type, view detailed breakdowns, edit in calculator, duplicate, rename, delete, export to Excel/CSV/PDF, and clear history with confirmation.
- **Multi-Currency & Live Exchange Rates**: Supports `USD`, `EUR`, `GBP`, `PKR`, `AED`, `SAR`, `CAD`, `AUD`, and `INR`. Optional live exchange rate lookup via ExchangeRate-API (`open.er-api.com`) with last-updated timestamp and graceful error handling (rates are never invented).
- **Settings & Themes**: Dark navy blue (default) and light mode, default working schedule/tax/fee parameters, quotation branding, and safe data reset confirmations.

## Mathematical Formulas (Decimal.js 28-Digit Precision)

All calculations run in centralized modules under `src/calculators/` — never inside UI components. Currency is rounded **only** at display/export time.

### 1. Hourly Rate Calculator (`src/calculators/hourlyRateCalculator.ts`)

```text
Total Annual Hours        = Working Weeks × Working Days × Working Hours
Billable Hours / Year     = Total Annual Hours × (Billable Utilization % / 100)
Annual Expenses           = Monthly Business Expenses × 12
Pre-Tax Income Needed     = Desired Annual Net Income / (1 − Tax Rate)
Base Gross Revenue        = (Annual Expenses + Pre-Tax Income Needed)
                            / (1 − Platform Fee Rate − Payment Fee Rate)
Additional Buffer Amount  = Base Gross Revenue × (Additional Buffer % / 100)
Total Gross Revenue       = Base Gross Revenue + Additional Buffer Amount
Recommended Hourly Rate   = Total Gross Revenue / Billable Hours / Year
Weekly Rate               = Total Gross Revenue / Working Weeks
Daily Rate                = Weekly Rate / Working Days
Monthly Revenue Target    = Total Gross Revenue / 12
```

**Verification check (0% buffer):**

```text
Gross Revenue − Platform Fees − Payment Fees − Annual Expenses − Taxes === Desired Annual Net Income
```

### 2. Project Pricing Calculator (`src/calculators/projectPricingCalculator.ts`)

```text
Base Project Price        = Estimated Hours × Hourly Rate
Complexity Adjustment     = Base Project Price × (Complexity Multiplier − 1)
Revision Charges          = Number of Revisions × Cost per Revision
Subtotal                  = Base Project Price + Complexity Adjustment + Revision Charges
Urgent Delivery Charge    = Subtotal × (Urgent Surcharge % / 100)
Scope Creep Buffer        = Subtotal × (Scope Creep Buffer % / 100)
Total Client Quotation    = Subtotal + Urgent Charge + Scope Buffer + Additional Expenses
Platform & Payment Fees   = Total Client Quotation × (Platform Fee % + Payment Fee %)
Estimated Net Earnings    = Total Client Quotation − Total Fees − Additional Expenses
Effective Hourly Rate     = Estimated Net Earnings / Estimated Hours
```

## Project Structure

```text
src/
  calculators/
    hourlyRateCalculator.ts
    projectPricingCalculator.ts
    incomeExpenseCalculator.ts
    financialAnalytics.ts
  components/
    layout/AppShell.tsx
    ui/Primitives.tsx
    ui/QuotationModal.tsx
  context/AppContext.tsx
  pages/
    DashboardPage.tsx
    HourlyRatePage.tsx
    ProjectPricingPage.tsx
    IncomeExpensesPage.tsx
    AnalyticsPage.tsx
    SavedCalculationsPage.tsx
    SettingsPage.tsx
  services/
    storage.ts
    exportService.ts
    exchangeRateService.ts
  utils/
    calculations.ts
    currency.ts
    formatting.ts
    validation.ts
  types/index.ts
  tests/calculations.test.ts
```

## Installation & Running

```bash
npm install
npm run dev      # Start local Vite development server
npm run test     # Run Vitest unit test suite
npm run build    # Type-check with tsc and build production bundle
npm run preview  # Preview the production build locally
```

## Privacy & Data Persistence

All user settings, drafts, expenses, income entries, and saved calculation history are stored exclusively in the browser's `LocalStorage`. No API keys are used or exposed.
