export const CURRENCIES = [
  { code: 'INR', symbol: '₹', name: 'Indian Rupee', locale: 'en-IN' },
  { code: 'USD', symbol: '$', name: 'US Dollar', locale: 'en-US' },
  { code: 'EUR', symbol: '€', name: 'Euro', locale: 'de-DE' },
  { code: 'GBP', symbol: '£', name: 'British Pound', locale: 'en-GB' },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen', locale: 'ja-JP' },
  { code: 'CAD', symbol: 'CA$', name: 'Canadian Dollar', locale: 'en-CA' },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar', locale: 'en-AU' },
];

export const ASSETS = [
  { key: 'savings', name: 'High-Yield Savings', risk: 'Low', color: '#3b82f6', meanMonthly: 0.0035, vol: 0.002 },
  { key: 'etf', name: 'Mutual Funds / ETFs', risk: 'Moderate', color: '#eab308', meanMonthly: 0.008, vol: 0.035 },
  { key: 'stocks', name: 'Blue-Chip Stocks', risk: 'High', color: '#f97316', meanMonthly: 0.011, vol: 0.07 },
  { key: 'crypto', name: 'Volatile Crypto', risk: 'Extreme', color: '#a855f7', meanMonthly: 0.02, vol: 0.22 },
];

export const INCOME_FIELDS = [
  { key: 'salary', label: 'Monthly Salary', default: 4500 },
  { key: 'sideHustle', label: 'Side Hustle', default: 600 },
];

export const EXPENSE_FIELDS = [
  { key: 'rent', label: 'Rent / Mortgage', type: 'needs', default: 1500 },
  { key: 'groceries', label: 'Groceries', type: 'needs', default: 500 },
  { key: 'insurance', label: 'Insurance', type: 'needs', default: 250 },
  { key: 'utilities', label: 'Utilities', type: 'needs', default: 200 },
  { key: 'entertainment', label: 'Entertainment', type: 'wants', default: 400 },
  { key: 'dining', label: 'Dining Out', type: 'wants', default: 300 },
];

export const DEDUCTIONS = [
  { key: 'std', label: 'Standard Deduction', amount: 50000, fixed: true, checked: true },
  { key: '80c', label: '80C (PPF/ELSS/EPF)', amount: 150000 },
  { key: '80d', label: '80D Health Premium', amount: 25000 },
  { key: 'nps', label: '80CCD(1B) NPS', amount: 50000 },
];

export function getCurrencyInfo(code) {
  return CURRENCIES.find(c => c.code === code) || CURRENCIES[0];
}

export function formatCurrency(usd, code, rates) {
  const info = getCurrencyInfo(code);
  const rate = rates[code] || 1;
  const converted = usd * rate;
  return info.symbol + Math.round(converted).toLocaleString(info.locale);
}

export function formatCurrencyK(usd, code, rates) {
  const info = getCurrencyInfo(code);
  const rate = rates[code] || 1;
  const converted = usd * rate;
  return info.symbol + (converted / 1000).toFixed(0) + 'k';
}

export function formatINR(v) {
  return '₹' + Math.round(v).toLocaleString('en-IN');
}

export function formatINRLakh(v) {
  return '₹' + (v / 100000).toFixed(0) + 'L';
}

export function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

export function budgetTotals(budgetState) {
  const income = Object.values(budgetState.income).reduce((s, v) => s + v, 0);
  let needs = 0, wants = 0;
  EXPENSE_FIELDS.forEach(f => {
    const v = budgetState.expenses[f.key] || 0;
    if (f.type === 'needs') needs += v; else wants += v;
  });
  const expenses = needs + wants;
  const savings = income - expenses;
  return { income, needs, wants, expenses, savings };
}

const BRACKETS = [
  { upTo: 250000, rate: 0.00 },
  { upTo: 500000, rate: 0.05 },
  { upTo: 1000000, rate: 0.20 },
  { upTo: Infinity, rate: 0.30 },
];

export function computeTax(taxState) {
  const gross = taxState.income;
  const totalDed = DEDUCTIONS.reduce((s, d) => s + (taxState.deductions[d.key] ? d.amount : 0), 0);
  const taxable = Math.max(0, gross - totalDed);
  let tax = 0, prev = 0, marginal = 0;
  const perBracket = [];
  for (const b of BRACKETS) {
    if (taxable > prev) {
      const inThis = Math.min(taxable, b.upTo) - prev;
      const t = inThis * b.rate;
      tax += t; marginal = b.rate;
      perBracket.push({ rate: b.rate, amount: inThis, tax: t, from: prev, to: Math.min(taxable, b.upTo) });
      prev = b.upTo;
    } else break;
  }
  const effective = gross > 0 ? (tax / gross) * 100 : 0;
  return { totalDed, taxable, tax, marginal, effective, perBracket, net: gross - tax };
}

export function computeHealthScore(appState) {
  const bt = budgetTotals(appState.budget);
  const savingsRate = bt.income > 0 ? clamp((bt.savings / bt.income) * 100, -100, 100) : 0;

  // 1. Savings component (0-35): 20% savings = full marks
  const savingsScore = clamp((savingsRate / 20) * 35, 0, 35);

  // 2. Diversification (0-25): number of assets held + balance
  const held = ASSETS.filter(a => appState.invest.values && appState.invest.values[a.key] > 1).length;
  const divScore = (held / ASSETS.length) * 25;

  // 3. Budget balance vs 50/30/20 (0-20)
  const base = bt.income || 1;
  const actual = { n: (bt.needs / base) * 100, w: (bt.wants / base) * 100, s: (Math.max(0, bt.savings) / base) * 100 };
  const dev = Math.abs(actual.n - 50) + Math.abs(actual.w - 30) + Math.abs(actual.s - 20);
  const budgetScore = clamp(20 - (dev / 100) * 20, 0, 20);

  // 4. Portfolio growth (0-20)
  const total = (appState.invest.history[appState.invest.history.length - 1]?.total) || appState.invest.startBudget;
  const growth = ((total - appState.invest.startBudget) / appState.invest.startBudget) * 100;
  const growthScore = clamp(10 + growth, 0, 20);

  const score = Math.round(savingsScore + divScore + budgetScore + growthScore);
  return { score, savingsRate, components: [
    { label: 'Savings Rate', val: savingsScore, max: 35, color: '#22c55e' },
    { label: 'Diversification', val: divScore, max: 25, color: '#2dd4bf' },
    { label: 'Budget Balance', val: budgetScore, max: 20, color: '#a3e635' },
    { label: 'Portfolio Growth', val: growthScore, max: 20, color: '#14b8a6' },
  ]};
}

