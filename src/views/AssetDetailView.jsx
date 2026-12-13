import React from 'react';
import { useApp } from '../context/appContext';
import { Link, useParams } from 'react-router-dom';
import { ASSETS, formatCurrency } from '../utils';
import NotFound from './NotFound';

const AssetDetailView = () => {
  const { appState, rates } = useApp();
  const { assetKey } = useParams();
  const asset = ASSETS.find(a => a.key === assetKey);
  if (!asset) return <NotFound />;

  const held = appState.invest.values?.[asset.key] || 0;
  const stats = [
    ['Risk level', asset.risk],
    ['Avg. monthly return', (asset.meanMonthly * 100).toFixed(2) + '%'],
    ['Monthly volatility', (asset.vol * 100).toFixed(1) + '%'],
    ['Your holding', formatCurrency(held, appState.currency, rates)],
  ];

  return (
    <section className="animate-fade-in">
      <Link to="/app/invest" className="text-sm font-semibold text-brand-500 hover:underline">&larr; Back to Investment Sim</Link>
      <h1 className="text-3xl lg:text-4xl font-extrabold tracking-tight mt-3 flex items-center gap-3">
        <span className="w-4 h-4 rounded-full" style={{ background: asset.color }}></span> {asset.name}
      </h1>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
        {stats.map(([label, value]) => (
          <div key={label} className="rounded-2xl p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div className="text-xs text-slate-400">{label}</div>
            <div className="font-bold text-lg mt-1">{value}</div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default AssetDetailView;
