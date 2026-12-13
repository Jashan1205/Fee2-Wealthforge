import React, { useState, useId } from 'react';
import Icon from './Icon';
import MoneyInput from './MoneyInput';
import ConfirmModal from './ConfirmModal';
import { toast } from './toastEvent';
import { useApp } from '../context/appContext';
import useDebounce from '../hooks/useDebounce';
import { formatCurrency, getCurrencyInfo } from '../utils';
import { TX_CATEGORIES, SORTS, queryTransactions } from '../lib/transactions';

const today = () => new Date().toISOString().slice(0, 10);
const blank = () => ({ label: '', amount: 0, category: 'Groceries', type: 'expense', date: today() });
const field = 'w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 outline-none font-semibold transition';

const TransactionForm = ({ initial, onSave, onCancel }) => {
  const { appState } = useApp();
  const id = useId();
  const [form, setForm] = useState(initial);
  const [error, setError] = useState('');
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const submit = (e) => {
    e.preventDefault();
    if (!form.label.trim()) return setError('Give the transaction a description.');
    if (!(form.amount > 0)) return setError('Amount must be greater than 0.');
    if (!form.date) return setError('Pick a date.');
    onSave({ ...form, label: form.label.trim() });
  };

  return (
    <form onSubmit={submit} noValidate className="mb-5 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 grid sm:grid-cols-2 gap-4">
      <div className="sm:col-span-2">
        <label htmlFor={`${id}-label`} className="block text-sm font-medium mb-1.5 text-slate-500 dark:text-slate-400">Description</label>
        <input id={`${id}-label`} value={form.label} onChange={(e) => set('label', e.target.value)} maxLength={60} placeholder="e.g. Weekly groceries" className={field} />
      </div>
      <MoneyInput label="Amount" symbol={getCurrencyInfo(appState.currency).symbol} min={0.01} step={1}
        value={form.amount} onValid={(v) => set('amount', v)} />
      <div>
        <label htmlFor={`${id}-date`} className="block text-sm font-medium mb-1.5 text-slate-500 dark:text-slate-400">Date</label>
        <input id={`${id}-date`} type="date" value={form.date} onChange={(e) => set('date', e.target.value)} className={field} />
      </div>
      <div>
        <label htmlFor={`${id}-cat`} className="block text-sm font-medium mb-1.5 text-slate-500 dark:text-slate-400">Category</label>
        <select id={`${id}-cat`} value={form.category} onChange={(e) => set('category', e.target.value)} className={field}>
          {TX_CATEGORIES.map(c => <option key={c}>{c}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor={`${id}-type`} className="block text-sm font-medium mb-1.5 text-slate-500 dark:text-slate-400">Type</label>
        <select id={`${id}-type`} value={form.type} onChange={(e) => set('type', e.target.value)} className={field}>
          <option value="expense">Expense</option>
          <option value="income">Income</option>
        </select>
      </div>
      {error && <p role="alert" className="sm:col-span-2 text-sm text-red-500">{error}</p>}
      <div className="sm:col-span-2 flex gap-3 justify-end">
        <button type="button" onClick={onCancel} className="px-4 py-2 rounded-xl font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition">Cancel</button>
        <button type="submit" className="px-5 py-2 rounded-xl font-semibold text-white bg-brand-500 hover:bg-brand-600 transition">Save</button>
      </div>
    </form>
  );
};

// Memoized: rows only re-render when their own transaction (or the currency) changes.
const TransactionRow = React.memo(({ t, cur, rates, onEdit, onDelete }) => (
  <li className="flex items-center gap-3 py-3">
    <div className="min-w-0 flex-1">
      <div className="font-semibold truncate">{t.label}</div>
      <div className="text-xs text-slate-400">{t.date} · {t.category}</div>
    </div>
    <div className={`font-bold ${t.type === 'income' ? 'text-emerald-500' : 'text-red-500'}`}>
      {t.type === 'income' ? '+' : '−'}{formatCurrency(t.amount, cur, rates)}
    </div>
    <button onClick={() => onEdit(t)} aria-label={`Edit ${t.label}`} className="p-2 rounded-lg text-slate-400 hover:text-brand-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition"><Icon name="pencil" className="w-4 h-4" /></button>
    <button onClick={() => onDelete(t)} aria-label={`Delete ${t.label}`} className="p-2 rounded-lg text-slate-400 hover:text-red-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition"><Icon name="trash-2" className="w-4 h-4" /></button>
  </li>
));
TransactionRow.displayName = 'TransactionRow';

const TransactionList = () => {
  const { appState, rates, updateState } = useApp();
  const cur = appState.currency;
  const rate = rates[cur] || 1;
  const list = appState.transactions;

  const [search, setSearch] = useState('');
  const debounced = useDebounce(search, 300);
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null); // null | 'new' | transaction
  const [deleting, setDeleting] = useState(null);

  const view = queryTransactions(list, { search: debounced, category, sort, page });
  const resetPage = (fn) => (e) => { fn(e.target.value); setPage(1); };

  // Stored amounts are USD (like the rest of the app); the form works in the display currency.
  const save = (f) => {
    const tx = { ...f, amount: f.amount / rate };
    if (editing && editing !== 'new') {
      updateState(s => ({ transactions: s.transactions.map(t => (t.id === editing.id ? { ...t, ...tx } : t)) }));
      toast('Transaction updated', 'success');
    } else {
      updateState(s => ({ transactions: [...s.transactions, { id: Date.now(), ...tx }] }));
      toast('Transaction added', 'success');
    }
    setEditing(null);
  };

  const remove = () => {
    updateState(s => ({ transactions: s.transactions.filter(t => t.id !== deleting.id) }));
    setDeleting(null);
    toast('Transaction deleted', 'success');
  };

  const formInitial = editing && editing !== 'new'
    ? { label: editing.label, amount: Math.round(editing.amount * rate * 100) / 100, category: editing.category, type: editing.type, date: editing.date }
    : blank();

  return (
    <div className="mt-6 rounded-3xl p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
      <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
        <h3 className="font-bold text-lg">Transactions</h3>
        {!editing && (
          <button onClick={() => setEditing('new')} className="flex items-center gap-2 px-4 py-2 rounded-xl font-semibold text-white bg-brand-500 hover:bg-brand-600 transition">
            <Icon name="plus" className="w-4 h-4" /> Add
          </button>
        )}
      </div>

      {editing && <TransactionForm key={editing === 'new' ? 'new' : editing.id} initial={formInitial} onSave={save} onCancel={() => setEditing(null)} />}

      {list.length > 0 && (
        <div className="grid sm:grid-cols-3 gap-3 mb-4">
          <div className="relative">
            <Icon name="search" className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input type="search" aria-label="Search transactions" placeholder="Search…" value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }} className={`${field} pl-9`} />
          </div>
          <select aria-label="Filter by category" value={category} onChange={resetPage(setCategory)} className={field}>
            <option value="all">All categories</option>
            {TX_CATEGORIES.map(c => <option key={c}>{c}</option>)}
          </select>
          <select aria-label="Sort transactions" value={sort} onChange={resetPage(setSort)} className={field}>
            {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </div>
      )}

      {list.length === 0 ? (
        <p className="text-sm text-slate-400 py-6 text-center">No transactions yet. Add one to start tracking your spending.</p>
      ) : view.total === 0 ? (
        <p className="text-sm text-slate-400 py-6 text-center">No transactions match your search or filter.</p>
      ) : (
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {view.items.map(t => (
            <TransactionRow key={t.id} t={t} cur={cur} rates={rates} onEdit={setEditing} onDelete={setDeleting} />
          ))}
        </ul>
      )}

      {view.pages > 1 && (
        <div className="flex items-center justify-between mt-4 text-sm">
          <button onClick={() => setPage(view.page - 1)} disabled={view.page <= 1} className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 disabled:opacity-40">Previous</button>
          <span className="text-slate-500">Page {view.page} of {view.pages} · {view.total} items</span>
          <button onClick={() => setPage(view.page + 1)} disabled={view.page >= view.pages} className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 disabled:opacity-40">Next</button>
        </div>
      )}

      <ConfirmModal isOpen={!!deleting} title="Delete transaction?" message={deleting ? `Remove "${deleting.label}"? This cannot be undone.` : ''}
        onConfirm={remove} onCancel={() => setDeleting(null)} confirmText="Delete" isDanger />
    </div>
  );
};

export default TransactionList;
