import React, { useMemo } from 'react';
import { useApp } from '../context/appContext';
import Icon from '../components/Icon';
import Rich from '../components/Rich';
import BaseChart from '../components/BaseChart';
import { formatCurrency, formatCurrencyK } from '../utils';

function projectGrowth(s) {
  const r = s.rate / 100 / 12;
  const months = Math.round(s.years * 12);
  let bal = s.principal, contributed = s.principal;
  const series = [{ year: 0, bal, contrib: contributed }];
  for (let m = 1; m <= months; m++) {
    bal = bal * (1 + r) + s.monthly;
    contributed += s.monthly;
    if (m % 12 === 0) series.push({ year: m / 12, bal, contrib: contributed });
  }
  return { final: bal, contributed, interest: Math.max(0, bal - contributed), series };
}

const GrowView = () => {
  const { appState, rates, updateState } = useApp();
  const curCode = appState.currency;

  const handleGrowChange = (scenario, key, val) => {
    updateState(prev => ({
      grow: {
        ...prev.grow,
        [scenario]: { ...prev.grow[scenario], [key]: parseFloat(val) || 0 }
      }
    }));
  };

  const handleCompareChange = (e) => {
    updateState(prev => ({ grow: { ...prev.grow, compare: e.target.checked } }));
  };

  const handleGoalChange = (key, val) => {
    updateState(prev => ({ goal: { ...prev.goal, [key]: parseFloat(val) || 0 } }));
  };

  const a = useMemo(() => projectGrowth(appState.grow.a), [appState.grow.a]);
  const compare = appState.grow.compare;
  const b = useMemo(() => (compare ? projectGrowth(appState.grow.b) : null), [compare, appState.grow.b]);

  const gridColor = appState.theme === 'dark' ? 'rgba(148,163,184,0.12)' : 'rgba(100,116,139,0.15)';
  const tickColor = appState.theme === 'dark' ? '#94a3b8' : '#64748b';

  const chartData = useMemo(() => ({ 
    labels: (compare && b && b.series.length > a.series.length ? b : a).series.map(p => 'Yr ' + p.year), 
    datasets: [
      { label: 'Total (A)', data: a.series.map(p => p.bal), borderColor: '#10b981', backgroundColor: 'rgba(16,185,129,0.18)', borderWidth: 3, fill: true, tension: 0.3, pointRadius: 0 },
      { label: 'Contributions (A)', data: a.series.map(p => p.contrib), borderColor: '#3b82f6', backgroundColor: 'rgba(59,130,246,0.22)', borderWidth: 2, fill: true, tension: 0.3, pointRadius: 0 },
      { label: 'Total (B)', data: compare ? b.series.map(p => p.bal) : [], borderColor: '#f59e0b', backgroundColor: 'transparent', borderWidth: 2.5, borderDash: [6, 4], fill: false, tension: 0.3, pointRadius: 0, hidden: !compare },
    ]
  }), [a, b, compare]);

  const chartOptions = useMemo(() => ({
    responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false },
    plugins: { legend: { labels: { color: tickColor, usePointStyle: true, boxWidth: 8, font: { size: 11 } } },
      tooltip: { callbacks: { label: (c) => c.dataset.label + ': ' + formatCurrency(c.parsed.y, curCode, rates) } } },
    scales: { x: { grid: { color: gridColor }, ticks: { color: tickColor } },
      y: { grid: { color: gridColor }, ticks: { color: tickColor, callback: (v) => formatCurrencyK(v, curCode, rates) } } },
  }), [gridColor, tickColor, curCode, rates]);

  let insightIcon = 'lightbulb', insightClass = 'from-brand-500 to-brand-600', insightText = '';
  const pctInterest = a.final > 0 ? (a.interest / a.final) * 100 : 0;
  if (compare) {
    insightIcon = 'git-compare';
    const diff = b.final - a.final;
    insightText = `Scenario <b>${diff >= 0 ? 'B' : 'A'}</b> ends <b>${formatCurrency(Math.abs(diff), curCode, rates)}</b> ahead. Small tweaks to monthly savings, return rate, or years compound into large gaps over time.`;
  } else {
    insightText = `After ${appState.grow.a.years} years, <b>${pctInterest.toFixed(0)}%</b> of your balance is growth you never deposited — that's compound interest at work. Starting earlier usually beats saving more later.`;
  }

  const g = appState.goal;
  const gr = g.rate / 100 / 12;
  const gn = Math.round(g.years * 12);
  const factor = Math.pow(1 + gr, gn);
  const fvCurrent = g.current * factor;
  const remaining = g.target - fvCurrent;
  let pmt = 0;
  if (remaining > 0) {
    if (gr === 0) pmt = remaining / gn;
    else pmt = remaining * gr / (factor - 1);
  }

  const renderScenarioInputs = (scenarioKey, title, colorClass) => {
    const s = appState.grow[scenarioKey];
    return (
      <div className={`rounded-3xl p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm ${scenarioKey === 'b' && !compare ? 'hidden' : ''}`}>
        <div className="flex items-center gap-2 mb-5">
          <span className={`w-3 h-3 rounded-full ${colorClass}`}></span>
          <h3 className="font-bold text-lg">{title}</h3>
        </div>
        <div className="space-y-5">
          <div>
            <div className="flex justify-between mb-1 text-sm font-semibold"><span>Starting amount</span><span>{formatCurrency(s.principal, curCode, rates)}</span></div>
            <input type="range" aria-label={`${scenarioKey.toUpperCase()} starting amount`} min="0" max="50000" step="500" value={s.principal} onChange={(e) => handleGrowChange(scenarioKey, 'principal', e.target.value)} className="w-full" />
          </div>
          <div>
            <div className="flex justify-between mb-1 text-sm font-semibold"><span>Monthly contribution</span><span>{formatCurrency(s.monthly, curCode, rates)}</span></div>
            <input type="range" aria-label={`${scenarioKey.toUpperCase()} monthly contribution`} min="0" max="3000" step="50" value={s.monthly} onChange={(e) => handleGrowChange(scenarioKey, 'monthly', e.target.value)} className="w-full" />
          </div>
          <div>
            <div className="flex justify-between mb-1 text-sm font-semibold"><span>Annual return</span><span>{s.rate.toFixed(1)}%</span></div>
            <input type="range" aria-label={`${scenarioKey.toUpperCase()} annual return`} min="0" max="15" step="0.5" value={s.rate} onChange={(e) => handleGrowChange(scenarioKey, 'rate', e.target.value)} className="w-full" />
          </div>
          <div>
            <div className="flex justify-between mb-1 text-sm font-semibold"><span>Time horizon</span><span>{s.years} yr</span></div>
            <input type="range" aria-label={`${scenarioKey.toUpperCase()} years`} min="1" max="40" step="1" value={s.years} onChange={(e) => handleGrowChange(scenarioKey, 'years', e.target.value)} className="w-full" />
          </div>
        </div>
      </div>
    );
  };

  return (
    <section className="view active animate-fade-in">
      <div className="mb-6">
        <h1 className="text-3xl lg:text-4xl font-extrabold tracking-tight">Growth Lab</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">See how compound interest and time turn small, steady contributions into real wealth.</p>
      </div>

      <div className={`mb-6 p-4 sm:p-5 rounded-2xl bg-gradient-to-br ${insightClass} text-white shadow-lg flex items-start gap-4 animate-fade-in`}>
        <div className="p-2.5 bg-white/20 rounded-xl shrink-0"><Icon name={insightIcon} className="w-6 h-6" /></div>
        <div>
          <h3 className="font-bold text-lg mb-1">Insights &amp; Strategy</h3>
          <p className="text-white/90 leading-relaxed text-sm sm:text-base"><Rich text={insightText} /></p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        <div className="xl:col-span-2 space-y-6">
          {renderScenarioInputs('a', 'Scenario A', 'bg-brand-500')}
          
          <label className="flex items-center gap-3 px-5 py-4 rounded-2xl bg-slate-100 dark:bg-slate-800 cursor-pointer select-none">
            <input type="checkbox" checked={compare} onChange={handleCompareChange} className="w-4 h-4 accent-brand-500" />
            <span className="font-semibold text-sm">Compare a second "what-if" scenario</span>
          </label>

          {renderScenarioInputs('b', 'Scenario B', 'bg-amber-400')}
        </div>

        <div className="xl:col-span-3 space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <div className="text-xs text-slate-400 font-medium">Final Balance</div>
              <div className="text-2xl font-extrabold mt-1 text-brand-500">{formatCurrency(a.final, curCode, rates)}</div>
            </div>
            <div className="rounded-2xl p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <div className="text-xs text-slate-400 font-medium">You Contributed</div>
              <div className="text-2xl font-extrabold mt-1">{formatCurrency(a.contributed, curCode, rates)}</div>
            </div>
            <div className="rounded-2xl p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <div className="text-xs text-slate-400 font-medium">Interest Earned</div>
              <div className="text-2xl font-extrabold mt-1 text-emerald-500">{formatCurrency(a.interest, curCode, rates)}</div>
            </div>
            <div className="rounded-2xl p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <div className="text-xs text-slate-400 font-medium">Growth Multiple</div>
              <div className="text-2xl font-extrabold mt-1">{a.contributed > 0 ? (a.final / a.contributed).toFixed(2) : '0'}&times;</div>
            </div>
          </div>
          
          <div className="rounded-3xl p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-lg">Balance Over Time</h3>
              <span className="text-xs px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500">Contributions vs compounding</span>
            </div>
            <div className="h-72"><BaseChart type="line" data={chartData} options={chartOptions} /></div>
          </div>

          <div className="rounded-3xl p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
            <h3 className="font-bold text-lg mb-1 flex items-center gap-2"><Icon name="target" className="w-5 h-5 text-brand-500" /> Goal Planner</h3>
            <p className="text-sm text-slate-400 mb-5">Work backwards: how much must you save each month to hit a target?</p>
            <div className="grid sm:grid-cols-2 gap-x-6 gap-y-5">
              <div className="space-y-5">
                <div>
                  <div className="flex justify-between mb-1 text-sm font-semibold"><span>Goal amount</span><span>{formatCurrency(g.target, curCode, rates)}</span></div>
                  <input type="range" aria-label="Goal target" min="1000" max="500000" step="1000" value={g.target} onChange={(e) => handleGoalChange('target', e.target.value)} className="w-full" />
                </div>
                <div>
                  <div className="flex justify-between mb-1 text-sm font-semibold"><span>Already saved</span><span>{formatCurrency(g.current, curCode, rates)}</span></div>
                  <input type="range" aria-label="Goal current savings" min="0" max="200000" step="500" value={g.current} onChange={(e) => handleGoalChange('current', e.target.value)} className="w-full" />
                </div>
                <div>
                  <div className="flex justify-between mb-1 text-sm font-semibold"><span>Years to reach it</span><span>{g.years} yr</span></div>
                  <input type="range" aria-label="Goal years" min="1" max="40" step="1" value={g.years} onChange={(e) => handleGoalChange('years', e.target.value)} className="w-full" />
                </div>
                <div>
                  <div className="flex justify-between mb-1 text-sm font-semibold"><span>Annual return</span><span>{g.rate.toFixed(1)}%</span></div>
                  <input type="range" aria-label="Goal annual return" min="0" max="15" step="0.5" value={g.rate} onChange={(e) => handleGoalChange('rate', e.target.value)} className="w-full" />
                </div>
              </div>
              <div className="rounded-2xl p-5 bg-brand-50 dark:bg-brand-950/40 border border-brand-200 dark:border-brand-900 flex flex-col justify-center">
                <div className="text-xs text-brand-700 dark:text-brand-300 font-semibold uppercase tracking-wide">Required monthly saving</div>
                <div className="text-4xl font-extrabold text-brand-600 dark:text-brand-400 mt-2">{formatCurrency(Math.max(0, pmt), curCode, rates)}</div>
                <div className="text-sm text-slate-500 dark:text-slate-400 mt-2">
                  {remaining <= 0 
                    ? `Your current savings alone grow past this goal — you're on track. 🎉`
                    : <Rich text={`Your existing <b>${formatCurrency(g.current, curCode, rates)}</b> grows to <b>${formatCurrency(fvCurrent, curCode, rates)}</b> on its own; the monthly amount covers the rest to hit <b>${formatCurrency(g.target, curCode, rates)}</b>.`} />
                  }
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default GrowView;
