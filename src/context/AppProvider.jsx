import React, { useEffect, useCallback, useMemo } from 'react';
import useLocalStorage from '../hooks/useLocalStorage';
import useExchangeRates from '../hooks/useExchangeRates';
import { defaultState, loadState } from '../state';
import { toast } from '../components/toastEvent';
import { AppContext } from './appContext';

// Global state = data shared by many views (money data, theme, currency, rates).
// Local UI state (open modals, sidebar) stays in the component that owns it.
export const AppProvider = ({ children }) => {
  const [appState, setAppState] = useLocalStorage('finsim_state', defaultState, loadState);
  const { rates, status, updatedAt, retry } = useExchangeRates();
  const ratesInfo = useMemo(() => ({ status, updatedAt, retry }), [status, updatedAt, retry]);

  useEffect(() => {
    if (status === 'error') toast('Could not load live exchange rates. Using saved rates.');
  }, [status]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', appState.theme === 'dark');
  }, [appState.theme]);

  const updateState = useCallback((updater) => {
    setAppState(prev => ({ ...prev, ...(typeof updater === 'function' ? updater(prev) : updater) }));
  }, [setAppState]);

  const reset = useCallback(() => setAppState(defaultState()), [setAppState]);

  const value = useMemo(() => ({ appState, rates, ratesInfo, updateState, reset }), [appState, rates, ratesInfo, updateState, reset]);
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};
