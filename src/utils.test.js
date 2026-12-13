import { describe, it, expect } from 'vitest';
import { clamp, formatCurrency, budgetTotals, computeTax, computeHealthScore } from './utils';
import { defaultState } from './state';

describe('clamp', () => {
  it('limits a value to the range', () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-3, 0, 10)).toBe(0);
    expect(clamp(99, 0, 10)).toBe(10);
  });
});

describe('formatCurrency', () => {
  it('converts from USD with the given rate', () => {
    expect(formatCurrency(100, 'INR', { INR: 83 })).toBe('₹8,300');
  });
  it('falls back to rate 1 and the first currency for unknown codes', () => {
    expect(formatCurrency(1234, 'USD', {})).toBe('$1,234');
    expect(formatCurrency(10, 'XXX', {})).toBe('₹10');
  });
});

describe('budgetTotals', () => {
  it('splits needs and wants and computes savings', () => {
    const t = budgetTotals({
      income: { salary: 5000, sideHustle: 1000 },
      expenses: { rent: 1500, groceries: 500, entertainment: 400 },
    });
    expect(t).toEqual({ income: 6000, needs: 2000, wants: 400, expenses: 2400, savings: 3600 });
  });
  it('goes negative when overspending', () => {
    expect(budgetTotals({ income: { salary: 100 }, expenses: { rent: 300 } }).savings).toBe(-200);
  });
});

describe('computeTax', () => {
  const tax = (income, deductions = {}) => computeTax({ income, deductions });

  it('charges nothing up to the first slab', () => {
    expect(tax(250000).tax).toBe(0);
  });
  it('taxes each slice at its own rate', () => {
    // 250k@0% + 250k@5% + 500k@20% + 150k@30% = 157,500
    const r = tax(1150000);
    expect(r.tax).toBe(157500);
    expect(r.marginal).toBe(0.3);
    expect(r.perBracket).toHaveLength(4);
  });
  it('applies selected deductions only', () => {
    const r = tax(1200000, { std: true, '80c': true });
    expect(r.totalDed).toBe(200000);
    expect(r.taxable).toBe(1000000);
  });
  it('never produces negative taxable income', () => {
    expect(tax(10000, { '80c': true }).taxable).toBe(0);
  });
});

describe('computeHealthScore', () => {
  it('returns a whole score between 0 and 100 whose parts add up', () => {
    const { score, components } = computeHealthScore(defaultState());
    expect(Number.isInteger(score)).toBe(true);
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(100);
    expect(Math.round(components.reduce((s, c) => s + c.val, 0))).toBe(score);
  });
  it('scores lower when the budget is overspent', () => {
    const good = defaultState();
    const bad = defaultState();
    bad.budget.expenses.rent = 99999;
    expect(computeHealthScore(bad).score).toBeLessThan(computeHealthScore(good).score);
  });
});
