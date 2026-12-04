import { store } from './storage';

const THEME_KEY = 'lq_theme';

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function loadThemePref() {
  const th = store.get(THEME_KEY);
  return th === 'dark' || th === 'light' ? th : null;
}

export function saveThemePref(theme) {
  store.set(THEME_KEY, theme);
}
