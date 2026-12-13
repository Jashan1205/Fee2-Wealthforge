import React, { useMemo } from 'react';
import { useApp } from '../context/appContext';
import Icon from '../components/Icon';
import Rich from '../components/Rich';
import BaseChart from '../components/BaseChart';
import { DEDUCTIONS, computeTax, formatINR, formatINRLakh } from '../utils';

const bracketColors = ['#4ade80', '#22c55e', '#16a34a', '#a3e635', '#eab308', '#f97316', '#ef4444'];

const TaxView = () => {
  const { appState, updateState } = useApp();
  
  const gross = appState.tax.income;
  const r = computeTax(appState.tax);

  const handleIncomeChange = (val) => {
    updateState(prev => ({ tax: { ...prev.tax, income: parseInt(val, 10) } }));
  };

  const handleDeductionChange = (key, checked) => {
    updateState(prev => ({ tax: { ...prev.tax, deductions: { ...prev.tax.deductions, [key]: checked } } }));
  };

  const tickColor = appState.theme === 'dark' ? '#94a3b8' : '#64748b';

  const chartData = useMemo(() => ({ labels: ['Take-Home', 'Tax', 'Deductions'], datasets: [{ data: [r.net, r.tax, r.totalDed], backgroundColor: ['#22c55e', '#ef4444', '#a3e635'], borderWidth: 0, hoverOffset: 8 }] }), [r.net, r.tax, r.totalDed]);
  const chartOptions = useMemo(() => ({ responsive: true, maintainAspectRatio: false, cutout: '68%',
    plugins: { legend: { position: 'bottom', labels: { color: tickColor, usePointStyle: true, boxWidth: 8, padding: 14 } },
      tooltip: { callbacks: { label: (c) => c.label + ': ' + formatINR(c.parsed) } } } }), [tickColor]);

  let insightIcon = 'lightbulb', insightClass = 'from-brand-500 to-brand-600', insightText = '';
  if (r.tax === 0) {
    insightIcon = 'info'; insightClass = 'from-brand-500 to-brand-600';
    insightText = `After <b>${formatINR(r.totalDed)}</b> in deductions your taxable income is <b>${formatINR(r.taxable)}</b> — you owe no income tax.`;
  } else {
    insightText = `Your <b>marginal rate</b> is ${(r.marginal * 100).toFixed(0)}% (the tax on your <em>next</em> rupee), but your <b>effective rate</b> is only ${r.effective.toFixed(1)}% — because progressive slabs tax each slice of income separately, not all of it at the top rate.`;
  }

  const maxAmt = Math.max(...r.perBracket.map(b => b.amount), 1);

  return (
    <section className="view active animate-fade-in">
      <div className="mb-6">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl lg:text-4xl font-extrabold tracking-tight">Progressive Tax Calculator</h1>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400"><Icon name="flag" className="w-3.5 h-3.5" /> Illustrative India &middot; Old Regime &middot; shown in ₹</span>
        </div>
        <p className="text-slate-500 dark:text-slate-400 mt-1">See exactly how each rupee is taxed — and how deductions change the game.</p>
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
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-bold text-lg">Annual Gross Income</h3>
              <span className="text-2xl font-extrabold text-brand-500">{formatINR(gross)}</span>
            </div>
            <input type="range" aria-label="Annual income" min="0" max="5000000" step="10000" value={gross} onChange={(e) => handleIncomeChange(e.target.value)} className="w-full mt-3" />
            <div className="flex justify-between text-xs text-slate-400 mt-2">
              <span>{formatINRLakh(0)}</span><span>{formatINRLakh(2500000)}</span><span>{formatINRLakh(5000000)}</span>
            </div>

            <h4 className="font-semibold mt-6 mb-3 flex items-center gap-2"><Icon name="scissors" className="w-4 h-4 text-brand-500" /> Deductions</h4>
            <div className="grid sm:grid-cols-3 gap-3">
              {DEDUCTIONS.map(d => {
                const on = appState.tax.deductions[d.key];
                return (
                  <label key={d.key} className={`flex flex-col gap-1 p-3 rounded-xl border cursor-pointer transition select-none ${on ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40' : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'}`}>
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm">{d.label}</span>
                      <input type="checkbox" checked={on} disabled={d.fixed} onChange={(e) => handleDeductionChange(d.key, e.target.checked)} className={`w-4 h-4 accent-brand-500 ${d.fixed ? 'opacity-70' : ''}`} />
                    </div>
                    <span className="text-xs text-slate-400">−{formatINR(d.amount)}{d.fixed ? ' · always applied' : ''}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="rounded-3xl p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
            <h3 className="font-bold text-lg mb-4">Tax by Bracket</h3>
            <div className="space-y-3">
              {r.perBracket.length === 0 ? (
                <p className="text-slate-400 text-sm">No taxable income after deductions — you owe {formatINR(0)}.</p>
              ) : (
                r.perBracket.map((b, i) => (
                  <div key={i}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-semibold">{(b.rate * 100).toFixed(0)}% slab <span className="text-slate-400 font-normal">({formatINR(b.from)}–{b.to === Infinity ? '∞' : formatINR(b.to)})</span></span>
                      <span className="text-slate-400">taxed {formatINR(b.amount)} &rarr; <span className="text-red-500 font-semibold">{formatINR(b.tax)}</span></span>
                    </div>
                    <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div className="h-full rounded-full transition-all duration-500" style={{ width: `${(b.amount / maxAmt) * 100}%`, backgroundColor: bracketColors[i % bracketColors.length] }}></div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="xl:col-span-2 space-y-6">
          <div className="rounded-3xl p-6 bg-gradient-to-br from-slate-800 to-slate-900 dark:from-slate-800 dark:to-slate-950 text-white shadow-lg">
            <div className="grid grid-cols-2 gap-4">
              <div><div className="text-xs text-slate-400">Taxable Income</div><div className="text-xl font-extrabold mt-1">{formatINR(r.taxable)}</div></div>
              <div><div className="text-xs text-slate-400">Total Tax</div><div className="text-xl font-extrabold mt-1 text-red-400">{formatINR(r.tax)}</div></div>
              <div><div className="text-xs text-slate-400">Take-Home</div><div className="text-xl font-extrabold mt-1 text-emerald-400">{formatINR(r.net)}</div></div>
              <div><div className="text-xs text-slate-400">Deducted</div><div className="text-xl font-extrabold mt-1 text-amber-400">{formatINR(r.totalDed)}</div></div>
            </div>
            <div className="mt-5 pt-5 border-t border-slate-700 grid grid-cols-2 gap-4">
              <div><div className="text-xs text-slate-400">Marginal Rate</div><div className="text-2xl font-extrabold mt-1">{(r.marginal * 100).toFixed(0)}%</div></div>
              <div><div className="text-xs text-slate-400">Effective Rate</div><div className="text-2xl font-extrabold mt-1 text-brand-300">{r.effective.toFixed(1)}%</div></div>
            </div>
          </div>
          <div className="rounded-3xl p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
            <h3 className="font-bold text-lg mb-4">Income Distribution</h3>
            <div className="h-56 flex items-center justify-center"><BaseChart type="doughnut" data={chartData} options={chartOptions} /></div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default TaxView;
