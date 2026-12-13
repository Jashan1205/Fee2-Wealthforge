import { ASSETS, INCOME_FIELDS, EXPENSE_FIELDS, DEDUCTIONS } from './utils';

export function defaultState() {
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
    transactions: [],
    introDismissed: false,
    tourSeen: false,
  };
}

// Merge a saved state over the defaults so newly added fields never break old saves.
export function loadState(saved) {
  if (!saved || !saved.invest) return null;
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
