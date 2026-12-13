import React, { useState, useEffect } from 'react';
import Icon from './Icon';

const TOUR_STEPS = [
  { icon: 'trending-up', title: 'Simulate investing', desc: 'In the Investment Sim, split a virtual $10,000 across savings, ETFs, stocks and crypto — then advance month by month and weather real market events.' },
  { icon: 'sprout', title: 'Watch money compound', desc: 'The Growth Lab shows how steady contributions snowball over decades. Compare two "what-if" scenarios side by side, or solve for a savings goal.' },
  { icon: 'wallet', title: 'Plan & budget', desc: 'Map income and expenses against the 50/30/20 rule, model debt payoff, and see how progressive tax brackets really work.' },
  { icon: 'heart-pulse', title: 'One score to rule them all', desc: 'Every decision feeds your Financial Health Score on the dashboard. Try things, break things — it all resets. Have fun learning!' },
];

const TourModal = ({ isOpen, onClose }) => {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (isOpen) {
      setStep(0);
      document.body.style.overflow = 'hidden';
      
      const handleKeyDown = (e) => {
        if (e.key === 'Escape') {
          onClose();
        }
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => {
        document.body.style.overflow = '';
        window.removeEventListener('keydown', handleKeyDown);
      };
    } else {
      document.body.style.overflow = '';
    }
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const current = TOUR_STEPS[step];
  const isLast = step === TOUR_STEPS.length - 1;

  const handleNext = () => {
    if (isLast) {
      onClose();
    } else {
      setStep(s => s + 1);
    }
  };

  return (
    <div className="fixed inset-0 z-[65] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl shadow-2xl overflow-hidden animate-slide-up relative">
        <div className="p-6 sm:p-8">
          <div className="flex items-center justify-between mb-6">
            <span className="text-xs font-bold uppercase tracking-wider text-brand-500">Step {step + 1} / {TOUR_STEPS.length}</span>
            <button onClick={onClose} className="text-sm text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 font-semibold transition">Skip</button>
          </div>
          
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-5 bg-brand-100 dark:bg-brand-950 text-brand-500">
            <Icon name={current.icon} className="w-8 h-8" />
          </div>
          
          <h3 className="text-2xl font-extrabold mb-3">{current.title}</h3>
          <p className="text-slate-500 dark:text-slate-400 leading-relaxed mb-8">{current.desc}</p>
          
          <div className="flex items-center justify-between">
            <div className="flex gap-1.5">
              {TOUR_STEPS.map((_, i) => (
                <span key={i} className={`w-2 h-2 rounded-full ${i === step ? 'bg-brand-500' : 'bg-slate-200 dark:bg-slate-700'}`}></span>
              ))}
            </div>
            <button 
              onClick={handleNext}
              className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white font-semibold hover:brightness-110 transition shadow-lg shadow-brand-500/30"
            >
              {isLast ? 'Start exploring' : 'Next'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TourModal;
