import { useState, useEffect } from 'react';

const RATES_URL = 'https://open.er-api.com/v6/latest/USD';
const CACHE_KEY = 'finsim_rates';
const MAX_AGE = 3600000; // 1 hour

export default function useExchangeRates() {
  const [rates, setRates] = useState({ USD: 1 });

  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      try {
        const cache = JSON.parse(localStorage.getItem(CACHE_KEY));
        if (cache?.rates && Date.now() - cache.ts < MAX_AGE) {
          setRates(cache.rates);
          return;
        }
        const res = await fetch(RATES_URL, { signal: controller.signal });
        const data = await res.json();
        if (data?.rates?.EUR) {
          setRates(data.rates);
          localStorage.setItem(CACHE_KEY, JSON.stringify({ rates: data.rates, ts: Date.now() }));
        }
      } catch {
        // keep the USD-only fallback
      }
    })();
    return () => controller.abort();
  }, []);

  return rates;
}
