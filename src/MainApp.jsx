import React, { useState, useEffect, Suspense, lazy } from 'react';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import ErrorBoundary from './components/ErrorBoundary';
import TourModal from './components/TourModal';
import Toast from './components/Toast';
import ConfirmModal from './components/ConfirmModal';

const DashboardView = lazy(() => import('./views/DashboardView'));
const InvestView = lazy(() => import('./views/InvestView'));
const BudgetView = lazy(() => import('./views/BudgetView'));
const TaxView = lazy(() => import('./views/TaxView'));
const GrowView = lazy(() => import('./views/GrowView'));
const DebtView = lazy(() => import('./views/DebtView'));

const ASSETS = [
  { key: 'savings', name: 'High-Yield Savings', risk: 'Low', color: '#3b82f6', meanMonthly: 0.0035, vol: 0.002 },
  { key: 'etf', name: 'Mutual Funds / ETFs', risk: 'Moderate', color: '#eab308', meanMonthly: 0.008, vol: 0.035 },
  { key: 'stocks', name: 'Blue-Chip Stocks', risk: 'High', color: '#f97316', meanMonthly: 0.011, vol: 0.07 },
  { key: 'crypto', name: 'Volatile Crypto', risk: 'Extreme', color: '#a855f7', meanMonthly: 0.02, vol: 0.22 },
];
const INCOME_FIELDS = [
  { key: 'salary', label: 'Monthly Salary', default: 4500 },
  { key: 'sideHustle', label: 'Side Hustle', default: 600 },
];
const EXPENSE_FIELDS = [
  { key: 'rent', label: 'Rent / Mortgage', type: 'needs', default: 1500 },
  { key: 'groceries', label: 'Groceries', type: 'needs', default: 500 },
  { key: 'insurance', label: 'Insurance', type: 'needs', default: 250 },
  { key: 'utilities', label: 'Utilities', type: 'needs', default: 200 },
  { key: 'entertainment', label: 'Entertainment', type: 'wants', default: 400 },
  { key: 'dining', label: 'Dining Out', type: 'wants', default: 300 },
];
const DEDUCTIONS = [
  { key: 'std', label: 'Standard Deduction', amount: 50000, fixed: true, checked: true },
  { key: '80c', label: '80C (PPF/ELSS/EPF)', amount: 150000 },
  { key: '80d', label: '80D Health Premium', amount: 25000 },
  { key: 'nps', label: '80CCD(1B) NPS', amount: 50000 },
];

function defaultState() {
  const alloc = {}; ASSETS.forEach(a => alloc[a.key] = 0);
  const income = {}; INCOME_FIELDS.forEach(f => income[f.key] = f.default);
  const expenses = {}; EXPENSE_FIELDS.forEach(f => expenses[f.key] = f.default);
  const ded = {}; DEDUCTIONS.forEach(d => ded[d.key] = !!d.checked);
  return {
    theme: 'dark',
    currency: 'INR',
    invest: {
      startBudget: 10000,
      month: 0,
      alloc,
      values: null,
      history: [{ month: 0, total: 10000, byAsset: null }],
      started: false,
    },
    budget: { income, expenses },
    tax: { income: 1200000, deductions: ded },
    grow: {
      a: { principal: 1000, monthly: 300, rate: 7, years: 20 },
      b: { principal: 1000, monthly: 500, rate: 7, years: 20 },
      compare: false,
    },
    goal: { target: 50000, years: 5, current: 2000, rate: 6 },
    debt: { balance: 15000, apr: 19, payment: 400, extra: 100 },
    introDismissed: false,
    tourSeen: false,
  };
}

const MainApp = ({ user, onLogout }) => {
  const [currentView, setCurrentView] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [appState, setAppState] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('finsim_state'));
      if (saved && saved.invest) {
        const d = defaultState();
        const merged = { ...d, ...saved };
        merged.invest = { ...d.invest, ...saved.invest };
        merged.budget = { ...d.budget, ...saved.budget };
        merged.tax = { ...d.tax, ...saved.tax };
        merged.grow = { ...d.grow, ...saved.grow };
        merged.grow.a = { ...d.grow.a, ...(saved.grow?.a || {}) };
        merged.grow.b = { ...d.grow.b, ...(saved.grow?.b || {}) };
        merged.goal = { ...d.goal, ...saved.goal };
        merged.debt = { ...d.debt, ...saved.debt };
        return merged;
      }
    } catch (e) {}
    return defaultState();
  });

  // Rates logic
  const [rates, setRates] = useState({ USD: 1 });

  useEffect(() => {
    const fetchRates = async () => {
      try {
        const cache = JSON.parse(localStorage.getItem('finsim_rates'));
        if (cache && cache.rates && (Date.now() - cache.ts) < 3600000) {
          setRates(cache.rates);
          return;
        }
        const res = await fetch('https://open.er-api.com/v6/latest/USD');
        const data = await res.json();
        if (data && data.rates && data.rates.EUR) {
          setRates(data.rates);
          localStorage.setItem('finsim_rates', JSON.stringify({ rates: data.rates, ts: Date.now() }));
        }
      } catch (e) {
        // use default USD = 1
      }
    };
    fetchRates();
  }, []);

  useEffect(() => {
    localStorage.setItem('finsim_state', JSON.stringify(appState));
    if (appState.theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [appState]);

  useEffect(() => {
    if (window.lucide) {
      window.lucide.createIcons();
    }
  });

  useEffect(() => {
    if (!appState.tourSeen) {
      setTourOpen(true);
    }
  }, [appState.tourSeen]);

  const closeTour = () => {
    setTourOpen(false);
    updateState({ tourSeen: true });
  };

  const updateState = (updater) => {
    setAppState(prev => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      return { ...prev, ...next };
    });
  };

  const handleReset = () => {
    setConfirmResetOpen(true);
  };

  const confirmReset = () => {
    setAppState(defaultState());
    setConfirmResetOpen(false);
  };

  const handleViewChange = (view) => {
    setCurrentView(view);
    setSidebarOpen(false);
  };

  return (
    <div className="flex min-h-screen relative">
      <Header 
        onMenuClick={() => setSidebarOpen(!sidebarOpen)} 
      />
      
      <Sidebar 
        currentView={currentView}
        onViewChange={handleViewChange}
        user={user}
        onLogout={onLogout}
        theme={appState.theme}
        currency={appState.currency}
        onThemeToggle={() => updateState(s => ({ theme: s.theme === 'dark' ? 'light' : 'dark' }))}
        onCurrencyChange={(c) => updateState({ currency: c })}
        onReset={handleReset}
        isOpen={sidebarOpen}
      />

      {sidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black/50 lg:hidden" 
          onClick={() => setSidebarOpen(false)}
        ></div>
      )}

      <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-10 py-6 lg:py-10 max-w-[1600px] mx-auto w-full pt-20 lg:pt-10">
        <ErrorBoundary>
          <Suspense fallback={<div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div></div>}>
            {currentView === 'dashboard' && <DashboardView appState={appState} rates={rates} updateState={updateState} onViewChange={handleViewChange} onOpenTour={() => setTourOpen(true)} />}
            {currentView === 'invest' && <InvestView appState={appState} rates={rates} updateState={updateState} />}
            {currentView === 'budget' && <BudgetView appState={appState} rates={rates} updateState={updateState} />}
            {currentView === 'tax' && <TaxView appState={appState} rates={rates} updateState={updateState} />}
            {currentView === 'grow' && <GrowView appState={appState} rates={rates} updateState={updateState} />}
            {currentView === 'debt' && <DebtView appState={appState} rates={rates} updateState={updateState} />}
          </Suspense>
        </ErrorBoundary>
      </main>

      <TourModal isOpen={tourOpen} onClose={closeTour} />
      <Toast />
      <ConfirmModal 
        isOpen={confirmResetOpen}
        title="Reset all progress?"
        message="Are you sure you want to completely reset the application? This cannot be undone."
        onConfirm={confirmReset}
        onCancel={() => setConfirmResetOpen(false)}
        confirmText="Reset"
        isDanger={true}
      />
    </div>
  );
};

export default MainApp;
