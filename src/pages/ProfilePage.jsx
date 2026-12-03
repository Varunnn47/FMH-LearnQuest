import { Link } from 'react-router-dom';
import { Icon, Illustration } from '../components/Icons';
import { PageHeader } from '../components/PageHeader';
import { BICON } from '../constants/gamification';
import { useAuth } from '../context/AuthContext';
import { useModal } from '../context/ModalContext';
import { useApiQuery } from '../hooks/useApiQuery';
import { initials, lvl, streak } from '../utils/progress';

export default function ProfilePage() {
  const { user, email, progress } = useAuth();
  const { openModal } = useModal();
  const { data, error, loading } = useApiQuery('/users/me/profile');
  const roadmaps = useApiQuery('/roadmaps');

  const levelInfo = {
    n: data?.stats.level ?? lvl(progress.xp).n,
    title: data?.stats.level_title ?? lvl(progress.xp).title,
  };
  const completedProjects = data?.completed_projects || [];
  const joinedLabel = new Date(data?.user.joined_at || user.joined).toLocaleDateString(undefined, {
    month: 'short',
    year: 'numeric',
  });

  if (loading) return <p role="status">Loading profile...</p>;
  if (error) {
    return (
      <>
        <PageHeader title="Profile" />
        <p className="note" role="alert">
          {error}
        </p>
      </>
    );
  }

  return (
    <>
      {roadmaps.error && (
        <p className="note" role="alert">
          {roadmaps.error}
        </p>
      )}
      <PageHeader title="Profile" />
      <section className="card">
        <div className="prof">
          <span className="av lg">{initials(user.name)}</span>
          <div>
            <h2 style={{ fontSize: 26 }}>{user.name}</h2>
            <p className="muted">{email}</p>
            <p style={{ marginTop: 8 }}>
              {user.bio ? (
                user.bio
              ) : (
                <span className="muted">
                  Add a short bio so others know what you are building.
                </span>
              )}
            </p>
            <div className="row" style={{ marginTop: 10 }}>
              <span className="pill acc">Joined {joinedLabel}</span>
              <span className="pill">
                Starting with{' '}
                {roadmaps.data?.find((roadmap) => roadmap.slug === user.interest)?.short_name ||
                  user.interest}
              </span>
              {user.gh && (
                <a
                  className="pill acc"
                  href={user.gh}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  GitHub <Icon name="ext" />
                </a>
              )}
              {Boolean(user.demo) && <span className="pill warn">Demo account</span>}
            </div>
          </div>
          <div className="row">
            <button
              type="button"
              className="btn btn-g btn-sm"
              onClick={(e) => openModal({ type: 'profile' }, e.currentTarget)}
            >
              Edit profile
            </button>
            <button
              type="button"
              className="btn btn-g btn-sm"
              onClick={(e) => openModal({ type: 'logout' }, e.currentTarget)}
            >
              Log out
            </button>
          </div>
        </div>
      </section>

      <div className="pstats">
        <div>
          <b>{levelInfo.n}</b>
          <span>Level, {levelInfo.title}</span>
        </div>
        <div>
          <b>{data?.stats.total_xp ?? progress.xp}</b>
          <span>Total XP</span>
        </div>
        <div>
          <b>{data?.stats.current_streak ?? streak(progress)}</b>
          <span>Day streak</span>
        </div>
        <div>
          <b>{data?.stats.milestones_done ?? Object.keys(progress.done).length}</b>
          <span>Milestones</span>
        </div>
        <div>
          <b>{data?.stats.projects_done ?? completedProjects.length}</b>
          <span>Projects done</span>
        </div>
      </div>

      <h2 style={{ fontSize: 22, marginBottom: 14 }}>Badges</h2>
      <div className="bgrid">
        {(data?.badges || []).map((badge) => {
          const unlocked = badge.unlocked;
          return (
            <div key={badge.slug} className={`badge${unlocked ? '' : ' off'}`}>
              <span className="bi">
                <Icon name={unlocked ? BICON[badge.slug] || badge.icon : 'lock'} />
              </span>
              <b>{badge.title}</b>
              <span>{badge.description}</span>
            </div>
          );
        })}
      </div>

      <h2 style={{ fontSize: 22, margin: '32px 0 14px' }}>Completed projects</h2>
      {completedProjects.length > 0 ? (
        <div className="card">
          {completedProjects.map((project) => {
            const repo = project.repo_url || progress.proj[project.slug]?.repo || '';
            return (
              <div key={project.slug} className="lrow">
                <div>
                  <b>{project.title}</b>
                  <span className="sm muted">
                    {project.roadmap_short}, Level {project.stage_order + 1}
                  </span>
                </div>
                {repo && repo.indexOf('https://') === 0 ? (
                  <a
                    className="btn btn-s btn-sm"
                    href={repo}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Repository <Icon name="ext" />
                  </a>
                ) : (
                  <button
                    type="button"
                    className="btn btn-s btn-sm"
                    onClick={(e) =>
                      openModal({ type: 'project', id: project.slug }, e.currentTarget)
                    }
                  >
                    Add repo link
                  </button>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="empty">
          <Illustration kind="path" />
          <p>Finish a project and it appears here, ready to show.</p>
          <Link className="btn btn-g btn-sm" to="/projects">
            Browse projects
          </Link>
        </div>
      )}

      <div
        className="card"
        style={{
          marginTop: 32,
          display: 'flex',
          gap: 16,
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <b>Reset progress</b>
          <p className="muted sm">
            Clears XP, milestones, projects, badges and streaks for this account.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-d btn-sm"
          onClick={(e) => openModal({ type: 'reset' }, e.currentTarget)}
        >
          Reset progress
        </button>
      </div>
    </>
  );
}
