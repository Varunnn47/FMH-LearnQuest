import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockSupabaseState = vi.hoisted(() => ({
  sessionUser: null,
  profiles: {},
  progressByUser: {},
  authUsers: {},
  lastResetEmail: null,
  listeners: new Set(),
}));

vi.mock('../services/supabaseClient', () => {
  const emitAuth = (event, user) => {
    const session = user ? { user } : null;
    mockSupabaseState.listeners.forEach((cb) => cb(event, session));
  };

  const supabase = {
    auth: {
      onAuthStateChange(cb) {
        mockSupabaseState.listeners.add(cb);
        cb(
          'INITIAL_SESSION',
          mockSupabaseState.sessionUser ? { user: mockSupabaseState.sessionUser } : null
        );
        return {
          data: {
            subscription: {
              unsubscribe: () => mockSupabaseState.listeners.delete(cb),
            },
          },
        };
      },
      async signInWithPassword({ email, password }) {
        const record = mockSupabaseState.authUsers[email];
        if (!record || record.password !== password) {
          return { data: { user: null, session: null }, error: { message: 'Invalid credentials' } };
        }
        mockSupabaseState.sessionUser = record.user;
        emitAuth('SIGNED_IN', record.user);
        return { data: { user: record.user, session: { user: record.user } }, error: null };
      },
      async signUp({ email, password, options }) {
        if (mockSupabaseState.authUsers[email]) {
          return {
            data: { user: null, session: null },
            error: { message: 'User already registered' },
          };
        }
        const id = `user-${Object.keys(mockSupabaseState.authUsers).length + 1}`;
        const user = {
          id,
          email,
          user_metadata: options?.data || {},
        };
        mockSupabaseState.authUsers[email] = { password, user };
        mockSupabaseState.profiles[id] = {
          id,
          full_name: options?.data?.full_name || 'Student',
          interest: options?.data?.interest || 'web',
          bio: '',
          github_url: '',
          created_at: new Date().toISOString(),
        };
        mockSupabaseState.sessionUser = user;
        emitAuth('SIGNED_IN', user);
        return { data: { user, session: { user } }, error: null };
      },
      async signOut() {
        mockSupabaseState.sessionUser = null;
        emitAuth('SIGNED_OUT', null);
        return { error: null };
      },
      async resetPasswordForEmail(email) {
        mockSupabaseState.lastResetEmail = email;
        return { data: {}, error: null };
      },
    },
    from(table) {
      return {
        select() {
          return {
            eq(_col, id) {
              const row =
                table === 'profiles'
                  ? mockSupabaseState.profiles[id] || null
                  : mockSupabaseState.progressByUser[id] || null;
              return {
                async single() {
                  return row
                    ? { data: row, error: null }
                    : { data: null, error: { message: 'Not found' } };
                },
                async maybeSingle() {
                  return { data: row, error: null };
                },
              };
            },
          };
        },
        async upsert(payload) {
          if (table === 'user_progress') {
            mockSupabaseState.progressByUser[payload.user_id] = payload;
          }
          return { error: null };
        },
        update(values) {
          return {
            async eq(_col, id) {
              if (table === 'profiles' && mockSupabaseState.profiles[id]) {
                mockSupabaseState.profiles[id] = {
                  ...mockSupabaseState.profiles[id],
                  ...values,
                };
              }
              return { error: null };
            },
          };
        },
      };
    },
  };

  return { isSupabaseConfigured: true, supabase };
});

import App from '../App';

function renderAt(path) {
  window.history.pushState({}, '', path);
  return render(<App />);
}

function seedUser({
  id = 'user-1',
  email = 'student@college.edu',
  password = 'Password123!',
  name = 'Student User',
  interest = 'web',
  progress = undefined,
} = {}) {
  const user = { id, email, user_metadata: { full_name: name, interest } };
  mockSupabaseState.authUsers[email] = { password, user };
  mockSupabaseState.profiles[id] = {
    id,
    full_name: name,
    interest,
    bio: '',
    github_url: '',
    created_at: new Date().toISOString(),
  };
  if (progress !== undefined) {
    mockSupabaseState.progressByUser[id] = { user_id: id, progress };
  }
}

async function loginSeededUser(user, email = 'student@college.edu', password = 'Password123!') {
  await user.type(await screen.findByLabelText('Email'), email);
  await user.type(screen.getByLabelText('Password'), password);
  await user.click(screen.getByRole('button', { name: 'Log in' }));
}

describe('LearnQuest React + Supabase Integration', () => {
  beforeEach(() => {
    mockSupabaseState.sessionUser = null;
    mockSupabaseState.profiles = {};
    mockSupabaseState.progressByUser = {};
    mockSupabaseState.authUsers = {};
    mockSupabaseState.lastResetEmail = null;
    mockSupabaseState.listeners.clear();
  });

  it('renders landing page without demo button and toggles theme with persistence', async () => {
    const user = userEvent.setup();
    renderAt('/');

    expect(
      await screen.findByRole('heading', { name: 'Learn something. Build something. Show it.' })
    ).toBeInTheDocument();
    expect(screen.getByText('Every level answers five questions')).toBeInTheDocument();
    expect(screen.getByText('Three roadmaps to start')).toBeInTheDocument();
    expect(screen.getByText('Android Development')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Try the demo/i })).not.toBeInTheDocument();

    const themeBtn = screen.getByRole('button', { name: /Switch to dark theme/i });
    await user.click(themeBtn);
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(localStorage.getItem('lq_theme')).toBe('dark');

    await user.click(screen.getByRole('button', { name: /Switch to light theme/i }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(localStorage.getItem('lq_theme')).toBe('light');
  });

  it('guards protected routes, shows login notice, and redirects after login', async () => {
    const user = userEvent.setup();
    seedUser({ name: 'Aarav Sharma' });
    renderAt('/roadmap/web');

    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    expect(screen.getByText('Log in to continue.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Try the demo/i })).not.toBeInTheDocument();

    await loginSeededUser(user);

    expect(
      await screen.findByRole('heading', { name: 'Web Development', level: 1 })
    ).toBeInTheDocument();

    await user.click(screen.getAllByRole('link', { name: 'Profile' })[0]);
    expect(await screen.findByRole('heading', { name: 'Profile' })).toBeInTheDocument();
    expect(screen.queryByText(/Invalid Date/i)).not.toBeInTheDocument();
  });

  it('validates login, signup with Supabase + password strength meter, and forgot password', async () => {
    const user = userEvent.setup();
    renderAt('/login');

    await user.click(await screen.findByRole('button', { name: 'Log in' }));
    expect(
      screen.getByText('Enter a valid email address, like name@college.edu.')
    ).toBeInTheDocument();
    expect(screen.getByText('Enter your password.')).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Forgot password?' }));
    expect(
      await screen.findByRole('heading', { name: 'Reset your password' })
    ).toBeInTheDocument();
    await user.type(screen.getByLabelText('Email'), 'student@college.edu');
    await user.click(screen.getByRole('button', { name: 'Send reset link' }));
    expect(await screen.findByRole('heading', { name: 'Check your inbox' })).toBeInTheDocument();
    expect(screen.getByText('student@college.edu')).toBeInTheDocument();
    expect(mockSupabaseState.lastResetEmail).toBe('student@college.edu');

    await user.click(screen.getByRole('link', { name: 'Back to log in' }));
    await user.click(await screen.findByRole('link', { name: 'Create an account' }));

    expect(
      await screen.findByRole('heading', { name: 'Create your account' })
    ).toBeInTheDocument();

    const pwInput = screen.getByLabelText('Password');
    await user.type(pwInput, 'Abcd1234!xyz');
    expect(screen.getByText('Strong password')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Full name'), 'Priya Nair');
    await user.type(screen.getByLabelText('Email'), 'priya@college.edu');
    await user.selectOptions(
      screen.getByLabelText('Which roadmap do you want to start with?'),
      'uiux'
    );
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(
      await screen.findByRole('heading', { name: /Welcome back, Priya/i }, { timeout: 2000 })
    ).toBeInTheDocument();
  });

  it('handles roadmap milestones, stage unlocking, XP, and resource bookmarks', async () => {
    const user = userEvent.setup();
    seedUser({
      name: 'Student User',
      progress: {
        xp: 170,
        done: { 'web-0-0': 1, 'web-0-1': 1, 'web-0-2': 1, 'web-1-0': 1, 'web-1-1': 1 },
        cleared: { 'web-0': 1 },
        started: { web: 1 },
        lastRm: 'web',
      },
    });
    renderAt('/login');

    await loginSeededUser(user);
    expect(await screen.findByRole('heading', { name: /Welcome back, Student/i })).toBeInTheDocument();

    await user.click(screen.getAllByRole('link', { name: /Explore/i })[0]);
    expect(await screen.findByRole('heading', { name: 'Explore roadmaps' })).toBeInTheDocument();

    const voteBtn = screen.getAllByRole('button', { name: 'Vote for this' })[0];
    await user.click(voteBtn);
    expect(screen.getByRole('button', { name: 'Voted' })).toBeInTheDocument();

    await user.click(screen.getAllByRole('link', { name: 'Continue' })[0]);
    expect(
      await screen.findByRole('heading', { name: 'Web Development', level: 1 })
    ).toBeInTheDocument();

    const checkboxes = screen.getAllByRole('checkbox');
    expect(checkboxes).toHaveLength(3);
    expect(checkboxes[2]).toHaveAttribute('aria-checked', 'false');

    await user.click(checkboxes[2]);
    expect(checkboxes[2]).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('button', { name: /Go to Level 3/i })).toBeInTheDocument();

    const lockedLevel4 = screen.getByRole('button', { name: /Level 4:.*locked/i });
    await user.click(lockedLevel4);
    expect(
      await screen.findByText('Finish all Level 3 milestones to unlock Level 4.')
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Go to Level 3/i }));
    expect(
      screen.getByRole('heading', { name: /Level 3: React and frontend/i })
    ).toBeInTheDocument();
  });

  it('filters projects and resources, updates URL params, and saves project repo links', async () => {
    const user = userEvent.setup();
    seedUser({
      name: 'Student User',
      progress: {
        saved: { 'web-0-0': 1 },
      },
    });
    renderAt('/login');
    await loginSeededUser(user);
    await screen.findByRole('heading', { name: /Welcome back, Student/i });

    await user.click(screen.getAllByRole('link', { name: 'Projects' })[0]);
    expect(await screen.findByRole('heading', { name: 'Projects' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'AI and ML' }));
    await user.selectOptions(screen.getByLabelText('Difficulty'), 'Advanced');
    expect(window.location.search).toContain('rid=ai');
    expect(window.location.search).toContain('diff=Advanced');
    expect(screen.getByText('Document Q&A assistant')).toBeInTheDocument();

    await user.click(screen.getAllByRole('button', { name: 'View details' })[0]);
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Start project' }));

    const repoInput = within(dialog).getByLabelText('Repository link (optional)');
    await user.type(repoInput, 'http://bad-url');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));
    expect(within(dialog).getByText('Start the link with https://')).toBeInTheDocument();

    await user.clear(repoInput);
    await user.type(repoInput, 'https://github.com/student/doc-qa');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Link saved')).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    await user.click(screen.getAllByRole('link', { name: 'Resources' })[0]);
    expect(await screen.findByRole('heading', { name: 'Resources' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Saved only/i }));
    expect(screen.getByText('MDN: Learn web development')).toBeInTheDocument();
  });

  it('handles challenges, profile edit persisted to Supabase, progress reset, and logout', async () => {
    const user = userEvent.setup();
    renderAt('/signup');

    await user.type(await screen.findByLabelText('Full name'), 'Varun Goud');
    await user.type(screen.getByLabelText('Email'), 'varun@college.edu');
    await user.type(screen.getByLabelText('Password'), 'SecurePass123!');
    await user.click(screen.getByRole('button', { name: 'Create account' }));
    await screen.findByRole('heading', { name: /Welcome back, Varun/i });

    await user.click(screen.getAllByRole('link', { name: 'Challenges' })[0]);
    expect(await screen.findByRole('heading', { name: 'Challenges' })).toBeInTheDocument();
    const completeBtns = screen.getAllByRole('button', { name: 'Mark complete' });
    await user.click(completeBtns[0]);
    expect(await screen.findByText('+30 XP')).toBeInTheDocument();
    expect(mockSupabaseState.progressByUser['user-1']?.progress?.xp).toBe(30);

    await user.click(screen.getAllByRole('link', { name: 'Profile' })[0]);
    expect(await screen.findByRole('heading', { name: 'Profile' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Edit profile' }));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText('Short bio'), 'Building React apps.');
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText('Profile saved')).toBeInTheDocument();
    expect(mockSupabaseState.profiles['user-1']?.bio).toBe('Building React apps.');

    await user.click(screen.getByRole('button', { name: 'Reset progress' }));
    const resetDlg = await screen.findByRole('dialog');
    await user.click(within(resetDlg).getByRole('button', { name: 'Reset progress' }));
    expect(await screen.findByText('Progress reset')).toBeInTheDocument();

    await user.click(screen.getAllByRole('button', { name: 'Log out' })[0]);
    const logoutDlg = await screen.findByRole('dialog');
    await user.click(within(logoutDlg).getByRole('button', { name: 'Log out' }));
    expect(
      await screen.findByRole('heading', { name: 'Learn something. Build something. Show it.' })
    ).toBeInTheDocument();
  });

  it('renders 404 page on unknown routes and redirects legacy roadmap routes', async () => {
    const user = userEvent.setup();
    seedUser({ name: 'Student User' });
    const firstRender = renderAt('/this-route-does-not-exist');
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
    firstRender.unmount();

    renderAt('/login');
    await loginSeededUser(user);
    await screen.findByRole('heading', { name: /Welcome back, Student/i });

    window.history.pushState({}, '', '/roadmap-uiux');
    fireEvent(window, new PopStateEvent('popstate'));
    expect(
      await screen.findByRole('heading', { name: 'UI/UX Design', level: 1 })
    ).toBeInTheDocument();
  });

  it('normalizes empty DB progress objects and null full_name gracefully', async () => {
    const user = userEvent.setup();
    mockSupabaseState.authUsers['empty@college.edu'] = {
      password: 'Password123!',
      user: { id: 'u-empty', email: 'empty@college.edu', user_metadata: {} },
    };
    mockSupabaseState.profiles['u-empty'] = {
      id: 'u-empty',
      full_name: null,
      interest: null,
      bio: null,
      github_url: null,
      created_at: new Date().toISOString(),
    };
    mockSupabaseState.progressByUser['u-empty'] = { user_id: 'u-empty', progress: {} };

    renderAt('/login');
    await loginSeededUser(user, 'empty@college.edu', 'Password123!');

    expect(
      await screen.findByRole('heading', { name: /Welcome back, empty$/i })
    ).toBeInTheDocument();
  });
});
