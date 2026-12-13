import { describe, it, expect } from 'vitest';
import { queryTransactions } from './transactions';

const make = (n) => Array.from({ length: n }, (_, i) => ({
  id: i + 1, label: i % 2 ? `Coffee ${i}` : `Rent ${i}`, amount: i + 1,
  category: i % 2 ? 'Dining' : 'Rent', type: 'expense', date: `2026-01-${String(i + 1).padStart(2, '0')}`,
}));

describe('queryTransactions', () => {
  it('paginates', () => {
    const r = queryTransactions(make(25), { page: 3 });
    expect(r).toMatchObject({ total: 25, pages: 3, page: 3 });
    expect(r.items).toHaveLength(5);
  });
  it('clamps an out-of-range page', () => {
    expect(queryTransactions(make(5), { page: 9 }).page).toBe(1);
  });
  it('searches case-insensitively', () => {
    const r = queryTransactions(make(10), { search: 'COFFEE' });
    expect(r.total).toBe(5);
  });
  it('filters by category', () => {
    expect(queryTransactions(make(10), { category: 'Rent' }).total).toBe(5);
  });
  it('sorts by amount and by date', () => {
    expect(queryTransactions(make(5), { sort: 'highest' }).items[0].amount).toBe(5);
    expect(queryTransactions(make(5), { sort: 'oldest' }).items[0].id).toBe(1);
    expect(queryTransactions(make(5), { sort: 'newest' }).items[0].id).toBe(5);
  });
  it('handles an empty list', () => {
    expect(queryTransactions([])).toMatchObject({ items: [], total: 0, pages: 1, page: 1 });
  });
});
