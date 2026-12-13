import React from 'react';
import { useApp } from '../context/appContext';
import Icon from '../components/Icon';
import Rich from '../components/Rich';
import BaseChart from '../components/BaseChart';
import { INCOME_FIELDS, EXPENSE_FIELDS, budgetTotals, formatCurrency, formatCurrencyK, clamp } from '../utils';

const BudgetView = () => {
  const { appState, rates, updateState } = useApp();
  
  const curCode = appState.currency;
  const t = budgetTotals(appState.budget);
  
  const handleIncomeChange = (key, val) => {
    const v = Math.max(0, parseFloat(val) || 0);
    // Val is entered in local currency. Needs converting back to USD for storage!
    const rate = rates[curCode] || 1;
    const usd = v / rate;
    updateState(prev => ({ budget: { ...prev.budget, income: { ...prev.budget.income, [key]: usd } } }));
  };

  const handleExpenseChange = (key, val) => {
    const v = Math.max(0, parseFloat(val) || 0);
    const rate = rates[curCode] || 1;
    const usd = v / rate;
    updateState(prev => ({ budget: { ...prev.budget, expenses: { ...prev.budget.expenses, [key]: usd } } }));
  };

  const gridColor = appState.theme === 'dark' ? 'rgba(148,163,184,0.12)' : 'rgba(100,116,139,0.15)';
  const tickColor = appState.theme === 'dark' ? '#94a3b8' : '#64748b';

  const doughnutData = { labels: ['Needs', 'Wants', 'Savings'], datasets: [{ data: [t.needs, t.wants, Math.max(0, t.savings)], backgroundColor: ['#2dd4bf', '#a3e635', '#22c55e'], borderWidth: 0, hoverOffset: 8 }] };
  const doughnutOptions = { responsive: true, maintainAspectRatio: false, cutout: '68%',
    plugins: { legend: { position: 'bottom', labels: { color: tickColor, usePointStyle: true, boxWidth: 8, padding: 14 } },
      tooltip: { callbacks: { label: (c) => c.label + ': ' + formatCurrency(c.parsed, curCode, rates) } } } };

  const monthly = Math.max(0, t.savings);
  const r = 0.07 / 12;
  const years = [0, 5, 10, 20, 30];
  const projDataArray = years.map(y => {
    const n = y * 12;
    if (monthly === 0 || n === 0) return monthly * n;
    return monthly * ((Math.pow(1 + r, n) - 1) / r);
  });

  const projData = { labels: years.map(y => y + 'y'), datasets: [{ label: 'Projected', data: projDataArray, backgroundColor: '#10b981', borderRadius: 6, maxBarThickness: 46 }] };
  const projOptions = { responsive: true, maintainAspectRatio: false,
    plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => formatCurrency(c.parsed.y, curCode, rates) } } },
    scales: { x: { grid: { display: false }, ticks: { color: tickColor } },
      y: { grid: { color: gridColor }, ticks: { color: tickColor, callback: (v) => formatCurrencyK(v, curCode, rates) } } } };

  const base = t.income || 1;
  const actual = { Needs: (t.needs / base) * 100, Wants: (t.wants / base) * 100, Savings: (Math.max(0, t.savings) / base) * 100 };
  const ideal = { Needs: 50, Wants: 30, Savings: 20 };
  const ruleColors = { Needs: '#2dd4bf', Wants: '#a3e635', Savings: '#22c55e' };

  let insightIcon = 'lightbulb', insightClass = 'from-brand-500 to-brand-600', insightText = '';
  const ratePct = t.income > 0 ? (t.savings / t.income) * 100 : 0;
  
  if (t.income === 0) {
    insightText = `Enter your income and expenses to see how your money splits against the <b>50/30/20 rule</b>: 50% needs, 30% wants, 20% savings.`;
  } else if (t.savings < 0) {
    insightIcon = 'alert-triangle'; insightClass = 'from-amber-500 to-amber-600';
    insightText = `You're spending <b>${formatCurrency(-t.savings, curCode, rates)}/mo more than you earn</b>. Trim "wants" first — they're the easiest to cut without hurting essentials.`;
  } else if (ratePct < 20) {
    insightText = `You're saving <b>${ratePct.toFixed(0)}%</b> of income. Nudging toward the <b>20% target</b> — even 1% at a time — dramatically speeds up your goals thanks to compounding.`;
  } else {
    insightIcon = 'check-circle'; insightClass = 'from-emerald-500 to-emerald-600';
    insightText = `Excellent — you're saving <b>${ratePct.toFixed(0)}%</b>, at or above the 20% target. Put that surplus to work in the <b>Growth Lab</b> or Investment Sim.`;
  }

  const getCurrencySymbol = () => {
    // hack to get symbol from format without number
    return formatCurrency(0, curCode, rates).replace(/[0-9.,]/g, '').trim();
  };
  const sym = getCurrencySymbol();
  const padClass = sym.length > 1 ? 'pl-10' : 'pl-7';

  return (
    <section className="view active animate-fade-in">
      <div className="mb-6">
        <h1 className="text-3xl lg:text-4xl font-extrabold tracking-tight">Budget &amp; Cash Flow Planner</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">Map your monthly money and measure it against the 50/30/20 rule.</p>
      </div>

      <div className={`mb-6 p-4 sm:p-5 rounded-2xl bg-gradient-to-br ${insightClass} text-white shadow-lg flex items-start gap-4 animate-fade-in`}>
        <div className="p-2.5 bg-white/20 rounded-xl shrink-0"><Icon name={insightIcon} className="w-6 h-6" /></div>
        <div>
          <h3 className="font-bold text-lg mb-1">Insights &amp; Strategy</h3>
          <p className="text-white/90 leading-relaxed text-sm sm:text-base"><Rich text={insightText} /></p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        <div className="xl:col-span-3 space-y-6">
          <div className="rounded-3xl p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
            <h3 className="font-bold text-lg mb-4 flex items-center gap-2"><Icon name="arrow-down-to-line" className="w-5 h-5 text-emerald-500" /> Income</h3>
            <div className="grid sm:grid-cols-2 gap-4">
              {INCOME_FIELDS.map(f => (
                <div key={f.key}>
                  <label className="flex items-center justify-between text-sm font-medium mb-1.5 text-slate-500 dark:text-slate-400">{f.label}</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-semibold">{sym}</span>
                    <input 
                      type="number" min="0" step="50" 
                      value={Math.round((appState.budget.income[f.key] || 0) * (rates[curCode] || 1))} 
                      onChange={(e) => handleIncomeChange(f.key, e.target.value)}
                      className={`w-full ${padClass} pr-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 outline-none font-semibold transition`} 
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
          
          <div className="rounded-3xl p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
            <h3 className="font-bold text-lg mb-4 flex items-center gap-2"><Icon name="arrow-up-from-line" className="w-5 h-5 text-red-500" /> Monthly Expenses</h3>
            <div className="grid sm:grid-cols-2 gap-4">
              {EXPENSE_FIELDS.map(f => (
                <div key={f.key}>
                  <label className="flex items-center justify-between text-sm font-medium mb-1.5 text-slate-500 dark:text-slate-400">
                    {f.label} 
                    <span className={`text-[10px] font-bold ${f.type === 'needs' ? 'text-brand-500' : 'text-amber-500'} uppercase`}>
                      {f.type === 'needs' ? 'Needs' : 'Wants'}
                    </span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-semibold">{sym}</span>
                    <input 
                      type="number" min="0" step="50" 
                      value={Math.round((appState.budget.expenses[f.key] || 0) * (rates[curCode] || 1))} 
                      onChange={(e) => handleExpenseChange(f.key, e.target.value)}
                      className={`w-full ${padClass} pr-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 outline-none font-semibold transition`} 
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="xl:col-span-2 space-y-6">
          <div className="rounded-3xl p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
            <h3 className="font-bold text-lg mb-4">Cash Flow</h3>
            <div className="h-56 flex items-center justify-center"><BaseChart type="doughnut" data={doughnutData} options={doughnutOptions} /></div>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center text-sm">
              <div className="rounded-xl p-3 bg-slate-100 dark:bg-slate-800"><div className="text-xs text-slate-400">Income</div><div className="font-bold text-emerald-500">{formatCurrency(t.income, curCode, rates)}</div></div>
              <div className="rounded-xl p-3 bg-slate-100 dark:bg-slate-800"><div className="text-xs text-slate-400">Expenses</div><div className="font-bold text-red-500">{formatCurrency(t.expenses, curCode, rates)}</div></div>
              <div className="rounded-xl p-3 bg-slate-100 dark:bg-slate-800"><div className="text-xs text-slate-400">Leftover</div><div className={`font-bold ${t.savings >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>{formatCurrency(t.savings, curCode, rates)}</div></div>
            </div>
          </div>

          <div className="rounded-3xl p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-lg">50/30/20 Analyzer</h3>
              <span className="text-xs px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500">Target vs Actual</span>
            </div>
            <div className="space-y-5">
              {['Needs', 'Wants', 'Savings'].map(cat => {
                const a = actual[cat];
                const id = ideal[cat];
                const diff = a - id;
                const status = Math.abs(diff) <= 5 ? 'On track' : diff > 0 ? `${diff.toFixed(0)}% over` : `${Math.abs(diff).toFixed(0)}% under`;
                const statusColor = Math.abs(diff) <= 5 ? 'text-emerald-500' : cat === 'Savings' ? (diff < 0 ? 'text-amber-500' : 'text-emerald-500') : (diff > 0 ? 'text-amber-500' : 'text-emerald-500');
                
                return (
                  <div key={cat}>
                    <div className="flex items-center justify-between text-sm mb-1.5">
                      <span className="font-semibold">{cat} <span className="text-slate-400 font-normal">(ideal {id}%)</span></span>
                      <span className={`font-bold ${statusColor}`}>{a.toFixed(0)}% &middot; {status}</span>
                    </div>
                    <div className="relative h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div className="h-full rounded-full transition-all duration-500" style={{ width: `${clamp(a, 0, 100)}%`, backgroundColor: ruleColors[cat] }}></div>
                      <div className="absolute top-0 h-full w-0.5 bg-slate-900 dark:bg-white opacity-60" style={{ left: `${id}%` }}></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 rounded-3xl p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-1 flex flex-col justify-center">
          <h3 className="font-bold text-lg mb-2 flex items-center gap-2"><Icon name="rocket" className="w-5 h-5 text-brand-500" /> The Power of Surplus</h3>
          <p className="text-slate-500 text-sm leading-relaxed mb-4">
            {t.savings <= 0 ? 
              `With no monthly surplus there's nothing to invest yet. Free up some cash flow above to see this grow.` :
              `Investing your <b>${formatCurrency(t.savings, curCode, rates)}/mo</b> surplus at 7% could grow to <b>${formatCurrency(Math.max(0, t.savings) * ((Math.pow(1 + 0.07/12, 360) - 1) / (0.07/12)), curCode, rates)}</b> in 30 years.`
            }
          </p>
        </div>
        <div className="xl:col-span-2 h-48"><BaseChart type="bar" data={projData} options={projOptions} /></div>
      </div>
    </section>
  );
};

export default BudgetView;
