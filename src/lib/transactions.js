export const TX_CATEGORIES = ['Rent', 'Groceries', 'Insurance', 'Utilities', 'Entertainment', 'Dining', 'Salary', 'Other'];

export const SORTS = {
  newest: { label: 'Newest first', cmp: (a, b) => b.date.localeCompare(a.date) || b.id - a.id },
  oldest: { label: 'Oldest first', cmp: (a, b) => a.date.localeCompare(b.date) || a.id - b.id },
  highest: { label: 'Highest amount', cmp: (a, b) => b.amount - a.amount },
  lowest: { label: 'Lowest amount', cmp: (a, b) => a.amount - b.amount },
};

// Search + filter + sort + paginate in one pure function (easy to test).
export function queryTransactions(list, { search = '', category = 'all', sort = 'newest', page = 1, pageSize = 10 } = {}) {
  const q = search.trim().toLowerCase();
  const filtered = list
    .filter(t => (category === 'all' || t.category === category) && (!q || t.label.toLowerCase().includes(q)))
    .sort((SORTS[sort] || SORTS.newest).cmp);
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(Math.max(1, page), pages);
  return { items: filtered.slice((current - 1) * pageSize, current * pageSize), total: filtered.length, pages, page: current };
}
