import React, { useMemo } from 'react';
import { useApp } from '../context/appContext';
import Icon from '../components/Icon';
import Rich from '../components/Rich';
import BaseChart from '../components/BaseChart';
import { formatCurrency, formatCurrencyK } from '../utils';

function projectDebt(balance, apr, payment) {
  const r = apr / 100 / 12;
  let bal = balance, interest = 0, month = 0;
  const series = [{ month: 0, bal }];
  const cap = 1200; // 100-year backstop
  if (payment <= bal * r + 1e-6) return { feasible: false, months: Infinity, interest: Infinity, total: Infinity, series };
  while (bal > 0 && month < cap) {
    month++;
    const int = bal * r; interest += int;
    bal = Math.max(0, bal + int - payment);
    series.push({ month, bal });
  }
  return { feasible: true, months: month, interest, total: balance + interest, series };
}

const DebtView = () => {
  const { appState, rates, updateState } = useApp();
  const curCode = appState.currency;

  const handleDebtChange = (key, val) => {
    updateState(prev => ({ debt: { ...prev.debt, [key]: parseFloat(val) || 0 } }));
  };

  const d = appState.debt;
  const base = useMemo(() => projectDebt(d.balance, d.apr, d.payment), [d.balance, d.apr, d.payment]);
  const fast = useMemo(() => projectDebt(d.balance, d.apr, d.payment + d.extra), [d.balance, d.apr, d.payment, d.extra]);

  const gridColor = appState.theme === 'dark' ? 'rgba(148,163,184,0.12)' : 'rgba(100,116,139,0.15)';
  const tickColor = appState.theme === 'dark' ? '#94a3b8' : '#64748b';

  const chartData = useMemo(() => {
    const maxMonths = Math.max(base.feasible ? base.months : 0, fast.feasible ? fast.months : 0);
    const pts = Math.max(1, Math.min(maxMonths, 80));
    const sample = [];
    if (maxMonths > 0) {
      for (let i = 0; i <= pts; i++) sample.push(Math.round((i / pts) * maxMonths));
    }
    return {
    labels: sample, 
    datasets: [
      { label: 'Minimum payment', data: sample.map(m => base.feasible ? (m < base.series.length ? base.series[m].bal : 0) : null), borderColor: '#ef4444', backgroundColor: 'transparent', borderWidth: 2.5, borderDash: [6, 4], fill: false, tension: 0.2, pointRadius: 0, spanGaps: true },
      { label: 'With extra', data: sample.map(m => fast.feasible && m < fast.series.length ? fast.series[m].bal : 0), borderColor: '#10b981', backgroundColor: 'rgba(16,185,129,0.15)', borderWidth: 3, fill: true, tension: 0.2, pointRadius: 0 },
    ]
    };
  }, [base, fast]);

  const chartOptions = useMemo(() => ({
    responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false },
    plugins: { legend: { labels: { color: tickColor, usePointStyle: true, boxWidth: 8, font: { size: 11 } } },
      tooltip: { callbacks: { title: (items) => 'Month ' + items[0].label, label: (c) => c.parsed.y == null ? null : c.dataset.label + ': ' + formatCurrency(c.parsed.y, curCode, rates) } } },
    scales: { x: { grid: { color: gridColor }, ticks: { color: tickColor, maxTicksLimit: 12 } },
      y: { grid: { color: gridColor }, ticks: { color: tickColor, callback: (v) => formatCurrencyK(v, curCode, rates) } } },
  }), [gridColor, tickColor, curCode, rates]);

  let insightIcon = 'lightbulb', insightClass = 'from-brand-500 to-brand-600', insightText = '';
  const saved = base.feasible ? Math.max(0, base.interest - fast.interest) : 0;

  if (!fast.feasible) {
    insightIcon = 'alert-triangle'; insightClass = 'from-red-500 to-red-600';
    insightText = `At <b>${formatCurrency(d.payment + d.extra, curCode, rates)}/mo</b> your payment barely covers the <b>${d.apr.toFixed(1)}% APR</b> interest — the balance never falls. Raise the payment above the monthly interest to make progress.`;
  } else if (d.extra > 0 && base.feasible) {
    insightIcon = 'zap'; insightClass = 'from-emerald-500 to-emerald-600';
    const monthsSaved = base.months - fast.months;
    insightText = `Paying <b>${formatCurrency(d.extra, curCode, rates)}</b> extra each month clears this debt <b>${monthsSaved} month${monthsSaved === 1 ? '' : 's'} sooner</b> and saves <b>${formatCurrency(saved, curCode, rates)}</b> in interest — extra payments go straight to principal.`;
  } else {
    const ratio = d.balance > 0 ? (fast.interest / d.balance) * 100 : 0;
    insightText = `At ${d.apr.toFixed(1)}% APR you'll pay <b>${formatCurrency(fast.interest, curCode, rates)}</b> in interest — about <b>${ratio.toFixed(0)}%</b> on top of what you borrowed. Add an "extra per month" to watch that shrink.`;
  }

  const fastYrs = fast.feasible ? fast.months / 12 : Infinity;

  return (
    <section className="view active animate-fade-in">
      <div className="mb-6">
        <h1 className="text-3xl lg:text-4xl font-extrabold tracking-tight">Debt Payoff Simulator</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">Discover how much time and money you save by paying just a little bit extra each month.</p>
      </div>

      <div className={`mb-6 p-4 sm:p-5 rounded-2xl bg-gradient-to-br ${insightClass} text-white shadow-lg flex items-start gap-4 animate-fade-in`}>
        <div className="p-2.5 bg-white/20 rounded-xl shrink-0"><Icon name={insightIcon} className="w-6 h-6" /></div>
        <div>
          <h3 className="font-bold text-lg mb-1">Insights &amp; Strategy</h3>
          <p className="text-white/90 leading-relaxed text-sm sm:text-base"><Rich text={insightText} /></p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        <div className="xl:col-span-2 rounded-3xl p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <h3 className="font-bold text-lg mb-5">Your Debt Details</h3>
          <div className="space-y-5">
            <div>
              <div className="flex justify-between mb-1 text-sm font-semibold"><span>Balance owed</span><span>{formatCurrency(d.balance, curCode, rates)}</span></div>
              <input type="range" aria-label="Loan balance" min="500" max="100000" step="500" value={d.balance} onChange={(e) => handleDebtChange('balance', e.target.value)} className="w-full" />
            </div>
            <div>
              <div className="flex justify-between mb-1 text-sm font-semibold"><span>Interest rate (APR)</span><span>{d.apr.toFixed(1)}%</span></div>
              <input type="range" aria-label="Interest rate (APR)" min="0" max="36" step="0.5" value={d.apr} onChange={(e) => handleDebtChange('apr', e.target.value)} className="w-full" />
            </div>
            <div>
              <div className="flex justify-between mb-1 text-sm font-semibold"><span>Monthly payment</span><span>{formatCurrency(d.payment, curCode, rates)}</span></div>
              <input type="range" aria-label="Monthly payment" min="25" max="5000" step="25" value={d.payment} onChange={(e) => handleDebtChange('payment', e.target.value)} className="w-full" />
            </div>
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
              <div className="flex justify-between mb-1 text-sm font-semibold"><span className="text-emerald-500">Extra per month</span><span className="text-emerald-500">{formatCurrency(d.extra, curCode, rates)}</span></div>
              <input type="range" aria-label="Extra payment" min="0" max="2000" step="25" value={d.extra} onChange={(e) => handleDebtChange('extra', e.target.value)} className="w-full accent-emerald-500" />
            </div>
          </div>
        </div>

        <div className="xl:col-span-3 space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <div className="text-xs text-slate-400 font-medium">Time to Freedom</div>
              <div className="text-2xl font-extrabold mt-1 text-brand-500">
                {!fast.feasible ? 'Never' : `${fast.months} mo`}
              </div>
              {fast.feasible && fastYrs >= 1 && <div className="text-xs font-semibold mt-1 text-slate-400">{fastYrs.toFixed(1)}y</div>}
            </div>
            <div className="rounded-2xl p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <div className="text-xs text-slate-400 font-medium">Total Interest</div>
              <div className="text-2xl font-extrabold mt-1 text-red-500">{!fast.feasible ? '∞' : formatCurrency(fast.interest, curCode, rates)}</div>
            </div>
            <div className="rounded-2xl p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <div className="text-xs text-slate-400 font-medium">Total Paid</div>
              <div className="text-2xl font-extrabold mt-1">{!fast.feasible ? '∞' : formatCurrency(fast.total, curCode, rates)}</div>
            </div>
            <div className="rounded-2xl p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <div className="text-xs text-slate-400 font-medium">Interest Saved</div>
              <div className="text-2xl font-extrabold mt-1 text-emerald-500">{!fast.feasible ? formatCurrency(0, curCode, rates) : formatCurrency(saved, curCode, rates)}</div>
            </div>
          </div>

          <div className="rounded-3xl p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-lg">Payoff Trajectory</h3>
              <span className="text-xs px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500">Debt remaining over time</span>
            </div>
            <div className="h-72"><BaseChart type="line" data={chartData} options={chartOptions} /></div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default DebtView;
