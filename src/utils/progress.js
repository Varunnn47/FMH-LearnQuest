import { RM } from '../constants/roadmaps';
import { BADGES, DAILY, LVL, PXP, TITLES, WEEKLY, XP } from '../constants/gamification';
import { dayOfYear, daysAgo, today, weekKey } from './date';

export const dailyC = () => DAILY[dayOfYear() % DAILY.length];

export const weeklyC = () => WEEKLY[parseInt(weekKey().slice(-2), 10) % WEEKLY.length];

export const lvl = (xp) => {
  const n = Math.floor(xp / LVL) + 1;
  return {
    n,
    title: TITLES[Math.min(n - 1, TITLES.length - 1)],
    into: xp % LVL,
    pct: ((xp % LVL) / LVL) * 100,
    next: LVL - (xp % LVL),
  };
};

export const streak = (p) => (p.lastDay === today() || p.lastDay === daysAgo(1) ? p.streak : 0);

export const msKey = (r, i, j) => `${r}-${i}-${j}`;

export const stageDone = (p, r, i) =>
  RM[r].stages[i].m.filter((_, j) => Boolean(p.done[msKey(r, i, j)])).length;

export const stageComplete = (p, r, i) => stageDone(p, r, i) === RM[r].stages[i].m.length;

export const stageUnlocked = (p, r, i) => i === 0 || stageComplete(p, r, i - 1);

export const rmPct = (p, r) => {
  let t = 0;
  let d = 0;
  RM[r].stages.forEach((s, i) => {
    t += s.m.length;
    d += stageDone(p, r, i);
  });
  return Math.round((d / t) * 100);
};

export const currentStage = (p, r) => {
  const st = RM[r].stages;
  for (let i = 0; i < st.length; i += 1) {
    if (!stageComplete(p, r, i)) return i;
  }
  return st.length - 1;
};

export const pstatus = (p, id) => (p.proj[id] && p.proj[id].s) || 'todo';

export const initials = (n) =>
  n
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase() || '?';

export const blankProgress = () => ({
  xp: 0,
  done: {},
  cleared: {},
  proj: {},
  saved: {},
  ch: {},
  started: {},
  votes: {},
  badges: {},
  days: {},
  streak: 0,
  best: 0,
  lastDay: '',
  lastRm: '',
  log: [],
});

export function normalizeProgress(raw) {
  const base = blankProgress();
  if (!raw || typeof raw !== 'object') return base;
  return {
    ...base,
    ...raw,
    xp: typeof raw.xp === 'number' && Number.isFinite(raw.xp) ? raw.xp : 0,
    done: raw.done && typeof raw.done === 'object' ? raw.done : {},
    cleared: raw.cleared && typeof raw.cleared === 'object' ? raw.cleared : {},
    proj: raw.proj && typeof raw.proj === 'object' ? raw.proj : {},
    saved: raw.saved && typeof raw.saved === 'object' ? raw.saved : {},
    ch: raw.ch && typeof raw.ch === 'object' ? raw.ch : {},
    started: raw.started && typeof raw.started === 'object' ? raw.started : {},
    votes: raw.votes && typeof raw.votes === 'object' ? raw.votes : {},
    badges: raw.badges && typeof raw.badges === 'object' ? raw.badges : {},
    days: raw.days && typeof raw.days === 'object' ? raw.days : {},
    streak: typeof raw.streak === 'number' && Number.isFinite(raw.streak) ? raw.streak : 0,
    best: typeof raw.best === 'number' && Number.isFinite(raw.best) ? raw.best : 0,
    lastDay: typeof raw.lastDay === 'string' ? raw.lastDay : '',
    lastRm: typeof raw.lastRm === 'string' ? raw.lastRm : '',
    log: Array.isArray(raw.log) ? raw.log : [],
  };
}

export function demoProgress() {
  const p = blankProgress();
  [0, 1, 2].forEach((j) => {
    p.done[msKey('web', 0, j)] = 1;
  });
  [0, 1].forEach((j) => {
    p.done[msKey('web', 1, j)] = 1;
  });
  p.cleared['web-0'] = 1;
  p.proj['web-0'] = { s: 'done', repo: '' };
  p.saved['web-0-0'] = 1;
  p.saved['web-1-0'] = 1;
  p.ch[`d-${daysAgo(1)}`] = 1;
  p.xp = 5 * XP.ms + XP.clear + PXP.Beginner + XP.daily;
  p.started.web = 1;
  p.lastRm = 'web';
  p.streak = 4;
  p.best = 4;
  p.lastDay = daysAgo(1);
  for (let i = 1; i <= 4; i += 1) {
    p.days[daysAgo(i)] = 1;
  }
  const n = Date.now();
  const D = 864e5;
  ['first-step', 'level-clear', 'first-build', 'on-a-roll', 'challenger'].forEach((b, i) => {
    p.badges[b] = n - D * (4 - (i % 3));
  });
  p.log = [
    { t: n - D, m: 'Completed the daily challenge' },
    { t: n - D * 2, m: 'Completed a milestone in Web Level 2' },
    { t: n - D * 3, m: 'Completed project: Personal portfolio website' },
    { t: n - D * 3, m: 'Cleared Web Level 1' },
  ];
  return p;
}

export function touchStreak(p) {
  const t = today();
  p.days[t] = 1;
  if (p.lastDay === t) return;
  p.streak = p.lastDay === daysAgo(1) ? p.streak + 1 : 1;
  p.lastDay = t;
  p.best = Math.max(p.best, p.streak);
}

export function appendLog(p, message) {
  p.log.unshift({ t: Date.now(), m: message });
  p.log = p.log.slice(0, 20);
}

export function evaluateBadges(p) {
  const unlocked = [];
  BADGES.forEach((b) => {
    if (!p.badges[b[0]] && b[3](p)) {
      p.badges[b[0]] = Date.now();
      unlocked.push(b[1]);
    }
  });
  return unlocked;
}

export function cloneProgress(p) {
  return {
    ...p,
    done: { ...p.done },
    cleared: { ...p.cleared },
    proj: Object.fromEntries(Object.entries(p.proj).map(([k, v]) => [k, { ...v }])),
    saved: { ...p.saved },
    ch: { ...p.ch },
    started: { ...p.started },
    votes: { ...p.votes },
    badges: { ...p.badges },
    days: { ...p.days },
    log: [...p.log],
  };
}
