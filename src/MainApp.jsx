import React, { useState, useEffect, Suspense } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import ErrorBoundary from './components/ErrorBoundary';
import TourModal from './components/TourModal';
import Toast from './components/Toast';
import ConfirmModal from './components/ConfirmModal';
import { useApp } from './context/appContext';

const MainApp = ({ user, onLogout }) => {
  const { appState, updateState, reset, ratesInfo } = useApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const { pathname } = useLocation();
  useEffect(() => { setSidebarOpen(false); }, [pathname]);

  useEffect(() => {
    if (!appState.tourSeen) setTourOpen(true);
  }, [appState.tourSeen]);

  const closeTour = () => {
    setTourOpen(false);
    updateState({ tourSeen: true });
  };

  const confirmReset = () => {
    reset();
    setConfirmResetOpen(false);
  };

  return (
    <div className="flex min-h-screen relative">
      <Header 
        onMenuClick={() => setSidebarOpen(!sidebarOpen)} 
      />
      
      <Sidebar 
        user={user}
        onLogout={onLogout}
        theme={appState.theme}
        currency={appState.currency}
        onThemeToggle={() => updateState(s => ({ theme: s.theme === 'dark' ? 'light' : 'dark' }))}
        onCurrencyChange={(c) => updateState({ currency: c })}
        ratesInfo={ratesInfo}
        onReset={() => setConfirmResetOpen(true)}
        isOpen={sidebarOpen}
      />

      {sidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black/50 lg:hidden" 
          onClick={() => setSidebarOpen(false)}
        ></div>
      )}

      <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-10 py-6 lg:py-10 max-w-[1600px] mx-auto w-full pt-20 lg:pt-10">
        <ErrorBoundary>
          <Suspense fallback={<div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div></div>}>
            <Outlet context={{ onOpenTour: () => setTourOpen(true) }} />
          </Suspense>
        </ErrorBoundary>
      </main>

      <TourModal isOpen={tourOpen} onClose={closeTour} />
      <Toast />
      <ConfirmModal 
        isOpen={confirmResetOpen}
        title="Reset all progress?"
        message="Are you sure you want to completely reset the application? This cannot be undone."
        onConfirm={confirmReset}
        onCancel={() => setConfirmResetOpen(false)}
        confirmText="Reset"
        isDanger={true}
      />
    </div>
  );
};

export default MainApp;