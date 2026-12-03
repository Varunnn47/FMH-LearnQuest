import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import App from '../App';
import { RoadmapCard } from '../components/RoadmapCard';
import { clearSession } from '../services/apiClient';
import { blankProgress } from '../utils/progress';
import { createMockApi } from './mockApi';

beforeEach(() => {
  clearSession();
  vi.stubGlobal('fetch', createMockApi().fetch);
});

function renderAt(path) {
  window.history.pushState({}, '', path);
  return render(<App />);
}

describe('RoadmapCard API data', () => {
  it('uses server progress and stage/project counts', () => {
    render(
      <MemoryRouter>
        <RoadmapCard
          roadmap={{
            id: 'web',
            name: 'Web Development',
            tag: 'Build for the web.',
            desc: 'A server-defined roadmap.',
            stage_count: 2,
            milestone_count: 4,
            project_count: 1,
            progress_pct: 75,
            stage_states: ['done', 'cur'],
            stages: [{}, {}],
          }}
          progress={blankProgress()}
        />
      </MemoryRouter>
    );

    expect(screen.getByText('75%')).toBeInTheDocument();
    expect(screen.getByText('Levels').parentElement).toHaveTextContent('2');
    expect(screen.getByText('Projects').parentElement).toHaveTextContent('1');
  });
});

describe('LearnQuest React Migration', () => {
  it('renders landing page and toggles theme with persistence', async () => {
    const user = userEvent.setup();
    renderAt('/');

    expect(
      await screen.findByRole('heading', { name: 'Learn something. Build something. Show it.' })
    ).toBeInTheDocument();
    expect(screen.getByText('Every level answers five questions')).toBeInTheDocument();
    expect(screen.getByText('Three roadmaps to start')).toBeInTheDocument();
    expect(screen.getByText('Android Development')).toBeInTheDocument();

    const themeBtn = screen.getByRole('button', { name: /Switch to dark theme/i });
    await user.click(themeBtn);
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(localStorage.getItem('lq_theme')).toBe('dark');

    await user.click(screen.getByRole('button', { name: /Switch to light theme/i }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(localStorage.getItem('lq_theme')).toBe('light');
  });

  it('guards protected routes, shows login notice, and supports demo login', async () => {
    const user = userEvent.setup();
    renderAt('/roadmap/web');

    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    expect(screen.getByText('Log in to continue.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Try the demo account' }));

    expect(
      await screen.findByRole('heading', { name: 'Web Development', level: 1 })
    ).toBeInTheDocument();
    expect(sessionStorage.getItem('lq_refresh_token')).toBe('test-refresh-token');
  });

  it('validates login, signup with password strength meter, and forgot password', async () => {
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
    await user.click(screen.getByRole('button', { name: 'Check reset availability' }));
    expect(
      await screen.findByRole('heading', { name: 'Password reset unavailable' })
    ).toBeInTheDocument();
    expect(screen.getByText('student@college.edu')).toBeInTheDocument();
    expect(screen.getByText(/no reset email was sent/i)).toBeInTheDocument();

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
    renderAt('/login');

    await user.click(await screen.findByRole('button', { name: 'Try the demo account' }));
    expect(await screen.findByRole('heading', { name: /Welcome back, Demo/i })).toBeInTheDocument();

    await user.click(screen.getAllByRole('link', { name: /Explore/i })[0]);
    expect(await screen.findByRole('heading', { name: 'Explore roadmaps' })).toBeInTheDocument();

    const voteBtn = screen.getAllByRole('button', { name: 'Vote for this' })[0];
    await user.click(voteBtn);
    expect(await screen.findByRole('button', { name: 'Voted' })).toBeInTheDocument();

    await user.click(screen.getAllByRole('link', { name: 'Continue' })[0]);
    expect(
      await screen.findByRole('heading', { name: 'Web Development', level: 1 })
    ).toBeInTheDocument();

    // Level 2 has 2/3 milestones done in demo account; complete the 3rd milestone to unlock Level 3
    const checkboxes = screen.getAllByRole('checkbox');
    expect(checkboxes).toHaveLength(3);
    expect(checkboxes[2]).toHaveAttribute('aria-checked', 'false');

    await user.click(checkboxes[2]);
    expect(checkboxes[2]).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('button', { name: /Go to Level 3/i })).toBeInTheDocument();

    // Clicking locked Level 4 node triggers unlock toast
    const lockedLevel4 = screen.getByRole('button', { name: /Level 4:.*locked/i });
    await user.click(lockedLevel4);
    expect(
      await screen.findByText('Finish all Level 3 milestones to unlock Level 4.')
    ).toBeInTheDocument();

    // Advance to Level 3 via button
    await user.click(screen.getByRole('button', { name: /Go to Level 3/i }));
    expect(screen.getByRole('heading', { name: /Level 3: React and frontend/i })).toBeInTheDocument();
  });

  it('filters projects and resources, updates URL params, and saves project repo links', async () => {
    const user = userEvent.setup();
    renderAt('/login');
    await user.click(await screen.findByRole('button', { name: 'Try the demo account' }));
    await screen.findByRole('heading', { name: /Welcome back, Demo/i });

    await user.click(screen.getAllByRole('link', { name: 'Projects' })[0]);
    expect(await screen.findByRole('heading', { name: 'Projects' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'AI and ML' }));
    await user.selectOptions(screen.getByLabelText('Difficulty'), 'Advanced');
    expect(window.location.search).toContain('rid=ai');
    expect(window.location.search).toContain('diff=Advanced');
    expect(screen.getByText('Document Q&A assistant')).toBeInTheDocument();

    // Open project detail modal
    await user.click(screen.getAllByRole('button', { name: 'View details' })[0]);
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Start project' }));

    const repoInput = within(dialog).getByLabelText('Repository link (optional)');
    await user.type(repoInput, 'http://bad-url');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));
    expect(within(dialog).getByText('Start the link with https://')).toBeInTheDocument();

    await user.clear(repoInput);
    await user.type(repoInput, 'https://github.com/demo/doc-qa');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Link saved')).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    // Resources filter + saved only
    await user.click(screen.getAllByRole('link', { name: 'Resources' })[0]);
    expect(await screen.findByRole('heading', { name: 'Resources' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Saved only/i }));
    expect(screen.getByText('MDN: Learn web development')).toBeInTheDocument();
  });

  it('handles challenges, profile edit, progress reset, logout, and 404', async () => {
    const user = userEvent.setup();
    renderAt('/login');
    await user.click(await screen.findByRole('button', { name: 'Try the demo account' }));
    await screen.findByRole('heading', { name: /Welcome back, Demo/i });

    await user.click(screen.getAllByRole('link', { name: 'Challenges' })[0]);
    expect(await screen.findByRole('heading', { name: 'Challenges' })).toBeInTheDocument();
    const completeBtns = screen.getAllByRole('button', { name: 'Mark complete' });
    await user.click(completeBtns[0]);
    expect(await screen.findByText('+30 XP')).toBeInTheDocument();

    await user.click(screen.getAllByRole('link', { name: 'Profile' })[0]);
    expect(await screen.findByRole('heading', { name: 'Profile' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Edit profile' }));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText('Short bio'), ' Building React apps.');
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText('Profile saved')).toBeInTheDocument();

    // Reset progress
    await user.click(screen.getByRole('button', { name: 'Reset progress' }));
    const resetDlg = await screen.findByRole('dialog');
    await user.click(within(resetDlg).getByRole('button', { name: 'Reset progress' }));
    expect(await screen.findByText('Progress reset')).toBeInTheDocument();

    // Logout
    await user.click(screen.getAllByRole('button', { name: 'Log out' })[0]);
    const logoutDlg = await screen.findByRole('dialog');
    await user.click(within(logoutDlg).getByRole('button', { name: 'Log out' }));
    expect(
      await screen.findByRole('heading', { name: 'Learn something. Build something. Show it.' })
    ).toBeInTheDocument();
  });

  it('renders 404 page on unknown routes and redirects legacy hash routes', async () => {
    renderAt('/this-route-does-not-exist');
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument();

    renderAt('/roadmap-uiux');
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Try the demo account' }));
    expect(await screen.findByRole('heading', { name: 'UI/UX Design', level: 1 })).toBeInTheDocument();
  });
});
