import React, { useEffect, useState, useMemo } from 'react';
import { useApp } from '../context/appContext';
import Icon from '../components/Icon';
import { Link } from 'react-router-dom';
import Rich from '../components/Rich';
import BaseChart from '../components/BaseChart';
import { toast } from '../components/toastEvent';
import ConfirmModal from '../components/ConfirmModal';
import { ASSETS, formatCurrency, formatCurrencyK } from '../utils';

const MACRO_EVENTS = [
  { title: 'Market Recession', desc: 'A broad economic downturn hits equities hard.', type: 'danger', icon: 'trending-down', apply: { stocks: -0.20, etf: -0.12, crypto: -0.25 } },
  { title: 'Tech Boom', desc: 'Innovation euphoria sends risk assets soaring.', type: 'success', icon: 'rocket', apply: { crypto: 0.50, stocks: 0.15, etf: 0.08 } },
  { title: 'Inflation Spike', desc: 'Central banks hike rates. Savings yields jump, growth cools.', type: 'warning', icon: 'flame', apply: { savings: 0.03, stocks: -0.06, etf: -0.04 } },
  { title: 'Crypto Crackdown', desc: 'New regulation triggers a sharp digital-asset selloff.', type: 'danger', icon: 'gavel', apply: { crypto: -0.35 } },
  { title: 'Bull Rally', desc: 'Strong earnings lift the whole market.', type: 'success', icon: 'party-popper', apply: { stocks: 0.12, etf: 0.09, crypto: 0.18 } },
  { title: 'Rate Cut', desc: 'The Fed eases policy — savings yields dip, equities cheer.', type: 'warning', icon: 'scissors', apply: { savings: -0.015, stocks: 0.05, etf: 0.04 } },
];

function randNorm() { return ((Math.random() + Math.random() + Math.random() + Math.random()) / 2 - 1); }

const InvestView = () => {
  const { appState, rates, updateState } = useApp();
  const inv = appState.invest;
  const curCode = appState.currency;
  const [news, setNews] = useState([]);
  const [autoTimer, setAutoTimer] = useState(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const totalAlloc = ASSETS.reduce((s, a) => s + (inv.alloc[a.key] || 0), 0);
  const invested = inv.values ? Object.values(inv.values).reduce((s, v) => s + v, 0) : 0;
  
  const investedPlusCashBase = () => {
    if (!inv.history.length) return inv.startBudget;
    return inv.history[inv.history.length - 1].total;
  };
  
  const cashLeft = Math.max(0, investedPlusCashBase() - invested);
  const total = (inv.history[inv.history.length - 1]?.total) || (invested + cashLeft) || inv.startBudget;
  const ret = ((total - inv.startBudget) / inv.startBudget) * 100;
  const unalloc = total * (1 - totalAlloc / 100);

  const handleAllocChange = (key, val) => {
    let num = parseInt(val, 10);
    const others = totalAlloc - inv.alloc[key];
    if (others + num > 100) num = 100 - others;
    
    updateState(prev => {
      const newAlloc = { ...prev.invest.alloc, [key]: num };
      const currentTotal = prev.invest.started ? (prev.invest.values ? Object.values(prev.invest.values).reduce((s, v) => s + v, 0) + Math.max(0, (prev.invest.history[prev.invest.history.length - 1]?.total || prev.invest.startBudget) - (prev.invest.values ? Object.values(prev.invest.values).reduce((s, v) => s + v, 0) : 0)) : prev.invest.startBudget) : prev.invest.startBudget;
      
      const newValues = {};
      ASSETS.forEach(a => { newValues[a.key] = currentTotal * (newAlloc[a.key] / 100); });
      
      return {
        invest: {
          ...prev.invest,
          alloc: newAlloc,
          values: newValues,
          started: Object.values(newAlloc).some(v => v > 0) || prev.invest.started,
        }
      };
    });
  };

  const stepMonth = () => {
    if (!inv.values || totalAlloc === 0) {
      toast("Allocate first. Distribute your capital before running the simulation.");
      return;
    }
    
    updateState(prev => {
      const pInv = prev.invest;
      const newValues = { ...pInv.values };
      
      ASSETS.forEach(a => {
        const shock = a.meanMonthly + randNorm() * a.vol;
        newValues[a.key] = Math.max(0, newValues[a.key] * (1 + shock));
      });
      
      let ev = null;
      if (Math.random() < 0.28) {
        ev = MACRO_EVENTS[Math.floor(Math.random() * MACRO_EVENTS.length)];
        Object.entries(ev.apply).forEach(([k, mult]) => { 
          if (newValues[k] != null) newValues[k] = Math.max(0, newValues[k] * (1 + mult)); 
        });
      }
      
      const cLeft = Math.max(0, (pInv.history[pInv.history.length - 1]?.total || pInv.startBudget) - Object.values(pInv.values).reduce((s, v) => s + v, 0));
      const newTotal = Object.values(newValues).reduce((s, v) => s + v, 0) + cLeft;
      
      const newHistory = [...pInv.history, { month: pInv.month + 1, total: newTotal, byAsset: { ...newValues } }];
      if (newHistory.length > 121) newHistory.shift();

      const newRet = ((newTotal - pInv.startBudget) / pInv.startBudget) * 100;
      setNews(n => [{ month: pInv.month + 1, ev, total: newTotal, ret: newRet }, ...n]);

      return {
        invest: { ...pInv, month: pInv.month + 1, values: newValues, history: newHistory }
      };
    });
  };

  const toggleAuto = () => {
    if (autoTimer) {
      clearInterval(autoTimer);
      setAutoTimer(null);
    } else {
      if (!inv.values || totalAlloc === 0) {
        toast("Allocate first. Distribute your capital before running the simulation.");
        return;
      }
      const timer = setInterval(() => {
        stepMonth();
      }, 900);
      setAutoTimer(timer);
    }
  };

  useEffect(() => {
    if (inv.month >= 120 && autoTimer) {
      clearInterval(autoTimer);
      setAutoTimer(null);
    }
  }, [inv.month, autoTimer]);

  useEffect(() => {
    return () => { if (autoTimer) clearInterval(autoTimer); };
  }, [autoTimer]);

  const handleResetRequest = () => {
    if (autoTimer) toggleAuto();
    setConfirmResetOpen(true);
  };

  const confirmResetInvest = () => {
    const alloc = {}; ASSETS.forEach(a => alloc[a.key] = 0);
    updateState(prev => ({
      invest: { startBudget: 10000, month: 0, alloc, values: null, history: [{ month: 0, total: 10000, byAsset: null }], started: false }
    }));
    setNews([]);
    setConfirmResetOpen(false);
  };

  const gridColor = appState.theme === 'dark' ? 'rgba(148,163,184,0.12)' : 'rgba(100,116,139,0.15)';
  const tickColor = appState.theme === 'dark' ? '#94a3b8' : '#64748b';
  const h = inv.history;

  const chartData = useMemo(() => ({
    labels: h.map(p => 'M' + p.month), 
    datasets: [
      { label: 'Total Portfolio', data: h.map(p => p.total), borderColor: '#34d399', backgroundColor: 'rgba(52,211,153,0.12)', borderWidth: 3, fill: true, tension: 0.35, pointRadius: 0 },
      ...ASSETS.map((a, i) => ({ 
        label: a.name, 
        data: h.map(p => p.byAsset ? p.byAsset[a.key] : null), 
        borderColor: a.color, borderWidth: 1.5, fill: false, tension: 0.35, pointRadius: 0, hidden: true 
      }))
    ]
  }), [h]);

  const chartOptions = useMemo(() => ({
    responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false },
    plugins: { legend: { labels: { color: tickColor, usePointStyle: true, boxWidth: 8, font: { size: 11 } } },
      tooltip: { callbacks: { label: (c) => c.dataset.label + ': ' + formatCurrency(c.parsed.y, curCode, rates) } } },
    scales: {
      x: { grid: { color: gridColor }, ticks: { color: tickColor, maxTicksLimit: 12 } },
      y: { grid: { color: gridColor }, ticks: { color: tickColor, callback: (v) => formatCurrencyK(v, curCode, rates) } },
    },
  }), [gridColor, tickColor, curCode, rates]);

  const held = ASSETS.filter(a => inv.values && inv.values[a.key] > 1).length;
  let insightIcon = 'lightbulb', insightClass = 'from-brand-500 to-brand-600', insightText = '';
  
  if (totalAlloc === 0) {
    insightText = `You have <b>${formatCurrency(inv.startBudget, curCode, rates)}</b> in cash. Drag the sliders to allocate it, then hit <b>Next Month</b> to see how markets treat your mix. Spreading across assets lowers your risk.`;
  } else if (held === 1) {
    insightIcon = 'alert-triangle'; insightClass = 'from-amber-500 to-amber-600';
    insightText = `All your money is in a single asset class. <b>Diversifying</b> across ${ASSETS.length} types would cushion you against any one of them crashing.`;
  } else if (inv.month === 0) {
    insightText = `Nicely diversified across <b>${held} asset classes</b>. Advance the months — higher-return assets like crypto also swing hardest, so watch the volatility.`;
  } else {
    insightIcon = 'trending-up';
    insightText = `Over <b>${inv.month} month${inv.month === 1 ? '' : 's'}</b> your portfolio is ${ret >= 0 ? 'up' : 'down'} <b>${ret >= 0 ? '+' : ''}${ret.toFixed(1)}%</b>. Short-term swings are normal — long horizons and diversification are what smooth the ride.`;
  }

  return (
    <section className="view active animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl lg:text-4xl font-extrabold tracking-tight">Investment Simulator</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Allocate your virtual capital and ride the market month by month.</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={stepMonth} className="flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white font-semibold shadow-lg shadow-brand-500/30 hover:brightness-110 transition"><Icon name="skip-forward" className="w-4 h-4" /> Next Month</button>
          <button onClick={toggleAuto} className="flex items-center gap-2 px-4 py-3 rounded-xl bg-slate-200 dark:bg-slate-800 font-semibold hover:bg-slate-300 dark:hover:bg-slate-700 transition">
            <Icon name={autoTimer ? 'pause' : 'play'} className="w-4 h-4" /> <span>{autoTimer ? 'Pause' : 'Auto'}</span>
          </button>
          <button onClick={handleResetRequest} className="flex items-center gap-2 px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition"><Icon name="rotate-ccw" className="w-4 h-4" /></button>
        </div>
      </div>

      <div className={`mb-6 p-4 sm:p-5 rounded-2xl bg-gradient-to-br ${insightClass} text-white shadow-lg flex items-start gap-4 animate-fade-in`}>
        <div className="p-2.5 bg-white/20 rounded-xl shrink-0"><Icon name={insightIcon} className="w-6 h-6" /></div>
        <div>
          <h3 className="font-bold text-lg mb-1">Insights &amp; Strategy</h3>
          <p className="text-white/90 leading-relaxed text-sm sm:text-base"><Rich text={insightText} /></p>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="rounded-2xl p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="text-xs text-slate-400 font-medium">Total Value</div>
          <div className="text-2xl font-extrabold mt-1">{formatCurrency(total, curCode, rates)}</div>
        </div>
        <div className="rounded-2xl p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="text-xs text-slate-400 font-medium">Total Return</div>
          <div className={`text-2xl font-extrabold mt-1 ${Math.abs(ret) < 0.05 ? 'text-slate-400' : ret >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
            {ret >= 0 ? '+' : ''}{ret.toFixed(1)}%
          </div>
        </div>
        <div className="rounded-2xl p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="text-xs text-slate-400 font-medium">Month</div>
          <div className="text-2xl font-extrabold mt-1">{inv.month}</div>
        </div>
        <div className="rounded-2xl p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="text-xs text-slate-400 font-medium">Unallocated Cash</div>
          <div className="text-2xl font-extrabold mt-1">{formatCurrency(Math.max(0, unalloc), curCode, rates)}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        <div className="xl:col-span-2 rounded-3xl p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <h3 className="font-bold text-lg mb-1">Allocate Your Capital</h3>
          <p className="text-sm text-slate-400 mb-5">Drag to distribute. Must total ≤ 100%.</p>
          <div className="space-y-5">
            {ASSETS.map(a => (
              <div key={a.key}>
                <div className="flex items-center justify-between mb-2">
                  <span className="flex items-center gap-2 font-semibold text-sm">
                    <span className="w-3 h-3 rounded-full" style={{ background: a.color }}></span> <Link to={a.key} className="hover:underline" title="Asset details">{a.name}</Link>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400">{a.risk}</span>
                  </span>
                  <span className="font-bold text-sm">{inv.alloc[a.key] || 0}%</span>
                </div>
                <input 
                  type="range" aria-label={`${a.name} allocation`} min="0" max="100" step="5" 
                  value={inv.alloc[a.key] || 0} 
                  onChange={(e) => handleAllocChange(a.key, e.target.value)} 
                  className="w-full alloc-slider" 
                />
              </div>
            ))}
          </div>
          <div className="mt-5 flex items-center justify-between text-sm font-semibold">
            <span>Allocated</span>
            <span className={`px-3 py-1 rounded-full ${totalAlloc === 100 ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400' : totalAlloc > 100 ? 'bg-red-100 dark:bg-red-950 text-red-500' : 'bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400'}`}>
              {totalAlloc}%
            </span>
          </div>
        </div>

        <div className="xl:col-span-3 space-y-6">
          <div className="rounded-3xl p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-lg">Performance</h3>
              <span className="text-xs px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500">Value by asset over time</span>
            </div>
            <div className="h-72"><BaseChart type="line" data={chartData} options={chartOptions} /></div>
          </div>
          <div className="rounded-3xl p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
            <h3 className="font-bold text-lg mb-4">Holdings</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <tr><th className="py-2 font-medium">Asset</th><th className="py-2 font-medium">Risk</th><th className="py-2 font-medium text-right">Value</th><th className="py-2 font-medium text-right">Change</th></tr>
                </thead>
                <tbody>
                  {ASSETS.map(a => {
                    const val = inv.values ? inv.values[a.key] : 0;
                    let change = 0;
                    if (inv.history.length > 1 && inv.history[1].byAsset && inv.history[1].byAsset[a.key] > 0) {
                      const first = inv.history.find(h => h.byAsset && h.byAsset[a.key] > 0);
                      if (first) change = ((val - first.byAsset[a.key]) / first.byAsset[a.key]) * 100;
                    }
                    return (
                      <tr key={a.key} className="border-b border-slate-100 dark:border-slate-800/60">
                        <td className="py-3 font-semibold"><span className="inline-block w-2.5 h-2.5 rounded-full mr-2" style={{ background: a.color }}></span>{a.name}</td>
                        <td className="py-3 text-slate-400">{a.risk}</td>
                        <td className="py-3 text-right font-bold">{formatCurrency(val, curCode, rates)}</td>
                        <td className={`py-3 text-right font-semibold ${change >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
                          {val > 0 ? `${change >= 0 ? '+' : ''}${change.toFixed(1)}%` : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 rounded-3xl p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
        <h3 className="font-bold text-lg mb-4 flex items-center gap-2"><Icon name="newspaper" className="w-5 h-5 text-amber-500" /> Market News Feed</h3>
        <div className="space-y-2 max-h-56 overflow-y-auto text-sm">
          {news.length === 0 && <p className="text-slate-400">Advance the simulation to generate market events…</p>}
          {news.map((item, idx) => (
            <div key={idx} className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/60">
              <span className="font-medium">
                Month {item.month}
                {item.ev && <span> &middot; <span className="font-bold">{item.ev.title}</span></span>}
              </span>
              <span className={`font-bold ${item.ret >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
                {formatCurrency(item.total, curCode, rates)} ({item.ret >= 0 ? '+' : ''}{item.ret.toFixed(1)}%)
              </span>
            </div>
          ))}
        </div>
      </div>
      <ConfirmModal 
        isOpen={confirmResetOpen}
        title="Reset Portfolio?"
        message="Are you sure you want to reset your portfolio back to $10,000? All simulation history will be lost."
        onConfirm={confirmResetInvest}
        onCancel={() => setConfirmResetOpen(false)}
        confirmText="Reset"
        isDanger={true}
      />
    </section>
  );
};

export default InvestView;
