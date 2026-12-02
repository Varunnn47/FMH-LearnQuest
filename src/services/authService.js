import { jget, store } from './storage';
import { blankProgress, demoProgress } from '../utils/progress';

const USERS_KEY = 'lq_users';
const SESSION_KEY = 'lq_session';
const THEME_KEY = 'lq_theme';

/* Prototype only: client-side FNV-1a hash. Replace with real server-side auth in production. */
export const hashPassword = (s) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
};

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function loadUsers() {
  const parsed = jget(USERS_KEY, {});
  return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
}

export function saveUsers(users) {
  store.set(USERS_KEY, JSON.stringify(users));
}

export function loadSessionEmail(users) {
  const email = store.get(SESSION_KEY);
  if (email && users && users[email]) return email;
  return null;
}

export function saveSessionEmail(email) {
  if (email) store.set(SESSION_KEY, email);
  else store.del(SESSION_KEY);
}

export function loadThemePref() {
  const th = store.get(THEME_KEY);
  return th === 'dark' || th === 'light' ? th : null;
}

export function saveThemePref(theme) {
  store.set(THEME_KEY, theme);
}

export function createDemoUserRecord() {
  return {
    name: 'Demo Student',
    pw: hashPassword('demo1234'),
    interest: 'web',
    joined: Date.now() - 6 * 864e5,
    bio: 'Learning web development one level at a time.',
    gh: '',
    demo: 1,
    p: demoProgress(),
  };
}

export function createUserRecord({ name, password, interest }) {
  return {
    name,
    pw: hashPassword(password),
    interest,
    joined: Date.now(),
    bio: '',
    gh: '',
    p: blankProgress(),
  };
}
