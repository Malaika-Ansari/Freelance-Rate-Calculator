import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { AppShell } from './components/layout/AppShell';
import { DashboardPage } from './pages/DashboardPage';
import { HourlyRatePage } from './pages/HourlyRatePage';
import { ProjectPricingPage } from './pages/ProjectPricingPage';
import { IncomeExpensesPage } from './pages/IncomeExpensesPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { SavedCalculationsPage } from './pages/SavedCalculationsPage';
import { SettingsPage } from './pages/SettingsPage';

const PageRouter: React.FC = () => {
  const { activePage } = useApp();

  switch (activePage) {
    case 'dashboard':
      return <DashboardPage />;
    case 'hourly':
      return <HourlyRatePage />;
    case 'project':
      return <ProjectPricingPage />;
    case 'income-expenses':
      return <IncomeExpensesPage />;
    case 'analytics':
      return <AnalyticsPage />;
    case 'saved':
      return <SavedCalculationsPage />;
    case 'settings':
      return <SettingsPage />;
    default:
      return <DashboardPage />;
  }
};

export function App() {
  return (
    <AppProvider>
      <AppShell>
        <PageRouter />
      </AppShell>
    </AppProvider>
  );
}

export default App;
