import { store } from './storage';

const THEME_KEY = 'lq_theme';

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function loadThemePref() {
  const theme = store.get(THEME_KEY);
  return theme === 'dark' || theme === 'light' ? theme : null;
}

export function saveThemePref(theme) {
  store.set(THEME_KEY, theme);
}
