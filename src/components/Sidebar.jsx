import React from 'react';
import { NavLink } from 'react-router-dom';
import Icon from './Icon';
import { CURRENCIES } from '../utils';

const ratesAge = (ts) => {
  const m = Math.floor((Date.now() - ts) / 60000);
  return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : `${Math.floor(m / 60)} h ago`;
};

const NavItem = ({ view, icon, label }) => (
  <NavLink
    to={'/app/' + view}
    className={({ isActive }) => `w-full flex items-center gap-3 px-4 py-3 rounded-xl font-semibold text-sm transition ${isActive ? 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
  >
    <Icon name={icon} className="w-5 h-5" /> {label}
  </NavLink>
);

const Sidebar = ({ user, onLogout, theme, currency, onThemeToggle, onCurrencyChange, onReset, isOpen, ratesInfo }) => {
  return (
    <aside className={`fixed lg:sticky top-0 z-50 lg:z-10 h-screen w-72 shrink-0 ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'} transition-transform duration-300 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col`}>
      <div className="hidden lg:flex items-center gap-3 px-6 h-20 border-b border-slate-200 dark:border-slate-800">
        <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center text-white text-xl font-extrabold shadow-lg shadow-brand-500/30">₹</div>
        <div>
          <div className="font-extrabold text-xl tracking-tight leading-none">WealthForge</div>
          <div className="text-xs text-slate-400 mt-1">Literacy Simulator</div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-4 py-6 space-y-1.5">
        <NavItem view="dashboard" icon="layout-dashboard" label="Dashboard" />

        <div className="px-4 pt-4 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-600">Simulate</div>
        <NavItem view="invest" icon="trending-up" label="Investment Sim" />
        <NavItem view="grow" icon="sprout" label="Growth Lab" />
        <NavItem view="debt" icon="credit-card" label="Debt Payoff" />

        <div className="px-4 pt-4 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-600">Plan</div>
        <NavItem view="budget" icon="wallet" label="Budget Planner" />
        <NavItem view="tax" icon="receipt" label="Tax Calculator" />
      </nav>

      <div className="px-4 py-5 border-t border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center text-white font-extrabold shrink-0">
            {user?.name?.[0]?.toUpperCase() || 'U'}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold truncate">{user?.name || 'User'}</div>
            <div className="text-xs text-slate-400 truncate">{user?.email ? 'Signed in' : 'Guest'}</div>
          </div>
          <button onClick={onLogout} title="Log out" aria-label="Log out" className="p-2 rounded-lg text-slate-400 hover:text-red-500 hover:bg-slate-200 dark:hover:bg-slate-700 transition shrink-0">
            <Icon name="log-out" className="w-5 h-5" />
          </button>
        </div>
        
        <div role="status" className="px-1 text-xs text-slate-400">
          {ratesInfo.status === 'loading' && 'Updating exchange rates…'}
          {ratesInfo.status === 'success' && ratesInfo.updatedAt && `Rates updated ${ratesAge(ratesInfo.updatedAt)}`}
          {ratesInfo.status === 'error' && (
            <span className="text-amber-500">Offline rates in use. <button onClick={ratesInfo.retry} className="underline font-semibold">Retry</button></span>
          )}
        </div>

        <label className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-semibold">
          <Icon name="globe" className="w-5 h-5 text-brand-500 shrink-0" />
          <span className="text-slate-500 dark:text-slate-400 shrink-0">Currency</span>
          <select 
            value={currency} 
            onChange={(e) => onCurrencyChange(e.target.value)}
            title="Display currency" 
            className="ml-auto min-w-0 flex-1 bg-transparent text-right font-semibold outline-none cursor-pointer text-slate-800 dark:text-slate-100"
          >
            {CURRENCIES.map(c => (
              <option key={c.code} value={c.code} className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100">
                {c.code} ({c.symbol})
              </option>
            ))}
          </select>
        </label>
        
        <button onClick={onThemeToggle} className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition text-sm font-semibold">
          <span className="flex items-center gap-2">
            <Icon name={theme === 'dark' ? 'moon' : 'sun'} className="w-5 h-5" /> 
            <span>{theme === 'dark' ? 'Dark Mode' : 'Light Mode'}</span>
          </span>
          <span className="w-10 h-5 rounded-full bg-slate-300 dark:bg-brand-600 relative transition">
            <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${theme === 'dark' ? 'left-[22px]' : 'left-0.5'}`}></span>
          </span>
        </button>
        
        <button onClick={onReset} className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-red-300 dark:border-red-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition text-sm font-semibold">
          <Icon name="rotate-ccw" className="w-4 h-4" /> Reset Progress
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
