import { useState, useEffect, useCallback } from 'react';

const RATES_URL = import.meta.env.VITE_RATES_URL || 'https://open.er-api.com/v6/latest/USD';
const CACHE_KEY = 'finsim_rates';
const MAX_AGE = 3600000; // 1 hour
const RETRIES = 2;

const readCache = () => {
  try { return JSON.parse(localStorage.getItem(CACHE_KEY)); } catch { return null; }
};
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

// status: 'loading' | 'success' | 'error'. On error, rates fall back to the last cache, then USD only.
export default function useExchangeRates() {
  const [state, setState] = useState(() => {
    const c = readCache();
    return { rates: c?.rates || { USD: 1 }, status: 'loading', error: null, updatedAt: c?.ts || null };
  });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const cache = readCache();
    if (cache?.rates && Date.now() - cache.ts < MAX_AGE) {
      setState({ rates: cache.rates, status: 'success', error: null, updatedAt: cache.ts });
      return;
    }
    const controller = new AbortController();
    setState(s => ({ ...s, status: 'loading', error: null }));

    (async () => {
      for (let i = 0; i <= RETRIES; i++) {
        try {
          const res = await fetch(RATES_URL, { signal: controller.signal });
          if (!res.ok) throw new Error('HTTP ' + res.status);
          const data = await res.json();
          if (!data?.rates?.EUR) throw new Error('Unexpected response');
          const ts = Date.now();
          localStorage.setItem(CACHE_KEY, JSON.stringify({ rates: data.rates, ts }));
          setState({ rates: data.rates, status: 'success', error: null, updatedAt: ts });
          return;
        } catch (e) {
          if (controller.signal.aborted) return;
          if (i < RETRIES) await sleep(1000 * (i + 1));
          else setState(s => ({ ...s, status: 'error', error: e.message }));
        }
      }
    })();
    return () => controller.abort();
  }, [attempt]);

  const retry = useCallback(() => setAttempt(a => a + 1), []);
  return { ...state, retry };
}
