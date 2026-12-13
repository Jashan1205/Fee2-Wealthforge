import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import useExchangeRates from './useExchangeRates';

const ok = (rates) => ({ ok: true, json: async () => ({ rates }) });

describe('useExchangeRates', () => {
  beforeEach(() => { vi.stubGlobal('fetch', vi.fn()); });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

  it('loads rates and caches them', async () => {
    fetch.mockResolvedValue(ok({ USD: 1, EUR: 0.9 }));
    const { result } = renderHook(() => useExchangeRates());
    expect(result.current.status).toBe('loading');
    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(result.current.rates.EUR).toBe(0.9);
    expect(JSON.parse(localStorage.getItem('finsim_rates')).rates.EUR).toBe(0.9);
  });

  it('uses a fresh cache without calling the network', async () => {
    localStorage.setItem('finsim_rates', JSON.stringify({ rates: { USD: 1, EUR: 0.5 }, ts: Date.now() }));
    const { result } = renderHook(() => useExchangeRates());
    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(result.current.rates.EUR).toBe(0.5);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('retries, then reports an error and keeps USD-only rates', async () => {
    vi.useFakeTimers();
    fetch.mockRejectedValue(new Error('offline'));
    const { result } = renderHook(() => useExchangeRates());
    await act(async () => { await vi.advanceTimersByTimeAsync(5000); });
    expect(fetch).toHaveBeenCalledTimes(3); // first try + 2 retries
    expect(result.current.status).toBe('error');
    expect(result.current.error).toBe('offline');
    expect(result.current.rates).toEqual({ USD: 1 });
  });

  it('retry() fetches again after a failure', async () => {
    vi.useFakeTimers();
    fetch.mockRejectedValue(new Error('offline'));
    const { result } = renderHook(() => useExchangeRates());
    await act(async () => { await vi.advanceTimersByTimeAsync(5000); });
    expect(result.current.status).toBe('error');
    fetch.mockResolvedValue(ok({ USD: 1, EUR: 0.8 }));
    await act(async () => { result.current.retry(); await vi.advanceTimersByTimeAsync(100); });
    expect(result.current.status).toBe('success');
    expect(result.current.rates.EUR).toBe(0.8);
  });
});
