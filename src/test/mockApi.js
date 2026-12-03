import { blankProgress } from '../utils/progress';
import { BADGES, BICON, DAILY, PXP, TITLES, WEEKLY, XP } from '../constants/gamification';
import { COMING, PROJECTS, RESOURCES, ROADMAPS } from '../constants/roadmaps';

const response = (data, status = 200) =>
  new Response(status === 204 ? null : JSON.stringify(data), {
    status,
    headers: status === 204 ? {} : { 'Content-Type': 'application/json' },
  });

const tokenPair = () => ({
  access_token: 'test-access-token',
  refresh_token: 'test-refresh-token',
  token_type: 'bearer',
  expires_in: 900,
});

function apiProgress(progress) {
  return {
    ...progress,
    last_day: progress.lastDay,
    last_rm: progress.lastRm,
  };
}

export function createMockApi() {
  let session = null;
  const progress = blankProgress();
  const now = new Date();
  const dateKey = (date) => date.toISOString().slice(0, 10);
  const today = dateKey(now);
  const yesterday = new Date(now.getTime() - 86400000);
  const demoUser = {
    id: '00000000-0000-4000-8000-000000000001',
    email: 'demo@learnquest.app',
    name: 'Demo Student',
    bio: 'Learning web development one level at a time.',
    interest: 'web',
    gh: '',
    is_demo: true,
    role: 'learner',
    joined_at: new Date(now.getTime() - 6 * 86400000).toISOString(),
    joined: now.getTime() - 6 * 86400000,
  };
  const newSession = (user, startingProgress) => {
    session = { tokens: tokenPair(), user, progress: startingProgress };
    return { ...session, progress: apiProgress(session.progress) };
  };

  const projectDto = (project) => {
    const roadmap = ROADMAPS.find((item) => item.id === project.rid);
    const stage = roadmap.stages[project.lv];
    return {
      slug: project.id,
      roadmap_slug: project.rid,
      roadmap_short: roadmap.short,
      roadmap_name: roadmap.name,
      stage_order: project.lv,
      title: project.t,
      description: project.d,
      difficulty: project.diff,
      skills: project.skills,
      tools: stage.tools,
      expected_outcome: project.out,
      extensions: project.ext,
      xp_reward: PXP[project.diff],
      status: session.progress.proj[project.id]?.s || 'todo',
      repo_url: session.progress.proj[project.id]?.repo || '',
    };
  };

  const roadmapDto = (roadmap) => ({
    slug: roadmap.id,
    name: roadmap.name,
    short_name: roadmap.short,
    tagline: roadmap.tag,
    description: roadmap.desc,
    stage_count: roadmap.stages.length,
    milestone_count: roadmap.stages.reduce((count, stage) => count + stage.m.length, 0),
    project_count: roadmap.stages.length,
    progress_pct: Math.round(
      (Object.keys(session?.progress.done || {}).filter((key) => key.startsWith(`${roadmap.id}-`))
        .length /
        roadmap.stages.reduce((count, stage) => count + stage.m.length, 0)) *
        100
    ),
    stage_states: roadmap.stages.map((stage, index) => {
      const done = stage.m.every((_, milestoneIndex) =>
        Boolean(session?.progress.done[`${roadmap.id}-${index}-${milestoneIndex}`])
      );
      if (done) return 'done';
      if (
        index === 0 ||
        roadmap.stages[index - 1].m.every((_, milestoneIndex) =>
          Boolean(session?.progress.done[`${roadmap.id}-${index - 1}-${milestoneIndex}`])
        )
      ) {
        return 'cur';
      }
      return 'lock';
    }),
  });

  function authSessionFor(body, path) {
    if (path === '/auth/demo') {
      const demoProgress = blankProgress();
      ['web-0-0', 'web-0-1', 'web-0-2', 'web-1-0', 'web-1-1'].forEach(
        (key) => (demoProgress.done[key] = 1)
      );
      demoProgress.cleared['web-0'] = 1;
      demoProgress.proj['web-0'] = { s: 'done', repo: '' };
      demoProgress.saved['web-0-0'] = 1;
      demoProgress.saved['web-1-0'] = 1;
      demoProgress.ch[`d-${dateKey(yesterday)}`] = 1;
      demoProgress.xp = 260;
      demoProgress.streak = 4;
      demoProgress.best = 4;
      demoProgress.lastDay = dateKey(yesterday);
      demoProgress.started.web = 1;
      demoProgress.lastRm = 'web';
      demoProgress.badges = {
        'first-step': now.getTime() - 3 * 86400000,
        'level-clear': now.getTime() - 2 * 86400000,
        'first-build': now.getTime() - 86400000,
        'on-a-roll': now.getTime() - 86400000,
        challenger: now.getTime() - 86400000,
      };
      for (let offset = 1; offset <= 4; offset += 1) {
        demoProgress.days[dateKey(new Date(now.getTime() - offset * 86400000))] = 1;
      }
      return newSession(demoUser, demoProgress);
    }

    const user = {
      ...demoUser,
      id: '00000000-0000-4000-8000-000000000002',
      email: body.email,
      name: body.name || 'Demo Student',
      interest: body.interest || 'web',
      is_demo: false,
    };
    return newSession(user, blankProgress());
  }

  const fetch = async (input, options = {}) => {
    const url = new URL(input);
    const path = url.pathname.replace('/api/v1', '');
    const body = options.body ? JSON.parse(options.body) : {};
    if (path === '/auth/register' || path === '/auth/login' || path === '/auth/demo') {
      return response(authSessionFor(body, path), path === '/auth/register' ? 201 : 200);
    }
    if (path === '/auth/refresh') {
      return session ? response(newSession(session.user, session.progress)) : response({ error: {} }, 401);
    }
    if (path === '/auth/logout') {
      session = null;
      return response(null, 204);
    }
    if (path === '/auth/forgot-password') {
      return response({ message: 'Password reset is not available yet.' }, 202);
    }
    if (path === '/auth/me') {
      return session
        ? response({ user: session.user, progress: apiProgress(session.progress) })
        : response({ error: {} }, 401);
    }
    if (path === '/roadmaps') {
      return response(ROADMAPS.map(roadmapDto));
    }
    if (path === '/roadmaps/upcoming') {
      return response(
        COMING.map(([slug, title, description]) => ({
          slug,
          title,
          description,
          votes_count: session?.progress.votes[slug] ? 1 : 0,
          voted: Boolean(session?.progress.votes[slug]),
        }))
      );
    }
    if (path.startsWith('/roadmaps/') && path.split('/').length === 3) {
      const roadmap = ROADMAPS.find((item) => item.id === path.split('/')[2]);
      if (!roadmap) return response({ error: { message: 'Roadmap not found.' } }, 404);
      const stages = roadmap.stages.map((stage, stageIndex) => {
        const stageProject = projectDto(PROJECTS.find((item) => item.id === `${roadmap.id}-${stageIndex}`));
        return {
          order: stageIndex,
          title: stage.t,
          focus: stage.focus,
          tools: stage.tools,
          next_text: stage.next,
          unlocked: stageIndex === 0 || roadmap.stages[stageIndex - 1].m.every((_, index) =>
            Boolean(session.progress.done[`${roadmap.id}-${stageIndex - 1}-${index}`])
          ),
          completed: stage.m.every((_, index) =>
            Boolean(session.progress.done[`${roadmap.id}-${stageIndex}-${index}`])
          ),
          milestones: stage.m.map((title, index) => ({
            key: `${roadmap.id}-${stageIndex}-${index}`,
            order: index,
            title,
            xp_reward: XP.ms,
            completed: Boolean(session.progress.done[`${roadmap.id}-${stageIndex}-${index}`]),
          })),
          resources: stage.r.map((resource, index) => ({
            slug: `${roadmap.id}-${stageIndex}-${index}`,
            roadmap_slug: roadmap.id,
            roadmap_short: roadmap.short,
            stage_order: stageIndex,
            resource_order: index,
            title: resource.t,
            url: resource.u,
            resource_type: resource.ty,
            saved: Boolean(session.progress.saved[`${roadmap.id}-${stageIndex}-${index}`]),
          })),
          project: stageProject,
        };
      });
      const completed = stages.reduce(
        (count, stage) => count + stage.milestones.filter((milestone) => milestone.completed).length,
        0
      );
      const total = stages.reduce((count, stage) => count + stage.milestones.length, 0);
      const currentStage = stages.find((stage) => !stage.completed)?.order ?? stages.length - 1;
      return response({
        ...roadmapDto(roadmap),
        progress_pct: total ? Math.round((completed / total) * 100) : 0,
        completed_milestones: completed,
        total_milestones: total,
        current_stage_order: currentStage,
        stages,
      });
    }
    if (path === '/projects' && options.method !== 'PATCH') {
      const rows = PROJECTS.map(projectDto).filter((project) => {
        const status = url.searchParams.get('status');
        const query = (url.searchParams.get('q') || '').toLowerCase();
        return (
          (!url.searchParams.get('rid') || project.roadmap_slug === url.searchParams.get('rid')) &&
          (!url.searchParams.get('diff') || project.difficulty === url.searchParams.get('diff')) &&
          (!status || project.status === status) &&
          (!query ||
            `${project.title} ${project.description} ${project.skills.join(' ')}`
              .toLowerCase()
              .includes(query))
        );
      });
      return response({
        items: rows,
        meta: { page: 1, page_size: rows.length, total: rows.length, total_pages: 1 },
      });
    }
    if (path.startsWith('/projects/') && !path.endsWith('/progress')) {
      const project = PROJECTS.find((item) => item.id === path.split('/')[2]);
      return project
        ? response(projectDto(project))
        : response({ error: { message: 'Project not found.' } }, 404);
    }
    if (path === '/resources') {
      const rows = RESOURCES.map((resource) => {
        const roadmap = ROADMAPS.find((item) => item.id === resource.rid);
        return {
          slug: resource.id,
          roadmap_slug: resource.rid,
          roadmap_short: roadmap.short,
          stage_order: resource.lv,
          resource_order: Number(resource.id.split('-')[2]),
          title: resource.t,
          url: resource.u,
          resource_type: resource.ty,
          saved: Boolean(session.progress.saved[resource.id]),
        };
      }).filter((resource) => {
        const query = (url.searchParams.get('q') || '').toLowerCase();
        return (
          (!url.searchParams.get('rid') || resource.roadmap_slug === url.searchParams.get('rid')) &&
          (!url.searchParams.get('ty') || resource.resource_type === url.searchParams.get('ty')) &&
          (url.searchParams.get('saved') !== 'true' || resource.saved) &&
          (!query || resource.title.toLowerCase().includes(query))
        );
      });
      return response({
        items: rows,
        meta: { page: 1, page_size: rows.length, total: rows.length, total_pages: 1 },
      });
    }
    if (path === '/challenges') {
      const daily = DAILY[0];
      const weekly = WEEKLY[0];
      const date = new Date();
      const yearStart = new Date(date.getFullYear(), 0, 1);
      const rotation = Math.floor((date - yearStart) / 86400000);
      const dailyKey = `d-${today}`;
      const weekDay = date.getDay() || 7;
      const thursday = new Date(date);
      thursday.setDate(date.getDate() + 4 - weekDay);
      const isoYear = thursday.getFullYear();
      const isoWeek = Math.ceil(((thursday - new Date(isoYear, 0, 1)) / 86400000 + 1) / 7);
      const weeklyKey = `w-${isoYear}-W${String(isoWeek).padStart(2, '0')}`;
      return response({
        daily: {
          slug: `daily-${rotation % DAILY.length}`,
          challenge_type: 'daily',
          period_key: dailyKey,
          title: daily[0],
          description: daily[1],
          roadmap_slug: daily[2],
          roadmap_short: ROADMAPS.find((roadmap) => roadmap.id === daily[2]).short,
          xp_reward: XP.daily,
          completed: Boolean(session.progress.ch[dailyKey]),
        },
        weekly: {
          slug: `weekly-${isoWeek % WEEKLY.length}`,
          challenge_type: 'weekly',
          period_key: weeklyKey,
          title: weekly[0],
          description: weekly[1],
          roadmap_slug: null,
          roadmap_short: 'Any roadmap',
          xp_reward: XP.weekly,
          completed: Boolean(session.progress.ch[weeklyKey]),
        },
        current_streak: session.progress.streak,
        best_streak: session.progress.best,
        daily_completed_count: Object.keys(session.progress.ch).filter((key) => key.startsWith('d-')).length,
        weekly_completed_count: Object.keys(session.progress.ch).filter((key) => key.startsWith('w-')).length,
        xp_rules: {
          milestone: XP.ms,
          stage_clear: XP.clear,
          daily: XP.daily,
          weekly: XP.weekly,
          level_step: 250,
          projects: PXP,
        },
      });
    }
    if (path === '/dashboard') {
      const xp = session.progress.xp;
      const level = Math.floor(xp / 250) + 1;
      const into = xp % 250;
      const currentRoadmap =
        ROADMAPS.find((roadmap) => roadmap.id === session.progress.lastRm) ||
        ROADMAPS.find((roadmap) => roadmap.id === session.user.interest) ||
        ROADMAPS[0];
      const nextStageIndex = currentRoadmap.stages.findIndex((stage, stageIndex) =>
        !stage.m.every((_, index) =>
          Boolean(session.progress.done[`${currentRoadmap.id}-${stageIndex}-${index}`])
        )
      );
      const stageIndex = nextStageIndex < 0 ? currentRoadmap.stages.length - 1 : nextStageIndex;
      const stage = currentRoadmap.stages[stageIndex];
      const nextMilestoneIndex = stage.m.findIndex(
        (_, index) => !session.progress.done[`${currentRoadmap.id}-${stageIndex}-${index}`]
      );
      const daily = DAILY[0];
      const recentDate = new Date();
      const dayNumber = Math.floor((recentDate - new Date(recentDate.getFullYear(), 0, 1)) / 86400000);
      const dailyKey = `d-${today}`;
      const streakDays = Array.from({ length: 7 }, (_value, index) => {
        const date = new Date();
        date.setDate(date.getDate() - (6 - index));
        const dateString = date.toISOString().slice(0, 10);
        return {
          date: dateString,
          day_char: 'SMTWTFS'[date.getDay()],
          active: Boolean(session.progress.days[dateString]),
          is_today: index === 6,
        };
      });
      return response({
        user: session.user,
        level: {
          level,
          title: TITLES[Math.min(level - 1, TITLES.length - 1)],
          into_level_xp: into,
          progress_pct: (into / 250) * 100,
          next_level_xp: 250 - into,
        },
        total_xp: xp,
        current_streak: session.progress.streak,
        best_streak: session.progress.best,
        streak_days: streakDays,
        next_activity: {
          roadmap_slug: currentRoadmap.id,
          roadmap_name: currentRoadmap.name,
          roadmap_completed: nextStageIndex < 0,
          progress_pct: roadmapDto(currentRoadmap).progress_pct,
          stage_order: stageIndex,
          stage_title: stage.t,
          next_milestone_title: nextMilestoneIndex < 0 ? null : stage.m[nextMilestoneIndex],
        },
        roadmaps: ROADMAPS.map(roadmapDto),
        ongoing_projects: PROJECTS.filter(
          (project) => session.progress.proj[project.id]?.s === 'progress'
        ).map(projectDto),
        daily_challenge: {
          slug: `daily-${dayNumber % DAILY.length}`,
          challenge_type: 'daily',
          period_key: dailyKey,
          title: daily[0],
          description: daily[1],
          roadmap_slug: daily[2],
          roadmap_short: ROADMAPS.find((roadmap) => roadmap.id === daily[2]).short,
          xp_reward: XP.daily,
          completed: Boolean(session.progress.ch[dailyKey]),
        },
        earned_badges: BADGES.filter((badge) => session.progress.badges[badge[0]]).map((badge) => ({
          slug: badge[0],
          title: badge[1],
          description: badge[2],
          icon: BICON[badge[0]],
          unlocked: true,
          earned_at: new Date(session.progress.badges[badge[0]]).toISOString(),
        })),
        recent_activity: session.progress.log.slice(0, 5).map((item) => ({
          ...item,
          activity_type: item.activity_type || 'learning',
          created_at: new Date(item.t).toISOString(),
        })),
        progress: apiProgress(session.progress),
      });
    }
    if (path === '/users/me/profile' && options.method !== 'PATCH') {
      const completedProjects = PROJECTS.filter(
        (project) => session.progress.proj[project.id]?.s === 'done'
      );
      return response({
        user: session.user,
        progress: apiProgress(session.progress),
        stats: {
          level: Math.floor(session.progress.xp / 250) + 1,
          level_title: TITLES[Math.min(Math.floor(session.progress.xp / 250), TITLES.length - 1)],
          total_xp: session.progress.xp,
          current_streak: session.progress.streak,
          best_streak: session.progress.best,
          milestones_done: Object.keys(session.progress.done).length,
          projects_done: completedProjects.length,
          daily_challenges_done: Object.keys(session.progress.ch).filter((key) => key.startsWith('d-')).length,
          weekly_challenges_done: Object.keys(session.progress.ch).filter((key) => key.startsWith('w-')).length,
        },
        badges: BADGES.map((badge) => ({
          slug: badge[0],
          title: badge[1],
          description: badge[2],
          icon: BICON[badge[0]],
          unlocked: Boolean(session.progress.badges[badge[0]]),
          earned_at: session.progress.badges[badge[0]]
            ? new Date(session.progress.badges[badge[0]]).toISOString()
            : null,
        })),
        completed_projects: completedProjects.map((project) => ({
          slug: project.id,
          roadmap_slug: project.rid,
          roadmap_short: ROADMAPS.find((roadmap) => roadmap.id === project.rid).short,
          stage_order: project.lv,
          title: project.t,
          difficulty: project.diff,
          repo_url: session.progress.proj[project.id].repo,
        })),
      });
    }
    if (path.endsWith('/visit')) {
      const slug = path.split('/')[2];
      session.progress.started[slug] = 1;
      session.progress.lastRm = slug;
      return response({ roadmap_slug: slug, progress: session.progress });
    }
    const milestone = path.match(/^\/roadmaps\/([^/]+)\/stages\/(\d+)\/milestones\/(\d+)\/toggle$/);
    if (milestone) {
      const [, slug, stageIndex, milestoneIndex] = milestone;
      const key = `${slug}-${stageIndex}-${milestoneIndex}`;
      if (session.progress.done[key]) {
        delete session.progress.done[key];
        session.progress.xp = Math.max(0, session.progress.xp - 20);
      } else {
        session.progress.done[key] = 1;
        session.progress.xp += 20;
      }
      const stageKeys = Object.keys(session.progress.done).filter((entry) =>
        entry.startsWith(`${slug}-${stageIndex}-`)
      );
      let xpDelta = session.progress.done[key] ? 20 : -20;
      if (stageKeys.length === 3 && !session.progress.cleared[`${slug}-${stageIndex}`]) {
        session.progress.cleared[`${slug}-${stageIndex}`] = 1;
        session.progress.xp += 50;
        xpDelta += 50;
      }
      return response({ xp_delta: xpDelta, newly_unlocked_badges: [], progress: session.progress });
    }
    if (path.startsWith('/projects/') && path.endsWith('/progress')) {
      const slug = path.split('/')[2];
      const oldStatus = session.progress.proj[slug]?.s || 'todo';
      const status = body.status || oldStatus;
      const repo = body.repo_url ?? session.progress.proj[slug]?.repo ?? '';
      if (status === 'todo') delete session.progress.proj[slug];
      else session.progress.proj[slug] = { s: status, repo };
      return response({
        status,
        repo_url: repo,
        xp_delta: status === 'done' && oldStatus !== 'done' ? 80 : 0,
        newly_unlocked_badges: [],
        progress: session.progress,
      });
    }
    if (path.startsWith('/resources/') && path.endsWith('/bookmark')) {
      const slug = path.split('/')[2];
      if (session.progress.saved[slug]) delete session.progress.saved[slug];
      else session.progress.saved[slug] = 1;
      return response({ saved: Boolean(session.progress.saved[slug]), newly_unlocked_badges: [], progress: session.progress });
    }
    if (path === '/challenges/complete') {
      session.progress.ch[body.period_key] = 1;
      session.progress.xp += 30;
      return response({ xp_delta: 30, newly_unlocked_badges: [], progress: session.progress });
    }
    if (path.includes('/upcoming/') && path.endsWith('/vote')) {
      const slug = path.split('/')[3];
      if (session.progress.votes[slug]) delete session.progress.votes[slug];
      else session.progress.votes[slug] = 1;
      return response({ voted: Boolean(session.progress.votes[slug]), newly_unlocked_badges: [], progress: session.progress });
    }
    if (path === '/users/me/profile' && options.method === 'PATCH') {
      session.user = { ...session.user, ...body };
      return response({ user: session.user, progress: session.progress });
    }
    if (path === '/users/me/reset-progress') {
      session.progress = blankProgress();
      return response(session.progress);
    }
    return response({ error: { message: `Unhandled mock API route: ${path}` } }, 404);
  };

  return { fetch };
}
