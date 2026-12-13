import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppProvider } from '../context/AppProvider';
import TransactionList from './TransactionList';

beforeEach(() => {
  // Rates are cached as fresh, so the provider never hits the network.
  localStorage.setItem('finsim_rates', JSON.stringify({ rates: { USD: 1, EUR: 0.9, INR: 80 }, ts: Date.now() }));
  vi.stubGlobal('fetch', vi.fn());
});
afterEach(() => vi.unstubAllGlobals());

const renderList = () => render(<AppProvider><TransactionList /></AppProvider>);

const addTransaction = async (label, amount) => {
  await userEvent.click(screen.getByRole('button', { name: /add/i }));
  await userEvent.type(screen.getByLabelText('Description'), label);
  const amt = screen.getByLabelText('Amount');
  await userEvent.clear(amt);
  await userEvent.type(amt, String(amount));
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
};

describe('TransactionList', () => {
  it('shows an empty state first', () => {
    renderList();
    expect(screen.getByText(/No transactions yet/)).toBeInTheDocument();
  });

  it('validates the form before saving', async () => {
    renderList();
    await userEvent.click(screen.getByRole('button', { name: /add/i }));
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByText('Give the transaction a description.')).toBeInTheDocument();
  });

  it('adds, searches, edits and deletes a transaction', async () => {
    renderList();
    await addTransaction('Weekly groceries', 800);
    const row = screen.getByText('Weekly groceries').closest('li');
    expect(within(row).getByText('−₹800')).toBeInTheDocument(); // stored as USD, shown in INR

    // search is debounced, so wait for the filtered result
    await userEvent.type(screen.getByLabelText('Search transactions'), 'zzz');
    expect(await screen.findByText(/No transactions match/, {}, { timeout: 1500 })).toBeInTheDocument();
    await userEvent.clear(screen.getByLabelText('Search transactions'));
    expect(await screen.findByText('Weekly groceries', {}, { timeout: 1500 })).toBeInTheDocument();

    await userEvent.click(screen.getByLabelText('Edit Weekly groceries'));
    const desc = screen.getByLabelText('Description');
    await userEvent.clear(desc);
    await userEvent.type(desc, 'Monthly groceries');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByText('Monthly groceries')).toBeInTheDocument();

    await userEvent.click(screen.getByLabelText('Delete Monthly groceries'));
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(screen.queryByText('Monthly groceries')).toBeNull();
    expect(JSON.parse(localStorage.getItem('finsim_state')).transactions).toHaveLength(0);
  });

  it('paginates long lists', async () => {
    const state = { invest: { startBudget: 10000, history: [{ month: 0, total: 10000 }], alloc: {}, values: null }, currency: 'USD',
      transactions: Array.from({ length: 12 }, (_, i) => ({ id: i + 1, label: `Item ${i + 1}`, amount: 1, category: 'Other', type: 'expense', date: '2026-01-01' })) };
    localStorage.setItem('finsim_state', JSON.stringify(state));
    renderList();
    expect(screen.getByText(/Page 1 of 2/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText(/Page 2 of 2/)).toBeInTheDocument();
  });
});
