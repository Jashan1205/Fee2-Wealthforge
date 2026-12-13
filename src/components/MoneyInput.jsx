import React, { useId, useState } from 'react';

// Labelled numeric input that validates while typing.
// Calls onValid(number) only for valid values; shows an inline error otherwise.
const MoneyInput = ({ label, value, onValid, symbol = '', tag, tagClass = '', min = 0, max = 1e9, step = 50 }) => {
  const id = useId();
  const [draft, setDraft] = useState(null); // raw text while the user is editing

  const validate = (text) => {
    if (text.trim() === '') return 'Enter an amount';
    const n = Number(text);
    if (!Number.isFinite(n)) return 'Enter a valid number';
    if (n < min) return `Must be at least ${min}`;
    if (n > max) return `Must be at most ${max.toLocaleString()}`;
    return '';
  };

  const error = draft === null ? '' : validate(draft);

  const handleChange = (e) => {
    const text = e.target.value;
    setDraft(text);
    if (!validate(text)) onValid(Number(text));
  };

  return (
    <div>
      <label htmlFor={id} className="flex items-center justify-between text-sm font-medium mb-1.5 text-slate-500 dark:text-slate-400">
        {label}
        {tag && <span className={`text-[10px] font-bold uppercase ${tagClass}`}>{tag}</span>}
      </label>
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-semibold" aria-hidden="true">{symbol}</span>
        <input
          id={id} type="number" min={min} max={max} step={step}
          value={draft ?? value}
          onChange={handleChange}
          onBlur={() => setDraft(null)}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? `${id}-err` : undefined}
          className={`w-full ${symbol.length > 1 ? 'pl-10' : 'pl-7'} pr-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border focus:ring-2 outline-none font-semibold transition ${error ? 'border-red-500 focus:ring-red-500/20' : 'border-slate-200 dark:border-slate-700 focus:border-brand-500 focus:ring-brand-500/20'}`}
        />
      </div>
      {error && <p id={`${id}-err`} role="alert" className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
};

export default React.memo(MoneyInput);
