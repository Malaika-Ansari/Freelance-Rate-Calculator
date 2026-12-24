import React, { useState } from 'react';
import {
  LayoutDashboard,
  Clock,
  Briefcase,
  Wallet,
  BarChart3,
  History,
  Settings,
  Menu,
  X,
  Sun,
  Moon,
  Calculator,
  ChevronRight,
} from 'lucide-react';
import type { CurrencyCode, PageId } from '../../types';
import { useApp } from '../../context/AppContext';
import { CURRENCY_LIST } from '../../utils/currency';
import { ToastContainer } from '../ui/Primitives';

interface NavItem {
  id: PageId;
  label: string;
  shortDesc: string;
  icon: React.FC<{ className?: string }>;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', shortDesc: 'Executive overview', icon: LayoutDashboard },
  { id: 'hourly', label: 'Hourly Rate Calculator', shortDesc: 'Target income to rate', icon: Clock },
  { id: 'project', label: 'Project Pricing', shortDesc: 'Quotes & surcharges', icon: Briefcase },
  { id: 'income-expenses', label: 'Income & Expenses', shortDesc: 'Ledger & tax reserve', icon: Wallet },
  { id: 'analytics', label: 'Financial Analytics', shortDesc: 'Interactive charts', icon: BarChart3 },
  { id: 'saved', label: 'Saved Calculations', shortDesc: 'History & exports', icon: History },
  { id: 'settings', label: 'Settings', shortDesc: 'Defaults & theme', icon: Settings },
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    activePage,
    setActivePage,
    settings,
    setCurrency,
    toggleTheme,
    savedCalculations,
    toasts,
    dismissToast,
  } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const currentNav = NAV_ITEMS.find((n) => n.id === activePage) ?? NAV_ITEMS[0];

  const handleNavClick = (id: PageId) => {
    setActivePage(id);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#0b1426] text-white border-r border-slate-800/80">
      {/* Brand */}
      <div className="px-5 py-5 border-b border-slate-800/80 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => handleNavClick('dashboard')}
          className="flex items-center gap-3 text-left cursor-pointer group"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-700 flex items-center justify-center shadow-lg shadow-blue-950/50 group-hover:scale-105 transition-transform">
            <Calculator className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold tracking-tight text-white leading-tight">
              Freelance Rate
            </div>
            <div className="text-[11px] font-medium text-blue-300/90 tracking-wide uppercase">
              Calculator Pro
            </div>
          </div>
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Main navigation">
        <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-widest text-slate-400/80">
          Workspace
        </p>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all duration-150 cursor-pointer group ${
                isActive
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-950/50'
                  : 'text-slate-300 hover:bg-slate-800/75 hover:text-white'
              }`}
            >
              <Icon
                className={`w-4.5 h-4.5 shrink-0 ${
                  isActive ? 'text-white' : 'text-slate-400 group-hover:text-blue-300'
                }`}
              />
              <div className="flex-1 min-w-0">
                <div className="text-[13px] font-medium truncate">{item.label}</div>
              </div>
              {item.id === 'saved' && savedCalculations.length > 0 && (
                <span
                  className={`px-1.5 py-0.5 text-[10px] font-bold rounded-full tabular-nums ${
                    isActive ? 'bg-white/20 text-white' : 'bg-blue-500/20 text-blue-300'
                  }`}
                >
                  {savedCalculations.length}
                </span>
              )}
              {isActive && <ChevronRight className="w-3.5 h-3.5 text-blue-100 shrink-0" />}
            </button>
          );
        })}
      </nav>

      {/* Bottom Utility Strip */}
      <div className="p-4 border-t border-slate-800/80 space-y-3">
        <div className="rounded-xl bg-slate-900/70 border border-slate-800 px-3 py-2.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Precision Engine
          </div>
          <div className="mt-0.5 flex items-center justify-between">
            <span className="text-xs font-medium text-emerald-400">Decimal.js · 28-digit</span>
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          </div>
        </div>
        <div className="text-[11px] text-slate-400/80 text-center">
          Data stored locally in your browser
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[var(--bg-app)] text-[var(--text-primary)]">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:block w-64 shrink-0 sticky top-0 h-screen z-30">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10 shadow-2xl">
            {SidebarContent}
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="no-print sticky top-0 z-20 backdrop-blur-md bg-[var(--bg-app)]/85 border-b border-[var(--border-subtle)]">
          <div className="px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden p-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] cursor-pointer"
                aria-label="Open menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h1 className="text-base sm:text-lg font-bold tracking-tight text-[var(--text-primary)] truncate">
                  {currentNav.label}
                </h1>
                <p className="hidden sm:block text-xs text-[var(--text-muted)] truncate">
                  {currentNav.shortDesc}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              {/* Currency Quick Selector */}
              <div className="flex items-center gap-1.5">
                <label htmlFor="header-currency" className="sr-only">
                  Currency
                </label>
                <select
                  id="header-currency"
                  value={settings.preferredCurrency}
                  onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                  className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-xs sm:text-sm font-semibold rounded-xl px-2.5 sm:px-3 py-2 cursor-pointer focus:outline-none focus:border-[var(--accent)]"
                >
                  {CURRENCY_LIST.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} ({c.symbol})
                    </option>
                  ))}
                </select>
              </div>

              {/* Theme Toggle */}
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={`Switch to ${settings.theme === 'dark' ? 'light' : 'dark'} mode`}
                title={`Switch to ${settings.theme === 'dark' ? 'light' : 'dark'} mode`}
                className="p-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                {settings.theme === 'dark' ? (
                  <Sun className="w-4.5 h-4.5 text-amber-400" />
                ) : (
                  <Moon className="w-4.5 h-4.5 text-slate-700" />
                )}
              </button>
            </div>
          </div>
        </header>

        {/* Main Page Content */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto">
          <div key={activePage} className="animate-fade-in">
            {children}
          </div>
        </main>
      </div>

      {/* Global Toast Notifications */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};
