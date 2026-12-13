import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../context/appContext';
import { useNavigate, useOutletContext } from 'react-router-dom';
import Chart from '../lib/chart';
import Icon from '../components/Icon';
import { formatCurrency, formatCurrencyK, computeHealthScore, computeTax } from '../utils';

const DashboardView = () => {
  const { appState, rates, updateState } = useApp();
  const { onOpenTour } = useOutletContext();
  const navigate = useNavigate();
  const [introDismissed, setIntroDismissed] = useState(appState.introDismissed);
  const healthGaugeRef = useRef(null);
  const dashLineChartRef = useRef(null);

  const hs = computeHealthScore(appState);
  const total = (appState.invest.history[appState.invest.history.length - 1]?.total) || appState.invest.startBudget;
  const growth = ((total - appState.invest.startBudget) / appState.invest.startBudget) * 100;
  
  const curCode = appState.currency;

  useEffect(() => {
    const gridColor = appState.theme === 'dark' ? 'rgba(148,163,184,0.12)' : 'rgba(100,116,139,0.15)';
    const tickColor = appState.theme === 'dark' ? '#94a3b8' : '#64748b';

    let healthChart, lineChart;

    if (healthGaugeRef.current) {
      healthChart = new Chart(healthGaugeRef.current, {
        type: 'doughnut',
        data: { datasets: [{ data: [hs.score, 100 - hs.score], backgroundColor: ['#ffffff', 'rgba(255,255,255,0.18)'], borderWidth: 0, circumference: 360, cutout: '80%' }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { enabled: false } } },
      });
    }

    if (dashLineChartRef.current) {
      lineChart = new Chart(dashLineChartRef.current, {
        type: 'line',
        data: { 
          labels: appState.invest.history.map(p => 'M' + p.month), 
          datasets: [{ label: 'Portfolio', data: appState.invest.history.map(p => p.total), borderColor: '#34d399', backgroundColor: 'rgba(52,211,153,0.12)', borderWidth: 3, fill: true, tension: 0.35, pointRadius: 0 }] 
        },
        options: { 
          responsive: true, maintainAspectRatio: false,
          plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => formatCurrency(c.parsed.y, curCode, rates) } } },
          scales: { x: { grid: { color: gridColor }, ticks: { color: tickColor, maxTicksLimit: 10 } },
            y: { grid: { color: gridColor }, ticks: { color: tickColor, callback: (v) => formatCurrencyK(v, curCode, rates) } } } },
      });
    }

    return () => {
      if (healthChart) healthChart.destroy();
      if (lineChart) lineChart.destroy();
    };
  }, [appState.theme, appState.invest.history, hs.score, curCode, rates]);

  const grade = hs.score >= 80 ? 'Excellent' : hs.score >= 60 ? 'Good' : hs.score >= 40 ? 'Fair' : 'Building';
  const tips = { Excellent: 'Outstanding financial habits — keep it up!', Good: 'Solid footing. Push savings & diversification higher.', Fair: 'Decent start. Tighten your budget balance.', Building: 'Set a budget and start investing to grow your score.' };

  const handleDismissIntro = () => {
    setIntroDismissed(true);
    updateState({ introDismissed: true });
  };

  return (
    <section className="view active animate-fade-in">
      {!introDismissed && (
        <div className="relative overflow-hidden rounded-3xl p-6 sm:p-8 mb-8 bg-gradient-to-br from-brand-600 via-brand-700 to-slate-900 text-white shadow-xl shadow-brand-500/20">
          <div className="absolute -right-10 -top-10 w-48 h-48 rounded-full bg-white/10"></div>
          <div className="absolute -right-24 top-16 w-56 h-56 rounded-full bg-white/5"></div>
          <button onClick={handleDismissIntro} title="Dismiss" aria-label="Dismiss" className="absolute top-4 right-4 p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition"><Icon name="x" className="w-5 h-5" /></button>
          <div className="relative max-w-2xl">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider bg-white/15 px-3 py-1 rounded-full"><Icon name="graduation-cap" className="w-3.5 h-3.5" /> Learn money by doing</span>
            <h2 className="text-2xl sm:text-3xl font-extrabold mt-3 leading-tight">Simulate investing, budgeting &amp; taxes — and watch one score react.</h2>
            <p className="text-brand-100 mt-2 text-sm sm:text-base">No jargon, no risk. Allocate your virtual capital, plan a budget, and see how every decision moves your Financial Health Score.</p>
            <div className="flex flex-wrap gap-3 mt-5">
              <button onClick={onOpenTour} className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-brand-700 font-semibold hover:bg-brand-50 transition shadow-lg"><Icon name="play-circle" className="w-4 h-4" /> Take the 60-sec tour</button>
              <button onClick={() => navigate('/app/invest')} className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 font-semibold transition"><Icon name="trending-up" className="w-4 h-4" /> Jump into investing</button>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl lg:text-4xl font-extrabold tracking-tight">Financial Dashboard</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Your complete financial picture at a glance.</p>
        </div>
        <div className="text-sm text-slate-400 flex items-center gap-2"><Icon name="calendar" className="w-4 h-4" /> <span>{new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span></div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-6">
        <div className="xl:col-span-1 rounded-3xl p-6 bg-gradient-to-br from-brand-600 to-brand-800 text-white shadow-xl shadow-brand-500/20 relative overflow-hidden">
          <div className="absolute -right-8 -top-8 w-40 h-40 rounded-full bg-white/10"></div>
          <div className="flex items-center gap-2 text-brand-100 font-semibold"><Icon name="heart-pulse" className="w-5 h-5" /> Financial Health Score</div>
          <div className="flex items-center gap-6 mt-4">
            <div className="relative w-32 h-32">
              <canvas ref={healthGaugeRef}></canvas>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-4xl font-extrabold">{hs.score}</span>
                <span className="text-xs text-brand-100">/ 100</span>
              </div>
            </div>
            <div>
              <div className="text-2xl font-extrabold">{grade}</div>
              <div className="text-sm text-brand-100 mt-1 max-w-[180px]">{tips[grade]}</div>
            </div>
          </div>
        </div>

        <div className="xl:col-span-2 grid grid-cols-2 gap-4">
          <div className="metric-card rounded-2xl p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center mb-3"><Icon name="briefcase" className="w-5 h-5 text-emerald-600 dark:text-emerald-400" /></div>
            <div className="text-xs text-slate-400 font-medium">Portfolio Value</div>
            <div className="text-2xl font-extrabold mt-1">{formatCurrency(total, curCode, rates)}</div>
            {appState.invest.started && appState.invest.month > 0 ? (
              <div className={`text-xs font-semibold mt-1 ${growth >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
                {growth >= 0 ? '+' : ''}{growth.toFixed(1)}% all-time
              </div>
            ) : (
              <div className="text-xs font-semibold mt-1 text-slate-400">Not started</div>
            )}
          </div>
          
          <div className="metric-card rounded-2xl p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="w-10 h-10 rounded-xl bg-brand-100 dark:bg-brand-950 flex items-center justify-center mb-3"><Icon name="piggy-bank" className="w-5 h-5 text-brand-600 dark:text-brand-400" /></div>
            <div className="text-xs text-slate-400 font-medium">Savings Rate</div>
            <div className="text-2xl font-extrabold mt-1">{hs.savingsRate.toFixed(0)}%</div>
            <div className="text-xs font-semibold mt-1 text-slate-400">Target: 20%+</div>
          </div>
          
          <div className="metric-card rounded-2xl p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="w-10 h-10 rounded-xl bg-teal-100 dark:bg-teal-950 flex items-center justify-center mb-3"><Icon name="shield-check" className="w-5 h-5 text-teal-600 dark:text-teal-400" /></div>
            <div className="text-xs text-slate-400 font-medium">Emergency Fund</div>
            <div className="text-2xl font-extrabold mt-1">
              {(total / (Object.values(appState.budget.expenses).reduce((a,b)=>a+b, 0) || 1)).toFixed(1)} mo
            </div>
            <div className="text-xs font-semibold mt-1 text-slate-400">Target: 3–6 months</div>
          </div>
          
          <div className="metric-card rounded-2xl p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950 flex items-center justify-center mb-3"><Icon name="landmark" className="w-5 h-5 text-amber-600 dark:text-amber-400" /></div>
            <div className="text-xs text-slate-400 font-medium">Effective Tax</div>
            <div className="text-2xl font-extrabold mt-1">{computeTax(appState.tax).effective.toFixed(1)}%</div>
            <div className="text-xs font-semibold mt-1 text-slate-400">On your income</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-3xl p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-lg">Net Worth Journey</h3>
            <span className="text-xs px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500">Portfolio over time</span>
          </div>
          <div className="h-64"><canvas ref={dashLineChartRef}></canvas></div>
        </div>
        
        <div className="rounded-3xl p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <h3 className="font-bold text-lg mb-4">Score Breakdown</h3>
          <div className="space-y-4">
            {hs.components.map(c => (
              <div key={c.label}>
                <div className="flex items-center justify-between text-sm mb-1.5">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">{c.label}</span>
                  <span className="font-bold">{c.val.toFixed(0)} <span className="text-slate-400 font-normal">/ {c.max}</span></span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div className="h-full rounded-full transition-all duration-500" style={{ width: `${(c.val/c.max)*100}%`, backgroundColor: c.color }}></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default DashboardView;
