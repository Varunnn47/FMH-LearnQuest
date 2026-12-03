import { Link } from 'react-router-dom';
import { Icon, Illustration } from '../components/Icons';
import { PageHeader } from '../components/PageHeader';
import { ProgressBar } from '../components/ProgressBar';
import { BICON } from '../constants/gamification';
import { useAuth } from '../context/AuthContext';
import { useModal } from '../context/ModalContext';
import { useApiQuery } from '../hooks/useApiQuery';
import { rel } from '../utils/date';

function modalProject(project) {
  return {
    id: project.slug,
    rid: project.roadmap_slug,
    lv: project.stage_order,
    t: project.title,
    d: project.description,
    diff: project.difficulty,
    skills: project.skills,
    out: project.expected_outcome,
    ext: project.extensions,
    tools: project.tools,
    xp_reward: project.xp_reward,
    roadmap_name: project.roadmap_name,
    roadmap_short: project.roadmap_short,
  };
}

export default function DashboardPage() {
  const { user, progress, completeChallenge } = useAuth();
  const { openModal } = useModal();
  const { data, error, loading } = useApiQuery('/dashboard');

  if (loading) return <p role="status">Loading your dashboard...</p>;
  if (error) {
    return (
      <>
        <PageHeader title={`Welcome back, ${user.name.split(' ')[0]}`} />
        <p className="note" role="alert">
          {error}
        </p>
      </>
    );
  }

  const next = data.next_activity;
  const daily = data.daily_challenge;
  const dailyDone = daily.completed || Boolean(progress.ch[daily.period_key]);
  const levelInfo = {
    n: data.level.level,
    title: data.level.title,
    pct: data.level.progress_pct,
    next: data.level.next_level_xp,
  };
  const dateLabel = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  return (
    <>
      <PageHeader title={`Welcome back, ${user.name.split(' ')[0]}`} subtitle={dateLabel} />
      <div className="dash">
        <div className="stack">
          {next.roadmap_completed ? (
            <section className="card go">
              <p className="meta">Roadmap complete</p>
              <h2>You finished {next.roadmap_name}</h2>
              <p className="meta">Pick another roadmap to keep your streak going.</p>
              <div style={{ marginTop: 18 }}>
                <Link className="btn btn-w" to="/explore">
                  Explore roadmaps
                </Link>
              </div>
            </section>
          ) : (
            <section className="card go">
              <p className="meta">Continue where you left off</p>
              <h2>{next.next_milestone_title || next.stage_title}</h2>
              <p className="meta">
                {next.roadmap_name}, Level {next.stage_order + 1}: {next.stage_title}
              </p>
              <ProgressBar value={next.progress_pct} />
              <div className="between">
                <span className="meta">{next.progress_pct}% of roadmap</span>
                <Link className="btn btn-w btn-sm" to={`/roadmap/${next.roadmap_slug}`}>
                  Continue <Icon name="arrow" />
                </Link>
              </div>
            </section>
          )}

          <section className="card">
            <h3>Your roadmaps</h3>
            {data.roadmaps.map((roadmap) => (
              <div key={roadmap.slug} className="lrow">
                <div>
                  <b>{roadmap.name}</b>
                  <ProgressBar value={roadmap.progress_pct} />
                </div>
                <span className="sm muted" style={{ width: 38, textAlign: 'right' }}>
                  {roadmap.progress_pct}%
                </span>
                <Link className="btn btn-s btn-sm" to={`/roadmap/${roadmap.slug}`}>
                  {roadmap.progress_pct > 0 ? 'Open' : 'Start'}
                </Link>
              </div>
            ))}
          </section>

          <section className="card">
            <div className="between">
              <h3>Projects in progress</h3>
              <Link className="lnk sm" to="/projects">
                All projects
              </Link>
            </div>
            {data.ongoing_projects.length > 0 ? (
              data.ongoing_projects.map((project) => (
                <div key={project.slug} className="lrow">
                  <div>
                    <b>{project.title}</b>
                    <span className="sm muted">
                      {project.roadmap_short}, Level {project.stage_order + 1}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-s btn-sm"
                    onClick={(event) =>
                      openModal(
                        { type: 'project', id: project.slug, project: modalProject(project) },
                        event.currentTarget
                      )
                    }
                  >
                    Open
                  </button>
                </div>
              ))
            ) : (
              <div className="empty">
                <Illustration kind="build" />
                <p>No projects in progress yet.</p>
                <Link className="btn btn-g btn-sm" to="/projects">
                  Pick a project
                </Link>
              </div>
            )}
          </section>
        </div>

        <div className="stack">
          <section className="card">
            <div className="lv">
              <b>Level {levelInfo.n}</b>
              <span className="muted">{levelInfo.title}</span>
            </div>
            <div style={{ margin: '10px 0 8px' }}>
              <ProgressBar value={levelInfo.pct} />
            </div>
            <p className="sm muted">
              {data.total_xp} XP total, {levelInfo.next} XP to Level {levelInfo.n + 1}
            </p>
          </section>

          <section className="card">
            <div className="between">
              <h3 style={{ margin: 0 }}>{data.current_streak} day streak</h3>
              <span style={{ color: '#f5820b' }}>
                <Icon name="flame" />
              </span>
            </div>
            <div className="strip">
              {data.streak_days.map((day) => (
                <span
                  key={day.date}
                  className={`${day.active ? 'on ' : ''}${day.is_today ? 'td' : ''}`}
                >
                  <i />
                  {day.day_char}
                </span>
              ))}
            </div>
          </section>

          <section className="card">
            <h3>Today&apos;s challenge</h3>
            <b>{daily.title}</b>
            <p className="sm muted" style={{ margin: '4px 0 14px' }}>
              {daily.description}
            </p>
            {dailyDone ? (
              <span className="pill good">
                <Icon name="check" /> Completed, +{daily.xp_reward} XP
              </span>
            ) : (
              <button
                type="button"
                className="btn btn-p btn-sm"
                onClick={() =>
                  completeChallenge(daily.period_key, daily.xp_reward, 'the daily challenge')
                }
              >
                Mark complete, +{daily.xp_reward} XP
              </button>
            )}
          </section>

          <section className="card">
            <div className="between">
              <h3>Badges</h3>
              <Link className="lnk sm" to="/profile">
                All
              </Link>
            </div>
            {data.earned_badges.length > 0 ? (
              <div className="badges">
                {data.earned_badges.map((badge) => (
                  <span key={badge.slug} className="pill acc">
                    <Icon name={BICON[badge.slug] || badge.icon} />
                    {badge.title}
                  </span>
                ))}
              </div>
            ) : (
              <p className="muted sm">Complete one milestone to earn your first badge.</p>
            )}
          </section>

          <section className="card">
            <h3>Recent activity</h3>
            {data.recent_activity.length > 0 ? (
              data.recent_activity.map((activity, index) => (
                <div key={`${activity.t}-${index}`} className="lrow">
                  <div>
                    <span>{activity.m}</span>
                  </div>
                  <span className="sm muted">{rel(activity.t)}</span>
                </div>
              ))
            ) : (
              <p className="muted sm">Your activity shows up here.</p>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
