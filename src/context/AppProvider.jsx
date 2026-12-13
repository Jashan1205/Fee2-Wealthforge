import React, { useEffect, useCallback, useMemo } from 'react';
import useLocalStorage from '../hooks/useLocalStorage';
import useExchangeRates from '../hooks/useExchangeRates';
import { defaultState, loadState } from '../state';
import { AppContext } from './appContext';

// Global state = data shared by many views (money data, theme, currency, rates).
// Local UI state (open modals, sidebar) stays in the component that owns it.
export const AppProvider = ({ children }) => {
  const [appState, setAppState] = useLocalStorage('finsim_state', defaultState, loadState);
  const rates = useExchangeRates();

  useEffect(() => {
    document.documentElement.classList.toggle('dark', appState.theme === 'dark');
  }, [appState.theme]);

  const updateState = useCallback((updater) => {
    setAppState(prev => ({ ...prev, ...(typeof updater === 'function' ? updater(prev) : updater) }));
  }, [setAppState]);

  const reset = useCallback(() => setAppState(defaultState()), [setAppState]);

  const value = useMemo(() => ({ appState, rates, updateState, reset }), [appState, rates, updateState, reset]);
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};
