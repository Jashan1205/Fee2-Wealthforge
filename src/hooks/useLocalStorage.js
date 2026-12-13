import { useState, useEffect } from 'react';

// `init` may be a value or a function; `revive` turns a saved value into state (return null to discard it).
export default function useLocalStorage(key, init, revive = (v) => v) {
  const [value, setValue] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      const revived = saved == null ? null : revive(saved);
      if (revived != null) return revived;
    } catch {
      // corrupt or unavailable storage: fall back to init
    }
    return typeof init === 'function' ? init() : init;
  });

  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage full or blocked */ }
  }, [key, value]);

  return [value, setValue];
}
