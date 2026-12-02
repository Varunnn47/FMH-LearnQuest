export const DAILY = [
  [
    'Rebuild a button three ways',
    'Style one HTML button with CSS only: default, hover and focus-visible states.',
    'web',
  ],
  [
    'Heuristic spot-check',
    "Open an app you use and name two of Nielsen's heuristics it breaks.",
    'uiux',
  ],
  [
    'Describe your data',
    'Load any CSV in a notebook and print its shape, column types and missing values.',
    'ai',
  ],
  [
    'Console detective',
    'Open DevTools on a site you use, find one request in the Network tab and note its status code and size.',
    'web',
  ],
  [
    'Contrast check',
    'Test the text and background colours of your favourite site and note the ratio.',
    'uiux',
  ],
  [
    'Explain a model in one sentence',
    'Pick linear regression, kNN or a decision tree and say what it predicts and from what.',
    'ai',
  ],
  [
    'Commit something small',
    'Make a Git commit in any project with a message that says why, not just what.',
    'web',
  ],
  [
    'Sketch before you pixel',
    'Sketch three layouts for one screen on paper in ten minutes.',
    'uiux',
  ],
  ['Plot one thing', 'Chart any dataset and write a one-line takeaway.', 'ai'],
  [
    'Fix one bug on purpose',
    'Break a small JavaScript function with a typo, then find and fix it using the console.',
    'web',
  ],
];

export const WEEKLY = [
  ['Ship a one-page site', 'Build and deploy a one-page site about something you care about.'],
  [
    'Redesign one screen',
    'Pick a screen that annoys you and redesign it, with before and after notes.',
  ],
  [
    'Train and compare two models',
    'Train two models on the same dataset and report which is better and why.',
  ],
  [
    'Read a codebase',
    'Read an open-source README and one source file, then write a five-line summary.',
  ],
  [
    'Teach a topic',
    'Write a 300-word explanation of something you learned this week and share it with a friend.',
  ],
];

export const XP = { ms: 20, clear: 50, daily: 30, weekly: 120 };
export const PXP = { Beginner: 80, Intermediate: 120, Advanced: 180 };
export const LVL = 250;
export const TITLES = [
  'Newcomer',
  'Explorer',
  'Tinkerer',
  'Builder',
  'Maker',
  'Architect',
  'Pathfinder',
  'Trailblazer',
];

export const nProj = (p) => Object.keys(p.proj).filter((k) => p.proj[k].s === 'done').length;

export const BADGES = [
  ['first-step', 'First step', 'Complete one milestone', (p) => Object.keys(p.done).length >= 1],
  [
    'level-clear',
    'Level clear',
    'Finish every milestone in a level',
    (p) => Object.keys(p.cleared).length >= 1,
  ],
  ['first-build', 'First build', 'Complete a project', (p) => nProj(p) >= 1],
  ['portfolio', 'Portfolio', 'Complete three projects', (p) => nProj(p) >= 3],
  ['on-a-roll', 'On a roll', 'Reach a 3-day streak', (p) => p.best >= 3],
  ['seven', 'Seven straight', 'Reach a 7-day streak', (p) => p.best >= 7],
  ['explorer', 'Explorer', 'Open all three roadmaps', (p) => Object.keys(p.started).length >= 3],
  [
    'challenger',
    'Challenger',
    'Complete a daily challenge',
    (p) => Object.keys(p.ch).some((k) => k[0] === 'd'),
  ],
  ['bookworm', 'Bookworm', 'Save five resources', (p) => Object.keys(p.saved).length >= 5],
  ['xp-500', '500 club', 'Earn 500 XP', (p) => p.xp >= 500],
];

export const BICON = {
  'first-step': 'flag',
  'level-clear': 'steps',
  'first-build': 'code',
  portfolio: 'grid',
  'on-a-roll': 'flame',
  seven: 'seven',
  explorer: 'compass',
  challenger: 'target',
  bookworm: 'bookmark',
  'xp-500': 'bolt',
};
