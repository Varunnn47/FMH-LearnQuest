import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { loadThemePref, saveThemePref } from '../services/authService';

const ThemeContext = createContext(null);

function getEffectiveTheme(explicit) {
  if (explicit === 'dark' || explicit === 'light') return explicit;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function ThemeProvider({ children }) {
  const [explicitTheme, setExplicitTheme] = useState(() => loadThemePref());
  const [systemDark, setSystemDark] = useState(() =>
    window.matchMedia('(prefers-color-scheme: dark)').matches
  );

  useEffect(() => {
    if (explicitTheme === 'dark' || explicitTheme === 'light') {
      document.documentElement.setAttribute('data-theme', explicitTheme);
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
  }, [explicitTheme]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e) => setSystemDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const effectiveTheme = explicitTheme || (systemDark ? 'dark' : 'light');

  const toggleTheme = useCallback(() => {
    const next = getEffectiveTheme(explicitTheme) === 'dark' ? 'light' : 'dark';
    setExplicitTheme(next);
    saveThemePref(next);
  }, [explicitTheme]);

  return (
    <ThemeContext.Provider value={{ theme: effectiveTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
