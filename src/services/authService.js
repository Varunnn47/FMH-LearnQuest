import { store } from './storage';
import { demoProgress } from '../utils/progress';

const THEME_KEY = 'lq_theme';

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function loadThemePref() {
  const th = store.get(THEME_KEY);
  return th === 'dark' || th === 'light' ? th : null;
}

export function saveThemePref(theme) {
  store.set(THEME_KEY, theme);
}

export function createDemoUserRecord() {
  const joinedAt = Date.now() - 6 * 864e5;
  return {
    name: 'Demo Student',
    interest: 'web',
    joined: joinedAt,
    joinedAt,
    bio: 'Learning web development one level at a time.',
    gh: '',
    demo: 1,
    p: demoProgress(),
  };
}
