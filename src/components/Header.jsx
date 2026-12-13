import React from 'react';
import Icon from './Icon';

const Header = ({ onMenuClick }) => {
  return (
    <header className="lg:hidden fixed top-0 inset-x-0 z-40 flex items-center justify-between px-4 h-16 bg-white/80 dark:bg-slate-900/80 glass border-b border-slate-200 dark:border-slate-800">
      <div className="flex items-center gap-2">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center text-white font-extrabold">₹</div>
        <span className="font-extrabold text-lg tracking-tight">WealthForge</span>
      </div>
      <button onClick={onMenuClick} title="Open menu" aria-label="Open menu" className="p-2 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800">
        <Icon name="menu" className="w-6 h-6" />
      </button>
    </header>
  );
};

export default Header;
