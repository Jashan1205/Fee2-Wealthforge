import React, { useEffect, useState } from 'react';

export const toastEvent = new EventTarget();

export const toast = (message, type = 'error') => {
  toastEvent.dispatchEvent(new CustomEvent('toast', { detail: { message, type } }));
};

const Toast = () => {
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    const handleToast = (e) => {
      const id = Date.now() + Math.random();
      setToasts(prev => [...prev, { id, ...e.detail }]);
      setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== id));
      }, 3500);
    };
    toastEvent.addEventListener('toast', handleToast);
    return () => toastEvent.removeEventListener('toast', handleToast);
  }, []);

  useEffect(() => {
    if (window.lucide) {
      window.lucide.createIcons();
    }
  }, [toasts]);

  return (
    <div className="fixed bottom-4 right-4 z-[99] flex flex-col gap-2">
      {toasts.map(t => (
        <div key={t.id} className={`px-4 py-3 rounded-xl shadow-xl text-white font-semibold flex items-center gap-2 animate-slide-in ${t.type === 'error' ? 'bg-red-500' : 'bg-emerald-500'}`}>
          <i data-lucide={t.type === 'error' ? 'alert-circle' : 'check-circle'} className="w-5 h-5"></i>
          {t.message}
        </div>
      ))}
    </div>
  );
};

export default Toast;
